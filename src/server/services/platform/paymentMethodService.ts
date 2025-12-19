/**
 * Payment Method Service
 * Handles saved payment method management with Razorpay integration
 */

import {  PaymentMethodType, PrismaClient  } from "@/lib/prisma/generated/client";
import { TRPCError } from "@trpc/server";
import { logger } from "../../../lib/logger";
import { RazorpayService } from "../../../lib/services/razorpay";

export interface CreatePaymentMethodInput {
    userId: string;
    methodType: PaymentMethodType;
    razorpayTokenId?: string;
    lastFourDigits?: string;
    cardNetwork?: string;
    bankName?: string;
    upiId?: string;
    nickname?: string;
    expiryMonth?: number;
    expiryYear?: number;
    isDefault?: boolean;
}

export interface UpdatePaymentMethodInput {
    nickname?: string;
    isDefault?: boolean;
    isActive?: boolean;
}

export interface PaymentMethodWithDetails {
    id: string;
    userId: string;
    razorpayCustomerId: string | null;
    razorpayTokenId: string | null;
    methodType: PaymentMethodType;
    lastFourDigits: string | null;
    cardNetwork: string | null;
    bankName: string | null;
    upiId: string | null;
    nickname: string | null;
    expiryMonth: number | null;
    expiryYear: number | null;
    isDefault: boolean;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    lastUsedAt: Date | null;
}

export class PaymentMethodService {
    constructor(
        private prisma: PrismaClient,
        private razorpayService: RazorpayService
    ) { }

    /**
     * Create a new payment method for a user
     */
    async createPaymentMethod(input: CreatePaymentMethodInput): Promise<PaymentMethodWithDetails> {
        try {
            logger.info('Creating payment method', {
                userId: input.userId,
                methodType: input.methodType
            });

            // Get user details for Razorpay customer creation
            const user = await this.prisma.user.findUnique({
                where: { id: input.userId },
                select: { id: true, name: true, email: true, phone: true }
            });

            if (!user) {
                throw new TRPCError({
                    code: 'NOT_FOUND',
                    message: 'User not found'
                });
            }

            let razorpayCustomerId: string | null = null;

            // Always ensure we have a Razorpay customer for payment methods
            try {
                // Check if user already has a Razorpay customer
                const existingPaymentMethod = await this.prisma.paymentMethod.findFirst({
                    where: {
                        userId: input.userId,
                        razorpayCustomerId: { not: null }
                    },
                    select: { razorpayCustomerId: true }
                });

                if (existingPaymentMethod?.razorpayCustomerId) {
                    razorpayCustomerId = existingPaymentMethod.razorpayCustomerId;
                } else {
                    // Create new Razorpay customer using the enhanced method
                    const customerResult = await this.razorpayService.createOrFindCustomer({
                        name: user.name || user.email,
                        email: user.email,
                        contact: user.phone || undefined,
                        notes: {
                            user_id: user.id,
                            created_via: 'payment_method_service'
                        },
                        localUserId: user.id
                    });
                    razorpayCustomerId = customerResult.customerId;
                }
            } catch (error) {
                logger.error('Failed to create/get Razorpay customer', error);
                // Continue without Razorpay customer - we can still save the payment method locally
                // but it won't be fully functional for payments
            }

            // If this is set as default, unset other default payment methods
            if (input.isDefault) {
                await this.prisma.paymentMethod.updateMany({
                    where: {
                        userId: input.userId,
                        isDefault: true
                    },
                    data: { isDefault: false }
                });
            }

            // Create the payment method
            const paymentMethod = await this.prisma.paymentMethod.create({
                data: {
                    userId: input.userId,
                    razorpayCustomerId,
                    razorpayTokenId: input.razorpayTokenId,
                    methodType: input.methodType,
                    lastFourDigits: input.lastFourDigits,
                    cardNetwork: input.cardNetwork,
                    bankName: input.bankName,
                    upiId: input.upiId,
                    nickname: input.nickname,
                    expiryMonth: input.expiryMonth,
                    expiryYear: input.expiryYear,
                    isDefault: input.isDefault || false,
                    isActive: true
                }
            });

            logger.info('Payment method created successfully', {
                paymentMethodId: paymentMethod.id,
                userId: input.userId
            });

            return paymentMethod as PaymentMethodWithDetails;
        } catch (error) {
            logger.error('Failed to create payment method', error);
            if (error instanceof TRPCError) {
                throw error;
            }
            throw new TRPCError({
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to create payment method'
            });
        }
    }

    /**
     * Get all payment methods for a user
     */
    async getPaymentMethods(userId: string): Promise<PaymentMethodWithDetails[]> {
        try {
            logger.info('Fetching payment methods', { userId });

            const paymentMethods = await this.prisma.paymentMethod.findMany({
                where: {
                    userId,
                    isActive: true
                },
                orderBy: [
                    { isDefault: 'desc' },
                    { lastUsedAt: 'desc' },
                    { createdAt: 'desc' }
                ]
            });

            logger.info('Payment methods fetched successfully', {
                userId,
                count: paymentMethods.length
            });

            return paymentMethods as PaymentMethodWithDetails[];
        } catch (error) {
            logger.error('Failed to fetch payment methods', error);
            throw new TRPCError({
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to fetch payment methods'
            });
        }
    }

    /**
     * Get a specific payment method by ID
     */
    async getPaymentMethod(id: string, userId: string): Promise<PaymentMethodWithDetails | null> {
        try {
            logger.info('Fetching payment method', { id, userId });

            const paymentMethod = await this.prisma.paymentMethod.findFirst({
                where: {
                    id,
                    userId,
                    isActive: true
                }
            });

            if (!paymentMethod) {
                return null;
            }

            logger.info('Payment method fetched successfully', { id, userId });
            return paymentMethod as PaymentMethodWithDetails;
        } catch (error) {
            logger.error('Failed to fetch payment method', error);
            throw new TRPCError({
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to fetch payment method'
            });
        }
    }

    /**
     * Update a payment method
     */
    async updatePaymentMethod(
        id: string,
        userId: string,
        updates: UpdatePaymentMethodInput
    ): Promise<PaymentMethodWithDetails> {
        try {
            logger.info('Updating payment method', { id, userId, updates });

            // Check if payment method exists and belongs to user
            const existingPaymentMethod = await this.prisma.paymentMethod.findFirst({
                where: {
                    id,
                    userId,
                    isActive: true
                }
            });

            if (!existingPaymentMethod) {
                throw new TRPCError({
                    code: 'NOT_FOUND',
                    message: 'Payment method not found'
                });
            }

            // If setting as default, unset other default payment methods
            if (updates.isDefault) {
                await this.prisma.paymentMethod.updateMany({
                    where: {
                        userId,
                        isDefault: true,
                        id: { not: id }
                    },
                    data: { isDefault: false }
                });
            }

            // Update the payment method
            const updatedPaymentMethod = await this.prisma.paymentMethod.update({
                where: { id },
                data: {
                    ...updates,
                    updatedAt: new Date()
                }
            });

            logger.info('Payment method updated successfully', { id, userId });
            return updatedPaymentMethod as PaymentMethodWithDetails;
        } catch (error) {
            logger.error('Failed to update payment method', error);
            if (error instanceof TRPCError) {
                throw error;
            }
            throw new TRPCError({
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to update payment method'
            });
        }
    }

    /**
     * Delete a payment method (soft delete)
     */
    async deletePaymentMethod(id: string, userId: string): Promise<void> {
        try {
            logger.info('Deleting payment method', { id, userId });

            // Check if payment method exists and belongs to user
            const existingPaymentMethod = await this.prisma.paymentMethod.findFirst({
                where: {
                    id,
                    userId,
                    isActive: true
                }
            });

            if (!existingPaymentMethod) {
                throw new TRPCError({
                    code: 'NOT_FOUND',
                    message: 'Payment method not found'
                });
            }

            // Soft delete the payment method
            await this.prisma.paymentMethod.update({
                where: { id },
                data: {
                    isActive: false,
                    updatedAt: new Date()
                }
            });

            // If this was the default payment method, set another one as default
            if (existingPaymentMethod.isDefault) {
                const nextPaymentMethod = await this.prisma.paymentMethod.findFirst({
                    where: {
                        userId,
                        isActive: true,
                        id: { not: id }
                    },
                    orderBy: { createdAt: 'desc' }
                });

                if (nextPaymentMethod) {
                    await this.prisma.paymentMethod.update({
                        where: { id: nextPaymentMethod.id },
                        data: { isDefault: true }
                    });
                }
            }

            logger.info('Payment method deleted successfully', { id, userId });
        } catch (error) {
            logger.error('Failed to delete payment method', error);
            if (error instanceof TRPCError) {
                throw error;
            }
            throw new TRPCError({
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to delete payment method'
            });
        }
    }

    /**
     * Set a payment method as default
     */
    async setDefaultPaymentMethod(id: string, userId: string): Promise<PaymentMethodWithDetails> {
        try {
            logger.info('Setting default payment method', { id, userId });

            // Check if payment method exists and belongs to user
            const existingPaymentMethod = await this.prisma.paymentMethod.findFirst({
                where: {
                    id,
                    userId,
                    isActive: true
                }
            });

            if (!existingPaymentMethod) {
                throw new TRPCError({
                    code: 'NOT_FOUND',
                    message: 'Payment method not found'
                });
            }

            // Unset all other default payment methods for this user
            await this.prisma.paymentMethod.updateMany({
                where: {
                    userId,
                    isDefault: true
                },
                data: { isDefault: false }
            });

            // Set this payment method as default
            const updatedPaymentMethod = await this.prisma.paymentMethod.update({
                where: { id },
                data: {
                    isDefault: true,
                    updatedAt: new Date()
                }
            });

            logger.info('Default payment method set successfully', { id, userId });
            return updatedPaymentMethod as PaymentMethodWithDetails;
        } catch (error) {
            logger.error('Failed to set default payment method', error);
            if (error instanceof TRPCError) {
                throw error;
            }
            throw new TRPCError({
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to set default payment method'
            });
        }
    }

    /**
     * Update last used timestamp for a payment method
     */
    async updateLastUsed(id: string, userId: string): Promise<void> {
        try {
            await this.prisma.paymentMethod.updateMany({
                where: {
                    id,
                    userId,
                    isActive: true
                },
                data: {
                    lastUsedAt: new Date(),
                    updatedAt: new Date()
                }
            });

            logger.info('Payment method last used updated', { id, userId });
        } catch (error) {
            logger.error('Failed to update payment method last used', error);
            // Don't throw error for this operation as it's not critical
        }
    }

    /**
     * Get default payment method for a user
     */
    async getDefaultPaymentMethod(userId: string): Promise<PaymentMethodWithDetails | null> {
        try {
            const defaultPaymentMethod = await this.prisma.paymentMethod.findFirst({
                where: {
                    userId,
                    isDefault: true,
                    isActive: true
                }
            });

            return defaultPaymentMethod as PaymentMethodWithDetails | null;
        } catch (error) {
            logger.error('Failed to get default payment method', error);
            return null;
        }
    }

    /**
     * Validate payment method ownership
     */
    async validateOwnership(id: string, userId: string): Promise<boolean> {
        try {
            const paymentMethod = await this.prisma.paymentMethod.findFirst({
                where: {
                    id,
                    userId,
                    isActive: true
                },
                select: { id: true }
            });

            return !!paymentMethod;
        } catch (error) {
            logger.error('Failed to validate payment method ownership', error);
            return false;
        }
    }
}
