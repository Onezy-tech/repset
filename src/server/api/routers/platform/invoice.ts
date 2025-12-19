import {  InvoiceStatus, PlanScope  } from "@/lib/prisma/generated/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createInvoiceNotificationService } from "../../../services/platform/invoiceNotificationService";
import { protectedProcedure, router } from "../../trpc";

export const invoiceRouter = router({
    // Get user's invoice history
    getUserInvoices: protectedProcedure
        .input(
            z.object({
                limit: z.number().min(1).max(100).default(20),
                offset: z.number().min(0).default(0),
                planScope: z.nativeEnum(PlanScope).optional(),
            })
        )
        .query(async ({ ctx, input }) => {
            const invoiceService = createInvoiceNotificationService(ctx.prisma);

            return invoiceService.getUserInvoiceHistory(ctx.user.id, {
                limit: input.limit,
                offset: input.offset,
                planScope: input.planScope,
            });
        }),

    // Get gym's invoice history (for gym admins)
    getGymInvoices: protectedProcedure
        .input(
            z.object({
                gymId: z.string(),
                limit: z.number().min(1).max(100).default(20),
                offset: z.number().min(0).default(0),
            })
        )
        .query(async ({ ctx, input }) => {
            // Get admin profile
            const adminProfile = await ctx.prisma.adminProfile.findUnique({
                where: { userId: ctx.user.id },
            });

            if (!adminProfile) {
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: "Admin access required",
                });
            }

            // Verify user has access to this gym
            const gym = await ctx.prisma.gym.findFirst({
                where: {
                    id: input.gymId,
                    OR: [
                        { creatorId: adminProfile.id },
                        { admins: { some: { id: adminProfile.id } } },
                    ],
                },
            });

            if (!gym) {
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: "You don't have access to this gym",
                });
            }

            const invoiceService = createInvoiceNotificationService(ctx.prisma);

            return invoiceService.getGymInvoiceHistory(input.gymId, {
                limit: input.limit,
                offset: input.offset,
            });
        }),

    // Get invoice details by ID
    getInvoiceById: protectedProcedure
        .input(z.object({ invoiceId: z.string() }))
        .query(async ({ ctx, input }) => {
            const invoiceService = createInvoiceNotificationService(ctx.prisma);
            const invoice = await invoiceService.getInvoiceDetails(input.invoiceId);

            if (!invoice) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "Invoice not found",
                });
            }

            // Verify user has access to this invoice
            if (invoice.userId !== ctx.user.id) {
                // Check if user is admin of the gym (for gym invoices)
                if (invoice.gymId) {
                    const adminProfile = await ctx.prisma.adminProfile.findUnique({
                        where: { userId: ctx.user.id },
                    });

                    if (!adminProfile) {
                        throw new TRPCError({
                            code: "FORBIDDEN",
                            message: "You don't have access to this invoice",
                        });
                    }

                    const gym = await ctx.prisma.gym.findFirst({
                        where: {
                            id: invoice.gymId,
                            OR: [
                                { creatorId: adminProfile.id },
                                { admins: { some: { id: adminProfile.id } } },
                            ],
                        },
                    });

                    if (!gym) {
                        throw new TRPCError({
                            code: "FORBIDDEN",
                            message: "You don't have access to this invoice",
                        });
                    }
                } else {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You don't have access to this invoice",
                    });
                }
            }

            return invoice;
        }),

    // Resend invoice email
    resendInvoiceEmail: protectedProcedure
        .input(z.object({ invoiceId: z.string() }))
        .mutation(async ({ ctx, input }) => {
            const invoiceService = createInvoiceNotificationService(ctx.prisma);
            const invoice = await invoiceService.getInvoiceDetails(input.invoiceId);

            if (!invoice) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "Invoice not found",
                });
            }

            // Verify user has access to this invoice
            if (invoice.userId !== ctx.user.id) {
                // Check if user is admin of the gym (for gym invoices)
                if (invoice.gymId) {
                    const adminProfile = await ctx.prisma.adminProfile.findUnique({
                        where: { userId: ctx.user.id },
                    });

                    if (!adminProfile) {
                        throw new TRPCError({
                            code: "FORBIDDEN",
                            message: "You don't have access to this invoice",
                        });
                    }

                    const gym = await ctx.prisma.gym.findFirst({
                        where: {
                            id: invoice.gymId,
                            OR: [
                                { creatorId: adminProfile.id },
                                { admins: { some: { id: adminProfile.id } } },
                            ],
                        },
                    });

                    if (!gym) {
                        throw new TRPCError({
                            code: "FORBIDDEN",
                            message: "You don't have access to this invoice",
                        });
                    }
                } else {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You don't have access to this invoice",
                    });
                }
            }

            const success = await invoiceService.resendInvoiceEmail(input.invoiceId);

            if (!success) {
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to send invoice email",
                });
            }

            return { success: true };
        }),

    // Generate invoice for existing payment (admin only)
    generateInvoiceForPayment: protectedProcedure
        .input(z.object({ paymentId: z.string() }))
        .mutation(async ({ ctx, input }) => {
            // Get admin profile
            const adminProfile = await ctx.prisma.adminProfile.findUnique({
                where: { userId: ctx.user.id },
            });

            if (!adminProfile) {
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: "Admin access required",
                });
            }

            // Verify payment exists and user has access
            const payment = await ctx.prisma.payment.findUnique({
                where: { id: input.paymentId },
                include: {
                    gym: true,
                    user: true,
                },
            });

            if (!payment) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "Payment not found",
                });
            }

            // For gym payments, verify admin has access to the gym
            if (payment.gymId) {
                const gym = await ctx.prisma.gym.findFirst({
                    where: {
                        id: payment.gymId,
                        OR: [
                            { creatorId: adminProfile.id },
                            { admins: { some: { id: adminProfile.id } } },
                        ],
                    },
                });

                if (!gym) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You don't have access to this payment",
                    });
                }
            }

            const invoiceService = createInvoiceNotificationService(ctx.prisma);
            const result = await invoiceService.generateInvoiceForPayment(input.paymentId);

            return {
                invoice: result.invoice,
                emailSent: result.emailSent,
            };
        }),

    // Get invoice statistics for dashboard
    getInvoiceStats: protectedProcedure
        .input(
            z.object({
                gymId: z.string().optional(),
                startDate: z.date().optional(),
                endDate: z.date().optional(),
            })
        )
        .query(async ({ ctx, input }) => {
            const where: any = {};

            // If gymId is provided, verify access and filter by gym
            if (input.gymId) {
                const adminProfile = await ctx.prisma.adminProfile.findUnique({
                    where: { userId: ctx.user.id },
                });

                if (!adminProfile) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "Admin access required",
                    });
                }

                const gym = await ctx.prisma.gym.findFirst({
                    where: {
                        id: input.gymId,
                        OR: [
                            { creatorId: adminProfile.id },
                            { admins: { some: { id: adminProfile.id } } },
                        ],
                    },
                });

                if (!gym) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You don't have access to this gym",
                    });
                }

                where.gymId = input.gymId;
            } else {
                // Filter by user's invoices
                where.userId = ctx.user.id;
            }

            // Date range filter
            if (input.startDate || input.endDate) {
                where.createdAt = {};
                if (input.startDate) {
                    where.createdAt.gte = input.startDate;
                }
                if (input.endDate) {
                    where.createdAt.lte = input.endDate;
                }
            }

            const [
                totalInvoices,
                paidInvoices,
                pendingInvoices,
                totalAmount,
                paidAmount,
            ] = await Promise.all([
                ctx.prisma.invoice.count({ where }),
                ctx.prisma.invoice.count({
                    where: { ...where, status: InvoiceStatus.PAID },
                }),
                ctx.prisma.invoice.count({
                    where: { ...where, status: { in: [InvoiceStatus.GENERATED, InvoiceStatus.SENT] } },
                }),
                ctx.prisma.invoice.aggregate({
                    where,
                    _sum: { totalAmount: true },
                }),
                ctx.prisma.invoice.aggregate({
                    where: { ...where, status: InvoiceStatus.PAID },
                    _sum: { totalAmount: true },
                }),
            ]);

            return {
                totalInvoices,
                paidInvoices,
                pendingInvoices,
                totalAmount: totalAmount._sum.totalAmount || 0,
                paidAmount: paidAmount._sum.totalAmount || 0,
                pendingAmount: (totalAmount._sum.totalAmount || 0) - (paidAmount._sum.totalAmount || 0),
            };
        }),
});