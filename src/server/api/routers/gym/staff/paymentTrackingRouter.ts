/**
 * Simple Payment Tracking tRPC Router
 * Manual payment tracking for staff members
 */

import { AuthenticationError } from "@/lib/errors";
import { createApiResponse, withServiceErrorHandling } from "@/server/utils/errorHandling";
import { z } from "zod";
import { protectedProcedure, router } from "../../../trpc";

export const paymentTrackingRouter = router({
    // Add a manual payment record
    addPayment: protectedProcedure
        .input(z.object({
            staffId: z.string(),
            gymId: z.string(),
            amount: z.number().positive(),
            paymentDate: z.date(),
            description: z.string(),
            paymentMethod: z.enum(['CASH', 'BANK_TRANSFER', 'CHEQUE', 'UPI', 'OTHER']),
            notes: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Create payment record  
                    const payment = await ctx.prisma.staffPaymentRecord.create({
                        data: {
                            staffId: input.staffId,
                            gymId: input.gymId,
                            amount: input.amount,
                            paymentDate: input.paymentDate,
                            description: input.description,
                            paymentMethod: input.paymentMethod,
                            notes: input.notes,
                            recordedBy: ctx.user.id,
                            isManual: true
                        },
                        include: {
                            staff: {
                                include: {
                                    user: {
                                        select: {
                                            name: true,
                                            email: true
                                        }
                                    }
                                }
                            }
                        }
                    });

                    return createApiResponse(payment, "Payment record added successfully");
                },
                {
                    operationName: "addPayment",
                    userId: ctx.user?.id
                }
            );
        }),

    // Get payment records for a staff member
    getPaymentRecords: protectedProcedure
        .input(z.object({
            staffId: z.string(),
            gymId: z.string(),
            startDate: z.date().optional(),
            endDate: z.date().optional(),
            limit: z.number().optional().default(50)
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const whereClause: any = {
                        staffId: input.staffId,
                        gymId: input.gymId
                    };

                    if (input.startDate || input.endDate) {
                        whereClause.paymentDate = {};
                        if (input.startDate) {
                            whereClause.paymentDate.gte = input.startDate;
                        }
                        if (input.endDate) {
                            whereClause.paymentDate.lte = input.endDate;
                        }
                    }

                    const records = await ctx.prisma.staffPaymentRecord.findMany({
                        where: whereClause,
                        orderBy: { paymentDate: 'desc' },
                        take: input.limit,
                        include: {
                            staff: {
                                include: {
                                    user: {
                                        select: {
                                            name: true,
                                            email: true
                                        }
                                    }
                                }
                            }
                        }
                    });

                    return createApiResponse(records, "Payment records retrieved");
                },
                {
                    operationName: "getPaymentRecords",
                    userId: ctx.user?.id
                }
            );
        }),

    // Get payment summary for a staff member
    getPaymentSummary: protectedProcedure
        .input(z.object({
            staffId: z.string(),
            gymId: z.string(),
            startDate: z.date(),
            endDate: z.date()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const records = await ctx.prisma.staffPaymentRecord.findMany({
                        where: {
                            staffId: input.staffId,
                            gymId: input.gymId,
                            paymentDate: {
                                gte: input.startDate,
                                lte: input.endDate
                            }
                        }
                    });

                    const totalAmount = records.reduce((sum, record) => sum + (typeof record.amount === 'number' ? record.amount : record.amount.toNumber()), 0);
                    const paymentsByMethod = records.reduce((acc, record) => {
                        acc[record.paymentMethod] = (acc[record.paymentMethod] || 0) + (typeof record.amount === 'number' ? record.amount : record.amount.toNumber());
                        return acc;
                    }, {} as Record<string, number>);

                    const summary = {
                        totalPayments: records.length,
                        totalAmount: Math.round(totalAmount * 100) / 100,
                        averagePayment: records.length > 0 ? Math.round((totalAmount / records.length) * 100) / 100 : 0,
                        paymentsByMethod,
                        period: {
                            startDate: input.startDate,
                            endDate: input.endDate
                        }
                    };

                    return createApiResponse(summary, "Payment summary calculated");
                },
                {
                    operationName: "getPaymentSummary",
                    userId: ctx.user?.id
                }
            );
        }),

    // Update a payment record
    updatePayment: protectedProcedure
        .input(z.object({
            paymentId: z.string(),
            gymId: z.string(),
            amount: z.number().positive().optional(),
            paymentDate: z.date().optional(),
            description: z.string().optional(),
            paymentMethod: z.enum(['CASH', 'BANK_TRANSFER', 'CHEQUE', 'UPI', 'OTHER']).optional(),
            notes: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const { paymentId, gymId, ...updateData } = input;

                    const updatedPayment = await ctx.prisma.staffPaymentRecord.update({
                        where: {
                            id: paymentId,
                            gymId: gymId
                        },
                        data: {
                            ...updateData,
                            updatedAt: new Date()
                        },
                        include: {
                            staff: {
                                include: {
                                    user: {
                                        select: {
                                            name: true,
                                            email: true
                                        }
                                    }
                                }
                            }
                        }
                    });

                    return createApiResponse(updatedPayment, "Payment record updated successfully");
                },
                {
                    operationName: "updatePayment",
                    userId: ctx.user?.id
                }
            );
        }),

    // Delete a payment record
    deletePayment: protectedProcedure
        .input(z.object({
            paymentId: z.string(),
            gymId: z.string()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    await ctx.prisma.staffPaymentRecord.delete({
                        where: {
                            id: input.paymentId,
                            gymId: input.gymId
                        }
                    });

                    return createApiResponse(null, "Payment record deleted successfully");
                },
                {
                    operationName: "deletePayment",
                    userId: ctx.user?.id
                }
            );
        }),

    // Get all payment records for gym (admin view)
    getGymPaymentRecords: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            startDate: z.date().optional(),
            endDate: z.date().optional(),
            staffId: z.string().optional(),
            paymentMethod: z.enum(['CASH', 'BANK_TRANSFER', 'CHEQUE', 'UPI', 'OTHER']).optional(),
            limit: z.number().optional().default(100)
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const whereClause: any = {
                        gymId: input.gymId
                    };

                    if (input.staffId) {
                        whereClause.staffId = input.staffId;
                    }

                    if (input.paymentMethod) {
                        whereClause.paymentMethod = input.paymentMethod;
                    }

                    if (input.startDate || input.endDate) {
                        whereClause.paymentDate = {};
                        if (input.startDate) {
                            whereClause.paymentDate.gte = input.startDate;
                        }
                        if (input.endDate) {
                            whereClause.paymentDate.lte = input.endDate;
                        }
                    }

                    const records = await ctx.prisma.staffPaymentRecord.findMany({
                        where: whereClause,
                        orderBy: { paymentDate: 'desc' },
                        take: input.limit,
                        include: {
                            staff: {
                                include: {
                                    user: {
                                        select: {
                                            name: true,
                                            email: true
                                        }
                                    }
                                }
                            }
                        }
                    });

                    const totalAmount = records.reduce((sum, record) => sum + (typeof record.amount === 'number' ? record.amount : record.amount.toNumber()), 0);

                    return createApiResponse({
                        records,
                        totalAmount: Math.round(totalAmount * 100) / 100,
                        totalRecords: records.length
                    }, "Gym payment records retrieved");
                },
                {
                    operationName: "getGymPaymentRecords",
                    userId: ctx.user?.id
                }
            );
        })
});