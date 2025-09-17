import { InvoiceStatus, PaymentStatus, PlanScope, PrismaClient } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { logger } from "../../../lib/logger";

export interface CreateInvoiceInput {
    paymentId: string;
    userId: string;
    gymId?: string;
    planScope: PlanScope;
    gymSubscriptionId?: string;
    platformSubscriptionId?: string;
    description?: string;
    notes?: string;
    billingPeriodStart?: Date;
    billingPeriodEnd?: Date;
}

export interface InvoiceWithDetails {
    id: string;
    invoiceNumber: string;
    userId: string;
    paymentId: string;
    gymId?: string;
    planScope: PlanScope;
    gymSubscriptionId?: string;
    platformSubscriptionId?: string;
    issueDate: Date;
    dueDate?: Date;
    billingPeriodStart?: Date;
    billingPeriodEnd?: Date;
    subtotal: number;
    discountAmount: number;
    taxAmount: number;
    totalAmount: number;
    currency: string;
    status: InvoiceStatus;
    description?: string;
    notes?: string;
    pdfUrl?: string;
    pdfGeneratedAt?: Date;
    emailSentAt?: Date;
    emailSentTo?: string;
    createdAt: Date;
    updatedAt: Date;
    user: {
        id: string;
        name?: string;
        email: string;
    };
    payment: {
        id: string;
        amount: number;
        currency: string;
        status: PaymentStatus;
        providerPaymentId?: string;
        providerOrderId: string;
    };
    gym?: {
        id: string;
        name: string;
    };
    gymSubscription?: {
        id: string;
        plan: {
            id: string;
            name: string;
        };
    };
    platformSubscription?: {
        id: string;
        plan: {
            id: string;
            name: string;
        };
    };
}

export class InvoiceService {
    constructor(private prisma: PrismaClient) { }

    /**
     * Generate a unique invoice number
     */
    private async generateInvoiceNumber(): Promise<string> {
        const year = new Date().getFullYear();
        const month = String(new Date().getMonth() + 1).padStart(2, '0');

        // Get the count of invoices for this month
        const startOfMonth = new Date(year, new Date().getMonth(), 1);
        const endOfMonth = new Date(year, new Date().getMonth() + 1, 0);

        const invoiceCount = await this.prisma.invoice.count({
            where: {
                createdAt: {
                    gte: startOfMonth,
                    lte: endOfMonth,
                },
            },
        });

        const sequence = String(invoiceCount + 1).padStart(4, '0');
        return `INV-${year}${month}-${sequence}`;
    }

    /**
     * Create an invoice for a successful payment
     */
    async createInvoice(input: CreateInvoiceInput): Promise<InvoiceWithDetails> {
        try {
            // Get payment details
            const payment = await this.prisma.payment.findUnique({
                where: { id: input.paymentId },
                include: {
                    user: true,
                    gymSubscription: {
                        include: {
                            plan: {
                                include: {
                                    gym: true,
                                },
                            },
                        },
                    },
                    platformSubscription: {
                        include: {
                            plan: true,
                        },
                    },
                },
            });

            if (!payment) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "Payment not found",
                });
            }

            if (payment.status !== PaymentStatus.CAPTURED) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: "Cannot create invoice for non-captured payment",
                });
            }

            // Check if invoice already exists for this payment
            const existingInvoice = await this.prisma.invoice.findUnique({
                where: { paymentId: input.paymentId },
            });

            if (existingInvoice) {
                throw new TRPCError({
                    code: "CONFLICT",
                    message: "Invoice already exists for this payment",
                });
            }

            // Generate invoice number
            const invoiceNumber = await this.generateInvoiceNumber();

            // Calculate financial details
            const subtotal = payment.originalAmount || payment.amount;
            const discountAmount = payment.discountAmount || 0;
            const taxAmount = 0; // No tax for now, can be added later
            const totalAmount = payment.amount;

            // Determine description based on subscription type
            let description = input.description;
            if (!description) {
                if (input.planScope === PlanScope.PLATFORM && payment.platformSubscription) {
                    description = `Platform Subscription - ${payment.platformSubscription.plan.name}`;
                } else if (input.planScope === PlanScope.GYM && payment.gymSubscription) {
                    description = `Gym Membership - ${payment.gymSubscription.plan.name} at ${payment.gymSubscription.plan.gym.name}`;
                } else {
                    description = "Subscription Payment";
                }
            }

            // Create invoice
            const invoice = await this.prisma.invoice.create({
                data: {
                    invoiceNumber,
                    userId: input.userId,
                    paymentId: input.paymentId,
                    gymId: input.gymId,
                    planScope: input.planScope,
                    gymSubscriptionId: input.gymSubscriptionId,
                    platformSubscriptionId: input.platformSubscriptionId,
                    billingPeriodStart: input.billingPeriodStart,
                    billingPeriodEnd: input.billingPeriodEnd,
                    subtotal,
                    discountAmount,
                    taxAmount,
                    totalAmount,
                    status: InvoiceStatus.GENERATED,
                    description,
                    notes: input.notes,
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                        },
                    },
                    payment: {
                        select: {
                            id: true,
                            amount: true,
                            currency: true,
                            status: true,
                            providerPaymentId: true,
                            providerOrderId: true,
                        },
                    },
                    gym: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                    gymSubscription: {
                        select: {
                            id: true,
                            plan: {
                                select: {
                                    id: true,
                                    name: true,
                                },
                            },
                        },
                    },
                    platformSubscription: {
                        select: {
                            id: true,
                            plan: {
                                select: {
                                    id: true,
                                    name: true,
                                },
                            },
                        },
                    },
                },
            });

            logger.info("Invoice created successfully", {
                invoiceId: invoice.id,
                invoiceNumber: invoice.invoiceNumber,
                paymentId: input.paymentId,
                userId: input.userId,
            });

            return invoice as InvoiceWithDetails;
        } catch (error) {
            logger.error("Failed to create invoice", { error, input });
            throw error;
        }
    }

    /**
     * Get invoice by ID with full details
     */
    async getInvoiceById(invoiceId: string): Promise<InvoiceWithDetails | null> {
        const invoice = await this.prisma.invoice.findUnique({
            where: { id: invoiceId },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
                payment: {
                    select: {
                        id: true,
                        amount: true,
                        currency: true,
                        status: true,
                        providerPaymentId: true,
                        providerOrderId: true,
                    },
                },
                gym: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                gymSubscription: {
                    select: {
                        id: true,
                        plan: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
                platformSubscription: {
                    select: {
                        id: true,
                        plan: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
            },
        });

        return invoice as InvoiceWithDetails | null;
    }

    /**
     * Get invoice by payment ID
     */
    async getInvoiceByPaymentId(paymentId: string): Promise<InvoiceWithDetails | null> {
        const invoice = await this.prisma.invoice.findUnique({
            where: { paymentId },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
                payment: {
                    select: {
                        id: true,
                        amount: true,
                        currency: true,
                        status: true,
                        providerPaymentId: true,
                        providerOrderId: true,
                    },
                },
                gym: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                gymSubscription: {
                    select: {
                        id: true,
                        plan: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
                platformSubscription: {
                    select: {
                        id: true,
                        plan: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
            },
        });

        return invoice as InvoiceWithDetails | null;
    }

    /**
     * Get user's invoice history
     */
    async getUserInvoices(
        userId: string,
        options: {
            limit?: number;
            offset?: number;
            status?: InvoiceStatus;
            planScope?: PlanScope;
        } = {}
    ): Promise<{
        invoices: InvoiceWithDetails[];
        total: number;
    }> {
        const { limit = 50, offset = 0, status, planScope } = options;

        const where = {
            userId,
            ...(status && { status }),
            ...(planScope && { planScope }),
        };

        const [invoices, total] = await Promise.all([
            this.prisma.invoice.findMany({
                where,
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                        },
                    },
                    payment: {
                        select: {
                            id: true,
                            amount: true,
                            currency: true,
                            status: true,
                            providerPaymentId: true,
                            providerOrderId: true,
                        },
                    },
                    gym: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                    gymSubscription: {
                        select: {
                            id: true,
                            plan: {
                                select: {
                                    id: true,
                                    name: true,
                                },
                            },
                        },
                    },
                    platformSubscription: {
                        select: {
                            id: true,
                            plan: {
                                select: {
                                    id: true,
                                    name: true,
                                },
                            },
                        },
                    },
                },
                orderBy: { createdAt: "desc" },
                take: limit,
                skip: offset,
            }),
            this.prisma.invoice.count({ where }),
        ]);

        return {
            invoices: invoices as InvoiceWithDetails[],
            total,
        };
    }

    /**
     * Update invoice status
     */
    async updateInvoiceStatus(
        invoiceId: string,
        status: InvoiceStatus,
        metadata?: {
            pdfUrl?: string;
            emailSentAt?: Date;
            emailSentTo?: string;
        }
    ): Promise<InvoiceWithDetails> {
        const invoice = await this.prisma.invoice.update({
            where: { id: invoiceId },
            data: {
                status,
                ...(metadata?.pdfUrl && {
                    pdfUrl: metadata.pdfUrl,
                    pdfGeneratedAt: new Date(),
                }),
                ...(metadata?.emailSentAt && { emailSentAt: metadata.emailSentAt }),
                ...(metadata?.emailSentTo && { emailSentTo: metadata.emailSentTo }),
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
                payment: {
                    select: {
                        id: true,
                        amount: true,
                        currency: true,
                        status: true,
                        providerPaymentId: true,
                        providerOrderId: true,
                    },
                },
                gym: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                gymSubscription: {
                    select: {
                        id: true,
                        plan: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
                platformSubscription: {
                    select: {
                        id: true,
                        plan: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
            },
        });

        logger.info("Invoice status updated", {
            invoiceId,
            status,
            metadata,
        });

        return invoice as InvoiceWithDetails;
    }

    /**
     * Mark invoice as paid (when payment is captured)
     */
    async markInvoiceAsPaid(invoiceId: string): Promise<InvoiceWithDetails> {
        return this.updateInvoiceStatus(invoiceId, InvoiceStatus.PAID);
    }

    /**
     * Mark invoice as sent (when email is sent)
     */
    async markInvoiceAsSent(
        invoiceId: string,
        emailSentTo: string
    ): Promise<InvoiceWithDetails> {
        return this.updateInvoiceStatus(invoiceId, InvoiceStatus.SENT, {
            emailSentAt: new Date(),
            emailSentTo,
        });
    }

    /**
     * Get gym invoices (for gym admins)
     */
    async getGymInvoices(
        gymId: string,
        options: {
            limit?: number;
            offset?: number;
            status?: InvoiceStatus;
        } = {}
    ): Promise<{
        invoices: InvoiceWithDetails[];
        total: number;
    }> {
        const { limit = 50, offset = 0, status } = options;

        const where = {
            gymId,
            ...(status && { status }),
        };

        const [invoices, total] = await Promise.all([
            this.prisma.invoice.findMany({
                where,
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                        },
                    },
                    payment: {
                        select: {
                            id: true,
                            amount: true,
                            currency: true,
                            status: true,
                            providerPaymentId: true,
                            providerOrderId: true,
                        },
                    },
                    gym: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                    gymSubscription: {
                        select: {
                            id: true,
                            plan: {
                                select: {
                                    id: true,
                                    name: true,
                                },
                            },
                        },
                    },
                    platformSubscription: {
                        select: {
                            id: true,
                            plan: {
                                select: {
                                    id: true,
                                    name: true,
                                },
                            },
                        },
                    },
                },
                orderBy: { createdAt: "desc" },
                take: limit,
                skip: offset,
            }),
            this.prisma.invoice.count({ where }),
        ]);

        return {
            invoices: invoices as InvoiceWithDetails[],
            total,
        };
    }
}

// Singleton instance
let invoiceServiceInstance: InvoiceService | null = null;

export const createInvoiceService = (prisma: PrismaClient): InvoiceService => {
    if (!invoiceServiceInstance) {
        invoiceServiceInstance = new InvoiceService(prisma);
    }
    return invoiceServiceInstance;
};