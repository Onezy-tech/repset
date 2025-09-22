/**
 * Payment Method Service Tests
 * Tests for payment method management functionality
 */

import { PrismaClient } from '@prisma/client';
import { TRPCError } from '@trpc/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RazorpayService } from '../../../../lib/services/razorpay';
import { CreatePaymentMethodInput, PaymentMethodService } from '../paymentMethodService';

// Define PaymentMethodType enum for testing since it's not generated yet
enum PaymentMethodType {
    CARD = 'CARD',
    UPI = 'UPI',
    NETBANKING = 'NETBANKING',
    WALLET = 'WALLET'
}

// Mock Prisma Client
const mockPrisma = {
    user: {
        findUnique: vi.fn(),
    },
    paymentMethod: {
        create: vi.fn(),
        findMany: vi.fn(),
        findFirst: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
    },
} as unknown as PrismaClient;

// Mock Razorpay Service
const mockRazorpayService = {
    createCustomer: vi.fn(),
} as unknown as RazorpayService;

describe('PaymentMethodService', () => {
    let paymentMethodService: PaymentMethodService;

    const mockUser = {
        id: 'user_123',
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+1234567890',
    };

    const mockPaymentMethod = {
        id: 'pm_123',
        userId: 'user_123',
        razorpayCustomerId: 'cust_123',
        razorpayTokenId: 'token_123',
        methodType: PaymentMethodType.CARD,
        lastFourDigits: '1234',
        cardNetwork: 'Visa',
        bankName: null,
        upiId: null,
        nickname: 'My Card',
        expiryMonth: 12,
        expiryYear: 2025,
        isDefault: true,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastUsedAt: null,
    };

    beforeEach(() => {
        paymentMethodService = new PaymentMethodService(mockPrisma, mockRazorpayService);
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.resetAllMocks();
    });

    describe('createPaymentMethod', () => {
        const createInput: CreatePaymentMethodInput = {
            userId: 'user_123',
            methodType: PaymentMethodType.CARD,
            razorpayTokenId: 'token_123',
            lastFourDigits: '1234',
            cardNetwork: 'Visa',
            nickname: 'My Card',
            expiryMonth: 12,
            expiryYear: 2025,
            isDefault: true,
        };

        it('should create a payment method successfully', async () => {
            // Mock user lookup
            mockPrisma.user.findUnique = vi.fn().mockResolvedValue(mockUser);

            // Mock existing payment method check (none found)
            mockPrisma.paymentMethod.findFirst = vi.fn().mockResolvedValue(null);

            // Mock Razorpay customer creation
            mockRazorpayService.createCustomer = vi.fn().mockResolvedValue({
                id: 'cust_123',
            });

            // Mock unset default payment methods
            mockPrisma.paymentMethod.updateMany = vi.fn().mockResolvedValue({ count: 0 });

            // Mock payment method creation
            mockPrisma.paymentMethod.create = vi.fn().mockResolvedValue(mockPaymentMethod);

            const result = await paymentMethodService.createPaymentMethod(createInput);

            expect(result).toEqual(mockPaymentMethod);
            expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
                where: { id: 'user_123' },
                select: { id: true, name: true, email: true, phone: true }
            });
            expect(mockRazorpayService.createCustomer).toHaveBeenCalledWith({
                name: 'John Doe',
                email: 'john@example.com',
                contact: '+1234567890',
                notes: {
                    user_id: 'user_123',
                    created_via: 'payment_method_service'
                }
            });
            expect(mockPrisma.paymentMethod.create).toHaveBeenCalledWith({
                data: {
                    userId: 'user_123',
                    razorpayCustomerId: 'cust_123',
                    razorpayTokenId: 'token_123',
                    methodType: PaymentMethodType.CARD,
                    lastFourDigits: '1234',
                    cardNetwork: 'Visa',
                    bankName: undefined,
                    upiId: undefined,
                    nickname: 'My Card',
                    expiryMonth: 12,
                    expiryYear: 2025,
                    isDefault: true,
                    isActive: true
                }
            });
        });

        it('should throw error if user not found', async () => {
            mockPrisma.user.findUnique = vi.fn().mockResolvedValue(null);

            await expect(paymentMethodService.createPaymentMethod(createInput))
                .rejects.toThrow(TRPCError);
        });

        it('should use existing Razorpay customer if available', async () => {
            mockPrisma.user.findUnique = vi.fn().mockResolvedValue(mockUser);
            mockPrisma.paymentMethod.findFirst = vi.fn().mockResolvedValue({
                razorpayCustomerId: 'existing_cust_123'
            });
            mockPrisma.paymentMethod.updateMany = vi.fn().mockResolvedValue({ count: 0 });
            mockPrisma.paymentMethod.create = vi.fn().mockResolvedValue({
                ...mockPaymentMethod,
                razorpayCustomerId: 'existing_cust_123'
            });

            const result = await paymentMethodService.createPaymentMethod(createInput);

            expect(mockRazorpayService.createCustomer).not.toHaveBeenCalled();
            expect(result.razorpayCustomerId).toBe('existing_cust_123');
        });

        it('should unset other default payment methods when creating default', async () => {
            mockPrisma.user.findUnique = vi.fn().mockResolvedValue(mockUser);
            mockPrisma.paymentMethod.findFirst = vi.fn().mockResolvedValue(null);
            mockRazorpayService.createCustomer = vi.fn().mockResolvedValue({ id: 'cust_123' });
            mockPrisma.paymentMethod.updateMany = vi.fn().mockResolvedValue({ count: 1 });
            mockPrisma.paymentMethod.create = vi.fn().mockResolvedValue(mockPaymentMethod);

            await paymentMethodService.createPaymentMethod(createInput);

            expect(mockPrisma.paymentMethod.updateMany).toHaveBeenCalledWith({
                where: {
                    userId: 'user_123',
                    isDefault: true
                },
                data: { isDefault: false }
            });
        });
    });

    describe('getPaymentMethods', () => {
        it('should return all active payment methods for user', async () => {
            const mockPaymentMethods = [mockPaymentMethod];
            mockPrisma.paymentMethod.findMany = vi.fn().mockResolvedValue(mockPaymentMethods);

            const result = await paymentMethodService.getPaymentMethods('user_123');

            expect(result).toEqual(mockPaymentMethods);
            expect(mockPrisma.paymentMethod.findMany).toHaveBeenCalledWith({
                where: {
                    userId: 'user_123',
                    isActive: true
                },
                orderBy: [
                    { isDefault: 'desc' },
                    { lastUsedAt: 'desc' },
                    { createdAt: 'desc' }
                ]
            });
        });

        it('should return empty array if no payment methods found', async () => {
            mockPrisma.paymentMethod.findMany = vi.fn().mockResolvedValue([]);

            const result = await paymentMethodService.getPaymentMethods('user_123');

            expect(result).toEqual([]);
        });
    });

    describe('getPaymentMethod', () => {
        it('should return payment method if found and belongs to user', async () => {
            mockPrisma.paymentMethod.findFirst = vi.fn().mockResolvedValue(mockPaymentMethod);

            const result = await paymentMethodService.getPaymentMethod('pm_123', 'user_123');

            expect(result).toEqual(mockPaymentMethod);
            expect(mockPrisma.paymentMethod.findFirst).toHaveBeenCalledWith({
                where: {
                    id: 'pm_123',
                    userId: 'user_123',
                    isActive: true
                }
            });
        });

        it('should return null if payment method not found', async () => {
            mockPrisma.paymentMethod.findFirst = vi.fn().mockResolvedValue(null);

            const result = await paymentMethodService.getPaymentMethod('pm_123', 'user_123');

            expect(result).toBeNull();
        });
    });

    describe('updatePaymentMethod', () => {
        const updates = {
            nickname: 'Updated Card',
            isDefault: true
        };

        it('should update payment method successfully', async () => {
            mockPrisma.paymentMethod.findFirst = vi.fn().mockResolvedValue(mockPaymentMethod);
            mockPrisma.paymentMethod.updateMany = vi.fn().mockResolvedValue({ count: 0 });
            mockPrisma.paymentMethod.update = vi.fn().mockResolvedValue({
                ...mockPaymentMethod,
                ...updates
            });

            const result = await paymentMethodService.updatePaymentMethod('pm_123', 'user_123', updates);

            expect(result.nickname).toBe('Updated Card');
            expect(mockPrisma.paymentMethod.update).toHaveBeenCalledWith({
                where: { id: 'pm_123' },
                data: {
                    ...updates,
                    updatedAt: expect.any(Date)
                }
            });
        });

        it('should throw error if payment method not found', async () => {
            mockPrisma.paymentMethod.findFirst = vi.fn().mockResolvedValue(null);

            await expect(paymentMethodService.updatePaymentMethod('pm_123', 'user_123', updates))
                .rejects.toThrow(TRPCError);
        });

        it('should unset other defaults when setting as default', async () => {
            mockPrisma.paymentMethod.findFirst = vi.fn().mockResolvedValue(mockPaymentMethod);
            mockPrisma.paymentMethod.updateMany = vi.fn().mockResolvedValue({ count: 1 });
            mockPrisma.paymentMethod.update = vi.fn().mockResolvedValue({
                ...mockPaymentMethod,
                ...updates
            });

            await paymentMethodService.updatePaymentMethod('pm_123', 'user_123', updates);

            expect(mockPrisma.paymentMethod.updateMany).toHaveBeenCalledWith({
                where: {
                    userId: 'user_123',
                    isDefault: true,
                    id: { not: 'pm_123' }
                },
                data: { isDefault: false }
            });
        });
    });

    describe('deletePaymentMethod', () => {
        it('should soft delete payment method successfully', async () => {
            mockPrisma.paymentMethod.findFirst = vi.fn().mockResolvedValue(mockPaymentMethod);
            mockPrisma.paymentMethod.update = vi.fn().mockResolvedValue({
                ...mockPaymentMethod,
                isActive: false
            });

            await paymentMethodService.deletePaymentMethod('pm_123', 'user_123');

            expect(mockPrisma.paymentMethod.update).toHaveBeenCalledWith({
                where: { id: 'pm_123' },
                data: {
                    isActive: false,
                    updatedAt: expect.any(Date)
                }
            });
        });

        it('should throw error if payment method not found', async () => {
            mockPrisma.paymentMethod.findFirst = vi.fn().mockResolvedValue(null);

            await expect(paymentMethodService.deletePaymentMethod('pm_123', 'user_123'))
                .rejects.toThrow(TRPCError);
        });

        it('should set another payment method as default if deleting default', async () => {
            const defaultPaymentMethod = { ...mockPaymentMethod, isDefault: true };
            const nextPaymentMethod = { ...mockPaymentMethod, id: 'pm_456', isDefault: false };

            mockPrisma.paymentMethod.findFirst = vi.fn()
                .mockResolvedValueOnce(defaultPaymentMethod) // First call for existence check
                .mockResolvedValueOnce(nextPaymentMethod); // Second call for next payment method

            mockPrisma.paymentMethod.update = vi.fn()
                .mockResolvedValueOnce({ ...defaultPaymentMethod, isActive: false }) // Delete operation
                .mockResolvedValueOnce({ ...nextPaymentMethod, isDefault: true }); // Set new default

            await paymentMethodService.deletePaymentMethod('pm_123', 'user_123');

            expect(mockPrisma.paymentMethod.update).toHaveBeenCalledTimes(2);
            expect(mockPrisma.paymentMethod.update).toHaveBeenNthCalledWith(2, {
                where: { id: 'pm_456' },
                data: { isDefault: true }
            });
        });
    });

    describe('setDefaultPaymentMethod', () => {
        it('should set payment method as default successfully', async () => {
            mockPrisma.paymentMethod.findFirst = vi.fn().mockResolvedValue(mockPaymentMethod);
            mockPrisma.paymentMethod.updateMany = vi.fn().mockResolvedValue({ count: 1 });
            mockPrisma.paymentMethod.update = vi.fn().mockResolvedValue({
                ...mockPaymentMethod,
                isDefault: true
            });

            const result = await paymentMethodService.setDefaultPaymentMethod('pm_123', 'user_123');

            expect(result.isDefault).toBe(true);
            expect(mockPrisma.paymentMethod.updateMany).toHaveBeenCalledWith({
                where: {
                    userId: 'user_123',
                    isDefault: true
                },
                data: { isDefault: false }
            });
            expect(mockPrisma.paymentMethod.update).toHaveBeenCalledWith({
                where: { id: 'pm_123' },
                data: {
                    isDefault: true,
                    updatedAt: expect.any(Date)
                }
            });
        });

        it('should throw error if payment method not found', async () => {
            mockPrisma.paymentMethod.findFirst = vi.fn().mockResolvedValue(null);

            await expect(paymentMethodService.setDefaultPaymentMethod('pm_123', 'user_123'))
                .rejects.toThrow(TRPCError);
        });
    });

    describe('getDefaultPaymentMethod', () => {
        it('should return default payment method if exists', async () => {
            mockPrisma.paymentMethod.findFirst = vi.fn().mockResolvedValue(mockPaymentMethod);

            const result = await paymentMethodService.getDefaultPaymentMethod('user_123');

            expect(result).toEqual(mockPaymentMethod);
            expect(mockPrisma.paymentMethod.findFirst).toHaveBeenCalledWith({
                where: {
                    userId: 'user_123',
                    isDefault: true,
                    isActive: true
                }
            });
        });

        it('should return null if no default payment method exists', async () => {
            mockPrisma.paymentMethod.findFirst = vi.fn().mockResolvedValue(null);

            const result = await paymentMethodService.getDefaultPaymentMethod('user_123');

            expect(result).toBeNull();
        });
    });

    describe('validateOwnership', () => {
        it('should return true if user owns payment method', async () => {
            mockPrisma.paymentMethod.findFirst = vi.fn().mockResolvedValue({ id: 'pm_123' });

            const result = await paymentMethodService.validateOwnership('pm_123', 'user_123');

            expect(result).toBe(true);
        });

        it('should return false if user does not own payment method', async () => {
            mockPrisma.paymentMethod.findFirst = vi.fn().mockResolvedValue(null);

            const result = await paymentMethodService.validateOwnership('pm_123', 'user_123');

            expect(result).toBe(false);
        });
    });

    describe('updateLastUsed', () => {
        it('should update last used timestamp', async () => {
            mockPrisma.paymentMethod.updateMany = vi.fn().mockResolvedValue({ count: 1 });

            await paymentMethodService.updateLastUsed('pm_123', 'user_123');

            expect(mockPrisma.paymentMethod.updateMany).toHaveBeenCalledWith({
                where: {
                    id: 'pm_123',
                    userId: 'user_123',
                    isActive: true
                },
                data: {
                    lastUsedAt: expect.any(Date),
                    updatedAt: expect.any(Date)
                }
            });
        });

        it('should not throw error if update fails', async () => {
            mockPrisma.paymentMethod.updateMany = vi.fn().mockRejectedValue(new Error('Database error'));

            // Should not throw
            await expect(paymentMethodService.updateLastUsed('pm_123', 'user_123'))
                .resolves.toBeUndefined();
        });
    });
});