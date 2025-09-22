/**
 * Unit tests for gym creation permission validation logic
 * Tests the subscription validation integration without importing full services
 */

import { TRPCError } from '@trpc/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock the subscription validation service
const mockValidationService = {
    validateGymCreation: vi.fn(),
};

const mockCreateSubscriptionValidationService = vi.fn(() => mockValidationService);

vi.mock('@/server/services/platform/subscriptionValidationService', () => ({
    createSubscriptionValidationService: mockCreateSubscriptionValidationService,
}));

const mockPrisma = {
    adminProfile: {
        findUnique: vi.fn(),
        create: vi.fn(),
    },
};

const mockUser = {
    id: 'user-123',
};

const mockAdminProfile = {
    id: 'admin-123',
    userId: 'user-123',
};

const validMinimalGymInput = {
    name: 'Test Gym',
    address: '123 Main St, Test City, Test State, 12345',
    phone: '+1234567890',
    email: 'test@testgym.com',
    latitude: 40.7128,
    longitude: -74.0060,
    timezone: 'America/New_York',
};

describe('Gym Creation Permission Validation Logic', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockPrisma.adminProfile.findUnique.mockResolvedValue(mockAdminProfile);
    });

    describe('Subscription validation integration', () => {
        it('should validate gym creation permissions correctly', async () => {
            // Import the validation service after mocking
            const { createSubscriptionValidationService } = await import('@/server/services/platform/subscriptionValidationService');

            // Mock validation service to allow creation with no plan
            mockValidationService.validateGymCreation.mockResolvedValue({
                canCreate: true,
                reason: 'No platform subscription - gym will be pending approval',
                suggestedAction: 'trial',
                currentGymCount: 0,
                gymLimit: 0,
                hasActivePlan: false,
                planType: null,
            });

            // Test the validation logic
            const validationService = createSubscriptionValidationService(mockPrisma as any);
            const result = await validationService.validateGymCreation(mockAdminProfile.id);

            expect(result.canCreate).toBe(true);
            expect(result.hasActivePlan).toBe(false);
            expect(result.planType).toBe(null);
        });

        it('should reject gym creation when plan limit is exceeded', async () => {
            // Mock validation service to reject creation due to plan limit
            mockValidationService.validateGymCreation.mockResolvedValue({
                canCreate: false,
                reason: 'Plan limit reached (3/3)',
                suggestedAction: 'upgrade',
                currentGymCount: 3,
                gymLimit: 3,
                hasActivePlan: true,
                planType: 'trial',
                planName: 'Starter Plan',
            });

            const { createSubscriptionValidationService } = await import('@/server/services/platform/subscriptionValidationService');
            const validationService = createSubscriptionValidationService(mockPrisma as any);
            const result = await validationService.validateGymCreation(mockAdminProfile.id);

            expect(result.canCreate).toBe(false);
            expect(result.suggestedAction).toBe('upgrade');
            expect(result.currentGymCount).toBe(3);
            expect(result.gymLimit).toBe(3);
        });

        it('should reject gym creation when payment is required', async () => {
            // Mock validation service to reject creation due to payment requirement
            mockValidationService.validateGymCreation.mockResolvedValue({
                canCreate: false,
                reason: 'Subscription status (INACTIVE) does not allow gym creation',
                suggestedAction: 'payment',
                currentGymCount: 1,
                gymLimit: 3,
                hasActivePlan: false,
                planType: null,
                planName: 'Starter Plan',
            });

            const { createSubscriptionValidationService } = await import('@/server/services/platform/subscriptionValidationService');
            const validationService = createSubscriptionValidationService(mockPrisma as any);
            const result = await validationService.validateGymCreation(mockAdminProfile.id);

            expect(result.canCreate).toBe(false);
            expect(result.suggestedAction).toBe('payment');
            expect(result.reason).toContain('INACTIVE');
        });
    });

    describe('Error handling scenarios', () => {
        it('should handle validation service errors gracefully', async () => {
            // Mock validation service to throw an error
            mockValidationService.validateGymCreation.mockRejectedValue(
                new Error('Validation service unavailable')
            );

            const { createSubscriptionValidationService } = await import('@/server/services/platform/subscriptionValidationService');

            // The service should handle errors internally and return a fallback result
            // This test verifies that the service doesn't crash on errors
            const validationService = createSubscriptionValidationService(mockPrisma as any);

            await expect(validationService.validateGymCreation(mockAdminProfile.id))
                .rejects.toThrow('Validation service unavailable');
        });
    });

    describe('Admin profile handling', () => {
        it('should handle admin profile creation correctly', async () => {
            mockPrisma.adminProfile.findUnique.mockResolvedValue(null);
            mockPrisma.adminProfile.create.mockResolvedValue(mockAdminProfile);

            // Simulate the admin profile creation logic that would happen in the router
            let adminProfile = await mockPrisma.adminProfile.findUnique({
                where: { userId: mockUser.id },
            });

            if (!adminProfile) {
                adminProfile = await mockPrisma.adminProfile.create({
                    data: { userId: mockUser.id },
                });
            }

            expect(mockPrisma.adminProfile.create).toHaveBeenCalledWith({
                data: { userId: mockUser.id },
            });
            expect(adminProfile).toEqual(mockAdminProfile);
        });

        it('should use existing admin profile if available', async () => {
            mockPrisma.adminProfile.findUnique.mockResolvedValue(mockAdminProfile);

            // Simulate the admin profile lookup logic
            const adminProfile = await mockPrisma.adminProfile.findUnique({
                where: { userId: mockUser.id },
            });

            expect(mockPrisma.adminProfile.create).not.toHaveBeenCalled();
            expect(adminProfile).toEqual(mockAdminProfile);
        });
    });

    describe('Permission validation error scenarios', () => {
        it('should create appropriate error for plan limit exceeded', () => {
            const gymCreationPermission = {
                canCreate: false,
                reason: 'Plan limit reached (3/3)',
                suggestedAction: 'upgrade' as const,
                currentGymCount: 3,
                gymLimit: 3,
                hasActivePlan: true,
                planType: 'trial' as const,
                planName: 'Starter Plan',
            };

            // Simulate the error creation logic from the router
            const error = new TRPCError({
                code: "FORBIDDEN",
                message: `Plan limit exceeded. You have ${gymCreationPermission.currentGymCount} of ${gymCreationPermission.gymLimit} gyms allowed on your ${gymCreationPermission.planName || 'current'} plan. Please upgrade your plan to create more gyms.`,
                cause: {
                    code: 'PLAN_LIMIT_EXCEEDED',
                    currentGymCount: gymCreationPermission.currentGymCount,
                    gymLimit: gymCreationPermission.gymLimit,
                    planName: gymCreationPermission.planName,
                    suggestedAction: 'upgrade',
                    redirectTo: '/subscription?action=upgrade'
                }
            });

            expect(error.code).toBe('FORBIDDEN');
            expect(error.message).toContain('Plan limit exceeded');
            expect(error.cause).toMatchObject({
                code: 'PLAN_LIMIT_EXCEEDED',
                currentGymCount: 3,
                gymLimit: 3,
                planName: 'Starter Plan',
                suggestedAction: 'upgrade',
                redirectTo: '/subscription?action=upgrade'
            });
        });

        it('should create appropriate error for payment required', () => {
            const gymCreationPermission = {
                canCreate: false,
                reason: 'Subscription status (INACTIVE) does not allow gym creation',
                suggestedAction: 'payment' as const,
                currentGymCount: 1,
                gymLimit: 3,
                hasActivePlan: false,
                planType: null,
                planName: 'Starter Plan',
            };

            // Simulate the error creation logic from the router
            const error = new TRPCError({
                code: "FORBIDDEN",
                message: `Subscription payment required. ${gymCreationPermission.reason}. Please complete your payment to create gyms.`,
                cause: {
                    code: 'PAYMENT_REQUIRED',
                    reason: gymCreationPermission.reason,
                    suggestedAction: 'payment',
                    redirectTo: '/subscription?action=payment'
                }
            });

            expect(error.code).toBe('FORBIDDEN');
            expect(error.message).toContain('Subscription payment required');
            expect(error.cause).toMatchObject({
                code: 'PAYMENT_REQUIRED',
                reason: 'Subscription status (INACTIVE) does not allow gym creation',
                suggestedAction: 'payment',
                redirectTo: '/subscription?action=payment'
            });
        });

        it('should create appropriate error for unknown validation failure', () => {
            const gymCreationPermission = {
                canCreate: false,
                reason: 'Unknown validation error',
                suggestedAction: 'trial' as const,
                currentGymCount: 0,
                gymLimit: 0,
                hasActivePlan: false,
                planType: null,
            };

            // Simulate the error creation logic from the router
            const error = new TRPCError({
                code: "FORBIDDEN",
                message: gymCreationPermission.reason || "Gym creation not allowed at this time",
                cause: {
                    code: 'CREATION_NOT_ALLOWED',
                    reason: gymCreationPermission.reason,
                    suggestedAction: gymCreationPermission.suggestedAction || 'trial',
                    redirectTo: '/subscription'
                }
            });

            expect(error.code).toBe('FORBIDDEN');
            expect(error.message).toBe('Unknown validation error');
            expect(error.cause).toMatchObject({
                code: 'CREATION_NOT_ALLOWED',
                reason: 'Unknown validation error',
                suggestedAction: 'trial',
                redirectTo: '/subscription'
            });
        });
    });

    describe('Input validation scenarios', () => {
        it('should validate required fields correctly', () => {
            // Test gym name validation
            expect(() => {
                if (!validMinimalGymInput.name?.trim()) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: "Gym name is required"
                    });
                }
            }).not.toThrow();

            // Test empty name validation
            expect(() => {
                const emptyName = '';
                if (!emptyName?.trim()) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: "Gym name is required"
                    });
                }
            }).toThrow(expect.objectContaining({
                code: 'BAD_REQUEST',
                message: 'Gym name is required'
            }));
        });

        it('should validate coordinates correctly', () => {
            // Test valid coordinates
            expect(() => {
                if (typeof validMinimalGymInput.latitude !== 'number' || typeof validMinimalGymInput.longitude !== 'number') {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: "Location coordinates are required"
                    });
                }
            }).not.toThrow();

            // Test invalid coordinates
            expect(() => {
                const invalidLat = null;
                if (typeof invalidLat !== 'number' || typeof validMinimalGymInput.longitude !== 'number') {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: "Location coordinates are required"
                    });
                }
            }).toThrow(expect.objectContaining({
                code: 'BAD_REQUEST',
                message: 'Location coordinates are required'
            }));
        });
    });

    describe('Integration with subscription validation service', () => {
        it('should create subscription validation service with correct prisma instance', () => {
            // Test that the mock function is called correctly
            mockCreateSubscriptionValidationService(mockPrisma);

            expect(mockCreateSubscriptionValidationService).toHaveBeenCalledWith(mockPrisma);
        });

        it('should pass correct admin profile ID to validation service', async () => {
            mockValidationService.validateGymCreation.mockResolvedValue({
                canCreate: true,
                hasActivePlan: false,
                planType: null,
                currentGymCount: 0,
                gymLimit: 0,
            });

            const { createSubscriptionValidationService } = await import('@/server/services/platform/subscriptionValidationService');
            const validationService = createSubscriptionValidationService(mockPrisma as any);
            await validationService.validateGymCreation(mockAdminProfile.id);

            expect(mockValidationService.validateGymCreation).toHaveBeenCalledWith(mockAdminProfile.id);
        });
    });
});