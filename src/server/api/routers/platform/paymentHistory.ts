import {  InvoiceStatus, PaymentStatus, PlanScope  } from "@/lib/prisma/generated/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createInvoiceNotificationService } from "../../../services/platform/invoiceNotificationService";
import { protectedProcedure, router } from "../../trpc";

// Input validation schemas
const paymentHistoryFiltersSchema = z.object({
    status: z.array(z.nativeEnum(PaymentStatus)).optional(),
    planScope: z.nativeEnum(PlanScope).optional(),
    dateFrom: z.string().datetime().optional(),
    dateTo: z.string().datetime().optional(),
    search: z.string().optional(),
    limit: z.number().min(1).max(100).default(20),
    offset: z.number().min(0).default(0),
});

const invoiceFiltersSchema = z.object({
    status: z.array(z.nativeEnum(InvoiceStatus)).optional(),
    planScope: z.nativeEnum(PlanScope).optional(),
    dateFrom: z.string().datetime().optional(),
    dateTo: z.string().datetime().optional(),
    search: z.string().optional(),
    limit: z.number().min(1).max(100).default(20),
    offset: z.number().min(0).default(0),
});

export const paymentHistoryRouter = router({
    /**
     * Get user's payment history with filtering and search
     */
    getPaymentHistory: protectedProcedure
        .input(paymentHistoryFiltersSchema)
        .query(async ({ ctx, input }) => {
            try {
                const userId = ctx.user.id;

                // Build where clause for filtering
                const where: any = {
                    userId,
                };

                if (input.status && input.status.length > 0) {
                    where.status = { in: input.status };
                }

                if (input.planScope) {
                    where.planScope = input.planScope;
                }

                if (input.dateFrom || input.dateTo) {
                    where.createdAt = {};
                    if (input.dateFrom) {
                        where.createdAt.gte = new Date(input.dateFrom);
                    }
                    if (input.dateTo) {
                        where.createdAt.lte = new Date(input.dateTo);
                    }
                }

                // Search functionality
                if (input.search) {
                    where.OR = [
                        { providerPaymentId: { contains: input.search, mode: 'insensitive' } },
                        { providerOrderId: { contains: input.search, mode: 'insensitive' } },
                        { receiptNumber: { contains: input.search, mode: 'insensitive' } },
                        { notes: { contains: input.search, mode: 'insensitive' } },
                        {
                            gymSubscription: {
                                plan: {
                                    name: { contains: input.search, mode: 'insensitive' }
                                }
                            }
                        },
                        {
                            platformSubscription: {
                                plan: {
                                    name: { contains: input.search, mode: 'insensitive' }
                                }
                            }
                        }
                    ];
                }

                // Get payments with related data
                const [payments, totalCount] = await Promise.all([
                    ctx.prisma.payment.findMany({
                        where,
                        include: {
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
                            invoice: {
                                select: {
                                    id: true,
                                    invoiceNumber: true,
                                    status: true,
                                    pdfUrl: true,
                                },
                            },
                        },
                        orderBy: { createdAt: 'desc' },
                        take: input.limit,
                        skip: input.offset,
                    }),
                    ctx.prisma.payment.count({ where }),
                ]);

                // Format payments for frontend
                const formattedPayments = payments.map((payment) => ({
                    id: payment.id,
                    amount: payment.amount,
                    currency: payment.currency,
                    status: payment.status,
                    paymentType: payment.paymentType,
                    providerPaymentId: payment.providerPaymentId,
                    providerOrderId: payment.providerOrderId,
                    receiptNumber: payment.receiptNumber,
                    planScope: payment.planScope,
                    createdAt: payment.createdAt,
                    updatedAt: payment.updatedAt,
                    notes: payment.notes,
                    discountAmount: payment.discountAmount,
                    originalAmount: payment.originalAmount,
                    finalAmount: payment.finalAmount,

                    // Plan information
                    planName: payment.planScope === PlanScope.PLATFORM
                        ? payment.platformSubscription?.plan.name
                        : payment.gymSubscription?.plan.name,
                    gymName: payment.gymSubscription?.plan.gym?.name,

                    // Invoice information
                    invoice: payment.invoice ? {
                        id: payment.invoice.id,
                        invoiceNumber: payment.invoice.invoiceNumber,
                        status: payment.invoice.status,
                        pdfUrl: payment.invoice.pdfUrl,
                    } : null,
                }));

                // Calculate summary statistics
                const summary = {
                    totalPaid: payments
                        .filter(p => p.status === PaymentStatus.CAPTURED)
                        .reduce((sum, p) => sum + p.amount, 0),
                    totalPending: payments
                        .filter(p => p.status === PaymentStatus.PENDING)
                        .reduce((sum, p) => sum + p.amount, 0),
                    totalFailed: payments
                        .filter(p => p.status === PaymentStatus.FAILED)
                        .reduce((sum, p) => sum + p.amount, 0),
                    totalRefunded: payments
                        .filter(p => p.status === PaymentStatus.REFUNDED)
                        .reduce((sum, p) => sum + p.amount, 0),
                    totalTransactions: totalCount,
                };

                return {
                    success: true,
                    data: {
                        payments: formattedPayments,
                        summary,
                        pagination: {
                            total: totalCount,
                            limit: input.limit,
                            offset: input.offset,
                            hasMore: input.offset + input.limit < totalCount,
                        },
                    },
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to get payment history:", error);
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to retrieve payment history",
                    cause: error,
                });
            }
        }),

    /**
     * Get user's invoice history with filtering
     */
    getInvoiceHistory: protectedProcedure
        .input(invoiceFiltersSchema)
        .query(async ({ ctx, input }) => {
            try {
                const invoiceService = createInvoiceNotificationService(ctx.prisma);

                const result = await invoiceService.getUserInvoiceHistory(ctx.user.id, {
                    limit: input.limit,
                    offset: input.offset,
                    planScope: input.planScope,
                });

                // Apply additional filtering if needed
                let filteredInvoices = result.invoices;

                if (input.status && input.status.length > 0) {
                    filteredInvoices = filteredInvoices.filter(invoice =>
                        input.status!.includes(invoice.status)
                    );
                }

                if (input.dateFrom || input.dateTo) {
                    filteredInvoices = filteredInvoices.filter(invoice => {
                        const invoiceDate = invoice.createdAt;
                        if (input.dateFrom && invoiceDate < new Date(input.dateFrom)) return false;
                        if (input.dateTo && invoiceDate > new Date(input.dateTo)) return false;
                        return true;
                    });
                }

                if (input.search) {
                    const searchLower = input.search.toLowerCase();
                    filteredInvoices = filteredInvoices.filter(invoice =>
                        invoice.invoiceNumber.toLowerCase().includes(searchLower) ||
                        invoice.description?.toLowerCase().includes(searchLower) ||
                        invoice.payment.providerPaymentId?.toLowerCase().includes(searchLower)
                    );
                }

                return {
                    success: true,
                    data: {
                        invoices: filteredInvoices,
                        total: result.total,
                        pagination: {
                            total: result.total,
                            limit: input.limit,
                            offset: input.offset,
                            hasMore: input.offset + input.limit < result.total,
                        },
                    },
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to get invoice history:", error);
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to retrieve invoice history",
                    cause: error,
                });
            }
        }),

    /**
     * Get payment details by ID
     */
    getPaymentDetails: protectedProcedure
        .input(z.object({ paymentId: z.string() }))
        .query(async ({ ctx, input }) => {
            try {
                const payment = await ctx.prisma.payment.findFirst({
                    where: {
                        id: input.paymentId,
                        userId: ctx.user.id, // Ensure user can only access their own payments
                    },
                    include: {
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
                        invoice: true,
                        recordedByAdmin: {
                            include: {
                                user: {
                                    select: {
                                        name: true,
                                        email: true,
                                    },
                                },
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

                return {
                    success: true,
                    data: payment,
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to get payment details:", error);
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to retrieve payment details",
                    cause: error,
                });
            }
        }),

    /**
     * Download invoice PDF
     */
    downloadInvoice: protectedProcedure
        .input(z.object({ invoiceId: z.string() }))
        .query(async ({ ctx, input }) => {
            try {
                const invoice = await ctx.prisma.invoice.findFirst({
                    where: {
                        id: input.invoiceId,
                        userId: ctx.user.id, // Ensure user can only access their own invoices
                    },
                });

                if (!invoice) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Invoice not found",
                    });
                }

                if (!invoice.pdfUrl) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Invoice PDF not available",
                    });
                }

                return {
                    success: true,
                    data: {
                        pdfUrl: invoice.pdfUrl,
                        invoiceNumber: invoice.invoiceNumber,
                    },
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to get invoice PDF:", error);
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to retrieve invoice PDF",
                    cause: error,
                });
            }
        }),

    /**
     * Resend invoice email
     */
    resendInvoiceEmail: protectedProcedure
        .input(z.object({ invoiceId: z.string() }))
        .mutation(async ({ ctx, input }) => {
            try {
                // Verify user owns this invoice
                const invoice = await ctx.prisma.invoice.findFirst({
                    where: {
                        id: input.invoiceId,
                        userId: ctx.user.id,
                    },
                });

                if (!invoice) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Invoice not found",
                    });
                }

                const invoiceService = createInvoiceNotificationService(ctx.prisma);
                const emailSent = await invoiceService.resendInvoiceEmail(input.invoiceId);

                return {
                    success: true,
                    data: {
                        emailSent,
                        message: emailSent ? "Invoice email sent successfully" : "Failed to send invoice email",
                    },
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to resend invoice email:", error);
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to resend invoice email",
                    cause: error,
                });
            }
        }),

    /**
     * Generate invoice for existing payment (if missing)
     */
    generateInvoice: protectedProcedure
        .input(z.object({ paymentId: z.string() }))
        .mutation(async ({ ctx, input }) => {
            try {
                // Verify user owns this payment
                const payment = await ctx.prisma.payment.findFirst({
                    where: {
                        id: input.paymentId,
                        userId: ctx.user.id,
                        status: PaymentStatus.CAPTURED, // Only generate invoices for captured payments
                    },
                });

                if (!payment) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Payment not found or not eligible for invoice generation",
                    });
                }

                const invoiceService = createInvoiceNotificationService(ctx.prisma);
                const result = await invoiceService.generateInvoiceForPayment(input.paymentId);

                return {
                    success: true,
                    data: {
                        invoice: result.invoice,
                        emailSent: result.emailSent,
                        message: "Invoice generated successfully",
                    },
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to generate invoice:", error);
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to generate invoice",
                    cause: error,
                });
            }
        }),

    /**
     * Export payment history to CSV
     */
    exportPaymentHistory: protectedProcedure
        .input(paymentHistoryFiltersSchema.omit({ limit: true, offset: true }))
        .query(async ({ ctx, input }) => {
            try {
                const userId = ctx.user.id;

                // Build where clause (same as getPaymentHistory)
                const where: any = { userId };

                if (input.status && input.status.length > 0) {
                    where.status = { in: input.status };
                }

                if (input.planScope) {
                    where.planScope = input.planScope;
                }

                if (input.dateFrom || input.dateTo) {
                    where.createdAt = {};
                    if (input.dateFrom) {
                        where.createdAt.gte = new Date(input.dateFrom);
                    }
                    if (input.dateTo) {
                        where.createdAt.lte = new Date(input.dateTo);
                    }
                }

                if (input.search) {
                    where.OR = [
                        { providerPaymentId: { contains: input.search, mode: 'insensitive' } },
                        { providerOrderId: { contains: input.search, mode: 'insensitive' } },
                        { receiptNumber: { contains: input.search, mode: 'insensitive' } },
                        { notes: { contains: input.search, mode: 'insensitive' } },
                    ];
                }

                // Get all matching payments (no limit for export)
                const payments = await ctx.prisma.payment.findMany({
                    where,
                    include: {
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
                        invoice: {
                            select: {
                                invoiceNumber: true,
                            },
                        },
                    },
                    orderBy: { createdAt: 'desc' },
                });

                // Format for CSV export
                const csvData = payments.map((payment) => ({
                    date: payment.createdAt.toISOString().split('T')[0],
                    invoiceNumber: payment.invoice?.invoiceNumber || '',
                    description: payment.planScope === PlanScope.PLATFORM
                        ? payment.platformSubscription?.plan.name || 'Platform Subscription'
                        : `${payment.gymSubscription?.plan.name || 'Gym Membership'}${payment.gymSubscription?.plan.gym?.name ? ` - ${payment.gymSubscription.plan.gym.name}` : ''}`,
                    amount: payment.amount,
                    currency: payment.currency,
                    status: payment.status,
                    paymentType: payment.paymentType,
                    paymentId: payment.providerPaymentId || payment.providerOrderId,
                    receiptNumber: payment.receiptNumber || '',
                    notes: payment.notes || '',
                }));

                return {
                    success: true,
                    data: {
                        csvData,
                        filename: `payment-history-${new Date().toISOString().split('T')[0]}.csv`,
                    },
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to export payment history:", error);
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to export payment history",
                    cause: error,
                });
            }
        }),
});