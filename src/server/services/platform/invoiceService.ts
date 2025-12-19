import {  InvoiceStatus, PaymentStatus, PlanScope, PrismaClient  } from "@/lib/prisma/generated/client";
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

            if (existingInvoice) {
                logger.info("Invoice already exists for payment, returning existing invoice", {
                    paymentId: input.paymentId,
                    invoiceId: existingInvoice.id,
                    invoiceNumber: existingInvoice.invoiceNumber,
                });
                return existingInvoice as InvoiceWithDetails;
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

            // Create invoice with proper currency and fields based on plan scope
            const invoiceData: any = {
                invoiceNumber,
                userId: input.userId,
                paymentId: input.paymentId,
                planScope: input.planScope,
                billingPeriodStart: input.billingPeriodStart,
                billingPeriodEnd: input.billingPeriodEnd,
                subtotal,
                discountAmount,
                taxAmount,
                totalAmount,
                currency: payment.currency || "INR",
                status: payment.status === PaymentStatus.CAPTURED ? InvoiceStatus.PAID : InvoiceStatus.GENERATED,
                description,
                notes: input.notes,
                // Add Razorpay billing details to metadata
                metadata: {
                    razorpayOrderId: payment.providerOrderId,
                    razorpayPaymentId: payment.providerPaymentId,
                    razorpaySignature: payment.providerSignature,
                    gatewayProvider: payment.gatewayProvider || "razorpay",
                    paymentMethod: (payment.metadata && typeof payment.metadata === 'object' && !Array.isArray(payment.metadata))
                        ? (payment.metadata as any)?.paymentMethod
                        : undefined,
                    originalAmount: payment.originalAmount || payment.amount,
                    discountApplied: payment.discountAmount || 0,
                    ...(input.planScope === PlanScope.PLATFORM && payment.platformSubscription ? {
                        planName: payment.platformSubscription.plan.name,
                        planPrice: payment.platformSubscription.plan.price,
                        planDuration: payment.platformSubscription.plan.duration,
                        subscriptionStartDate: payment.platformSubscription.startDate,
                        subscriptionEndDate: payment.platformSubscription.currentPeriodEnd,
                    } : {}),
                    ...(input.planScope === PlanScope.GYM && payment.gymSubscription ? {
                        planName: payment.gymSubscription.plan.name,
                        gymName: payment.gymSubscription.plan.gym.name,
                        planPrice: payment.gymSubscription.plan.price,
                        planDuration: payment.gymSubscription.plan.durationDays,
                    } : {}),
                },
            };

            // Only set gym-related fields for GYM scope
            if (input.planScope === PlanScope.GYM) {
                invoiceData.gymId = input.gymId;
                invoiceData.gymSubscriptionId = input.gymSubscriptionId;
            }

            // Only set platform subscription field for PLATFORM scope
            if (input.planScope === PlanScope.PLATFORM) {
                invoiceData.platformSubscriptionId = input.platformSubscriptionId;
            }

            const invoice = await this.prisma.invoice.create({
                data: invoiceData,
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
