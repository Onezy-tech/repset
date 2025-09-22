import { GymStatus } from '@prisma/client';
import { TRPCError } from '@trpc/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSubscriptionValidationService, type GymCreationPermission } from '../../platform/subscriptionValidationService';
import { createGym, createMinimalGym } from '../createGym';

// Mock the subscription validation service
vi.mock('../../platform/subscriptionValidationService', () => ({
    createSubscriptionValidationService: vi.fn(),
    GymCreationPermission: {}
}));

// Mock the email notification service
vi.mock('../../email/emailNotificationService', () => ({
    getEmailNotificationService: vi.fn(() => ({
        sendGymRegistrationNotification: vi.fn()
    }))
}));

describe('Enhanced Gym Creation Service', () => {
    let mockPrisma: any;
    let mockUser: any;
    let mockSubscriptionValidationService: any;
    let mockCtx: any;

    beforeEach(() => {
        // Reset all mocks
        vi.clearAllMocks();

        // Mock user
        mockUser = {
            id: 'user-123'
        };

        // Mock subscription validation service
        mockSubscriptionValidationService = {
            validateGymCreation: vi.fn()
        };

        // Mock the factory function
        (createSubscriptionValidationService as any).mockReturnValue(mockSubscriptionValidationService);

        // Mock Prisma with transaction support
        mockPrisma = {
            $transaction: vi.fn(),
            gym: {
                findUnique: vi.fn(),
                create: vi.fn()
            },
            adminProfile: {
                findUnique: vi.fn(),
                create: vi.fn(),
                upsert: vi.fn()
            },
            userRole: {
                create: vi.fn()
            },
            user: {
                update: vi.fn()
            },
            gymImage: {
                create: vi.fn()
            }
        };

        mockCtx = {
            prisma: mockPrisma,
            user: mockUser
        };
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('createMinimalGym', () => {
        const validInput = {
            name: 'Test Gym',
            address: '123 Test Street',
            phone: '+1234567890',
            email: 'test@gym.com',
            latitude: 40.7128,
            longitude: -74.0060,
            timezone: 'America/New_York'
        };

        it('should create gym with PENDING_APPROVAL status when user has no plan', async () => {
            // Arrange
            const mockAdminProfile = { id: 'admin-123', userId: 'user-123' };
            const mockGym = {
                id: 'gym-123',
                name: 'Test Gym',
                slug: 'test-gym',
                status: GymStatus.PENDING_APPROVAL,
                createdAt: new Date(),
                creatorId: 'admin-123'
            };

            const gymCreationPermission: GymCreationPermission = {
                canCreate: true,
                reason: 'No platform subscription - gym will be pending approval',
                suggestedAction: 'trial',
                currentGymCount: 0,
                gymLimit: 0,
                hasActivePlan: false,
                planType: null
            };

            mockSubscriptionValidationService.validateGymCreation.mockResolvedValue(gymCreationPermission);

            mockPrisma.$transaction.mockImplementation(async (callback: any) => {
                const mockTx = {
                    adminProfile: {
                        findUnique: vi.fn().mockResolvedValue(mockAdminProfile),
                        create: vi.fn().mockResolvedValue(mockAdminProfile),
                        upsert: vi.fn().mockResolvedValue(mockAdminProfile)
                    },
                    gym: {
                        create: vi.fn().mockResolvedValue(mockGym)
                    },
                    userRole: {
                        create: vi.fn().mockResolvedValue({})
                    },
                    user: {
                        update: vi.fn().mockResolvedValue({})
                    }
                };
                return await callback(mockTx);
            });

            mockPrisma.gym.findUnique.mockResolvedValue(null); // No existing gym with slug
            mockPrisma.gym.findUnique.mockResolvedValueOnce(mockGym); // Final verification

            // Act
            const result = await createMinimalGym(mockCtx, validInput);

            // Assert
            expect(result).toEqual({
                gym: mockGym,
                requiresPayment: true,
                redirectTo: '/gym/pending',
                message: 'Gym registered successfully! Please select a plan to activate your gym.',
                subscriptionContext: gymCreationPermission
            });

            expect(mockSubscriptionValidationService.validateGymCreation).toHaveBeenCalledWith('admin-123');
        });

        it('should create gym with ON_TRIAL status when user has trial plan', async () => {
            // Arrange
            const mockAdminProfile = { id: 'admin-123', userId: 'user-123' };
            const mockGym = {
                id: 'gym-123',
                name: 'Test Gym',
                slug: 'test-gym',
                status: GymStatus.ON_TRIAL,
                createdAt: new Date(),
                creatorId: 'admin-123'
            };

            const gymCreationPermission: GymCreationPermission = {
                canCreate: true,
                reason: 'Valid trial subscription with available gym slots',
                currentGymCount: 0,
                gymLimit: 5,
                hasActivePlan: true,
                planType: 'trial',
                planName: 'Starter Plan'
            };

            mockSubscriptionValidationService.validateGymCreation.mockResolvedValue(gymCreationPermission);

            mockPrisma.$transaction.mockImplementation(async (callback: any) => {
                const mockTx = {
                    adminProfile: {
                        findUnique: vi.fn().mockResolvedValue(mockAdminProfile),
                        create: vi.fn().mockResolvedValue(mockAdminProfile),
                        upsert: vi.fn().mockResolvedValue(mockAdminProfile)
                    },
                    gym: {
                        create: vi.fn().mockResolvedValue(mockGym)
                    },
                    userRole: {
                        create: vi.fn().mockResolvedValue({})
                    },
                    user: {
                        update: vi.fn().mockResolvedValue({})
                    }
                };
                return await callback(mockTx);
            });

            mockPrisma.gym.findUnique.mockResolvedValue(null); // No existing gym with slug
            mockPrisma.gym.findUnique.mockResolvedValueOnce(mockGym); // Final verification

            // Act
            const result = await createMinimalGym(mockCtx, validInput);

            // Assert
            expect(result).toEqual({
                gym: mockGym,
                requiresPayment: false,
                redirectTo: `/gym/${mockGym.slug}`,
                message: 'Gym created successfully on trial! You have access until your trial expires.',
                subscriptionContext: gymCreationPermission
            });
        });

        it('should create gym with ACTIVE status when user has active plan', async () => {
            // Arrange
            const mockAdminProfile = { id: 'admin-123', userId: 'user-123' };
            const mockGym = {
                id: 'gym-123',
                name: 'Test Gym',
                slug: 'test-gym',
                status: GymStatus.ACTIVE,
                createdAt: new Date(),
                creatorId: 'admin-123'
            };

            const gymCreationPermission: GymCreationPermission = {
                canCreate: true,
                reason: 'Valid active subscription with available gym slots',
                currentGymCount: 1,
                gymLimit: 10,
                hasActivePlan: true,
                planType: 'active',
                planName: 'Pro Plan'
            };

            mockSubscriptionValidationService.validateGymCreation.mockResolvedValue(gymCreationPermission);

            mockPrisma.$transaction.mockImplementation(async (callback: any) => {
                const mockTx = {
                    adminProfile: {
                        findUnique: vi.fn().mockResolvedValue(mockAdminProfile),
                        create: vi.fn().mockResolvedValue(mockAdminProfile),
                        upsert: vi.fn().mockResolvedValue(mockAdminProfile)
                    },
                    gym: {
                        create: vi.fn().mockResolvedValue(mockGym)
                    },
                    userRole: {
                        create: vi.fn().mockResolvedValue({})
                    },
                    user: {
                        update: vi.fn().mockResolvedValue({})
                    }
                };
                return await callback(mockTx);
            });

            mockPrisma.gym.findUnique.mockResolvedValue(null); // No existing gym with slug
            mockPrisma.gym.findUnique.mockResolvedValueOnce(mockGym); // Final verification

            // Act
            const result = await createMinimalGym(mockCtx, validInput);

            // Assert
            expect(result).toEqual({
                gym: mockGym,
                requiresPayment: false,
                redirectTo: `/gym/${mockGym.slug}`,
                message: 'Gym created successfully and is now active!',
                subscriptionContext: gymCreationPermission
            });
        });

        it('should throw FORBIDDEN error when plan limit is exceeded', async () => {
            // Arrange
            const mockAdminProfile = { id: 'admin-123', userId: 'user-123' };

            const gymCreationPermission: GymCreationPermission = {
                canCreate: false,
                reason: 'Plan limit reached (5/5)',
                suggestedAction: 'upgrade',
                currentGymCount: 5,
                gymLimit: 5,
                hasActivePlan: true,
                planType: 'trial',
                planName: 'Starter Plan'
            };

            mockSubscriptionValidationService.validateGymCreation.mockResolvedValue(gymCreationPermission);

            mockPrisma.$transaction.mockImplementation(async (callback: any) => {
                const mockTx = {
                    adminProfile: {
                        findUnique: vi.fn().mockResolvedValue(mockAdminProfile),
                        create: vi.fn().mockResolvedValue(mockAdminProfile)
                    }
                };
                return await callback(mockTx);
            });

            mockPrisma.gym.findUnique.mockResolvedValue(null); // No existing gym with slug

            // Act & Assert
            await expect(createMinimalGym(mockCtx, validInput)).rejects.toThrow(
                new TRPCError({
                    code: "FORBIDDEN",
                    message: "Plan limit exceeded. Plan limit reached (5/5). Please upgrade your plan to create more gyms."
                })
            );
        });

        it('should throw FORBIDDEN error when subscription payment is required', async () => {
            // Arrange
            const mockAdminProfile = { id: 'admin-123', userId: 'user-123' };

            const gymCreationPermission: GymCreationPermission = {
                canCreate: false,
                reason: 'Subscription status (EXPIRED) does not allow gym creation',
                suggestedAction: 'payment',
                currentGymCount: 2,
                gymLimit: 5,
                hasActivePlan: false,
                planType: null,
                planName: 'Starter Plan'
            };

            mockSubscriptionValidationService.validateGymCreation.mockResolvedValue(gymCreationPermission);

            mockPrisma.$transaction.mockImplementation(async (callback: any) => {
                const mockTx = {
                    adminProfile: {
                        findUnique: vi.fn().mockResolvedValue(mockAdminProfile),
                        create: vi.fn().mockResolvedValue(mockAdminProfile)
                    }
                };
                return await callback(mockTx);
            });

            mockPrisma.gym.findUnique.mockResolvedValue(null); // No existing gym with slug

            // Act & Assert
            await expect(createMinimalGym(mockCtx, validInput)).rejects.toThrow(
                new TRPCError({
                    code: "FORBIDDEN",
                    message: "Subscription payment required. Subscription status (EXPIRED) does not allow gym creation. Please complete your payment to create gyms."
                })
            );
        });

        it('should throw BAD_REQUEST error for missing required fields', async () => {
            // Test missing name
            await expect(createMinimalGym(mockCtx, { ...validInput, name: '' })).rejects.toThrow(
                new TRPCError({ code: "BAD_REQUEST", message: "Gym name is required" })
            );

            // Test missing address
            await expect(createMinimalGym(mockCtx, { ...validInput, address: '' })).rejects.toThrow(
                new TRPCError({ code: "BAD_REQUEST", message: "Address is required" })
            );

            // Test missing phone
            await expect(createMinimalGym(mockCtx, { ...validInput, phone: '' })).rejects.toThrow(
                new TRPCError({ code: "BAD_REQUEST", message: "Phone number is required" })
            );

            // Test missing email
            await expect(createMinimalGym(mockCtx, { ...validInput, email: '' })).rejects.toThrow(
                new TRPCError({ code: "BAD_REQUEST", message: "Email is required" })
            );
        });

        it('should throw UNAUTHORIZED error when user is not authenticated', async () => {
            // Arrange
            const unauthenticatedCtx = {
                prisma: mockPrisma,
                user: null
            } as any; // Cast to any to allow null user for testing unauthorized scenario

            // Act & Assert
            await expect(createMinimalGym(unauthenticatedCtx, validInput)).rejects.toThrow(
                new TRPCError({ code: "UNAUTHORIZED", message: "User not authenticated" })
            );
        });

        it('should generate unique slug when name conflicts exist', async () => {
            // Arrange
            const mockAdminProfile = { id: 'admin-123', userId: 'user-123' };
            const mockGym = {
                id: 'gym-123',
                name: 'Test Gym',
                slug: 'test-gym-1', // Should get incremented slug
                status: GymStatus.PENDING_APPROVAL,
                createdAt: new Date(),
                creatorId: 'admin-123'
            };

            const gymCreationPermission: GymCreationPermission = {
                canCreate: true,
                reason: 'No platform subscription - gym will be pending approval',
                suggestedAction: 'trial',
                currentGymCount: 0,
                gymLimit: 0,
                hasActivePlan: false,
                planType: null
            };

            mockSubscriptionValidationService.validateGymCreation.mockResolvedValue(gymCreationPermission);

            // Mock slug conflict - first call returns existing gym, second returns null
            mockPrisma.gym.findUnique
                .mockResolvedValueOnce({ id: 'existing-gym', slug: 'test-gym' }) // Conflict
                .mockResolvedValueOnce(null) // No conflict with test-gym-1
                .mockResolvedValueOnce(mockGym); // Final verification

            mockPrisma.$transaction.mockImplementation(async (callback: any) => {
                const mockTx = {
                    adminProfile: {
                        findUnique: vi.fn().mockResolvedValue(mockAdminProfile),
                        create: vi.fn().mockResolvedValue(mockAdminProfile),
                        upsert: vi.fn().mockResolvedValue(mockAdminProfile)
                    },
                    gym: {
                        create: vi.fn().mockResolvedValue(mockGym)
                    },
                    userRole: {
                        create: vi.fn().mockResolvedValue({})
                    },
                    user: {
                        update: vi.fn().mockResolvedValue({})
                    }
                };
                return await callback(mockTx);
            });

            // Act
            const result = await createMinimalGym(mockCtx, validInput);

            // Assert
            expect(result.gym.slug).toBe('test-gym-1');
            expect(mockPrisma.gym.findUnique).toHaveBeenCalledWith({ where: { slug: 'test-gym' } });
            expect(mockPrisma.gym.findUnique).toHaveBeenCalledWith({ where: { slug: 'test-gym-1' } });
        });
    });

    describe('createGym', () => {
        const validFullInput = {
            name: 'Full Test Gym',
            address: '456 Full Test Street',
            phone: '+1987654321',
            email: 'full@gym.com',
            latitude: 40.7589,
            longitude: -73.9851,
            timezone: 'America/New_York',
            description: 'A full-featured test gym',
            website: 'https://fullgym.com',
            workingHours: [
                { day: 'MONDAY', openTime: '06:00', closeTime: '22:00', isOpen: true }
            ],
            amenities: ['WiFi', 'Parking', 'Showers'],
            logoUrl: 'https://example.com/logo.png',
            coverImageUrl: 'https://example.com/cover.jpg',
            galleryImages: [
                { url: 'https://example.com/gallery1.jpg', caption: 'Main area', order: 1 }
            ]
        };

        it('should create full gym with all features when user has active plan', async () => {
            // Arrange
            const mockAdminProfile = { id: 'admin-123', userId: 'user-123' };
            const mockGym = {
                id: 'gym-456',
                name: 'Full Test Gym',
                slug: 'full-test-gym',
                status: GymStatus.ACTIVE,
                createdAt: new Date(),
                creatorId: 'admin-123'
            };

            const gymCreationPermission: GymCreationPermission = {
                canCreate: true,
                reason: 'Valid active subscription with available gym slots',
                currentGymCount: 0,
                gymLimit: 10,
                hasActivePlan: true,
                planType: 'active',
                planName: 'Pro Plan'
            };

            mockSubscriptionValidationService.validateGymCreation.mockResolvedValue(gymCreationPermission);

            mockPrisma.$transaction.mockImplementation(async (callback: any) => {
                const mockTx = {
                    adminProfile: {
                        findUnique: vi.fn().mockResolvedValue(mockAdminProfile),
                        create: vi.fn().mockResolvedValue(mockAdminProfile),
                        upsert: vi.fn().mockResolvedValue(mockAdminProfile)
                    },
                    gym: {
                        create: vi.fn().mockResolvedValue(mockGym)
                    },
                    gymImage: {
                        create: vi.fn().mockResolvedValue({})
                    },
                    userRole: {
                        create: vi.fn().mockResolvedValue({})
                    },
                    user: {
                        update: vi.fn().mockResolvedValue({})
                    }
                };
                return await callback(mockTx);
            });

            mockPrisma.gym.findUnique.mockResolvedValue(null); // No existing gym with slug
            mockPrisma.gym.findUnique.mockResolvedValueOnce(mockGym); // Final verification

            // Act
            const result = await createGym(mockCtx, validFullInput);

            // Assert
            expect(result).toEqual({
                gym: mockGym,
                requiresPayment: false,
                redirectTo: `/gym/${mockGym.slug}`,
                message: 'Gym created successfully and is now active!',
                subscriptionContext: gymCreationPermission
            });

            expect(mockSubscriptionValidationService.validateGymCreation).toHaveBeenCalledWith('admin-123');
        });

        it('should handle gym creation with gallery images', async () => {
            // Arrange
            const mockAdminProfile = { id: 'admin-123', userId: 'user-123' };
            const mockGym = {
                id: 'gym-456',
                name: 'Full Test Gym',
                slug: 'full-test-gym',
                status: GymStatus.ACTIVE,
                createdAt: new Date(),
                creatorId: 'admin-123'
            };

            const gymCreationPermission: GymCreationPermission = {
                canCreate: true,
                reason: 'Valid active subscription with available gym slots',
                currentGymCount: 0,
                gymLimit: 10,
                hasActivePlan: true,
                planType: 'active',
                planName: 'Pro Plan'
            };

            mockSubscriptionValidationService.validateGymCreation.mockResolvedValue(gymCreationPermission);

            const createdImages: any[] = [];
            mockPrisma.$transaction.mockImplementation(async (callback: any) => {
                const mockTx = {
                    adminProfile: {
                        findUnique: vi.fn().mockResolvedValue(mockAdminProfile),
                        create: vi.fn().mockResolvedValue(mockAdminProfile),
                        upsert: vi.fn().mockResolvedValue(mockAdminProfile)
                    },
                    gym: {
                        create: vi.fn().mockResolvedValue(mockGym)
                    },
                    gymImage: {
                        create: vi.fn().mockImplementation((data: any) => {
                            createdImages.push(data.data);
                            return Promise.resolve({});
                        })
                    },
                    userRole: {
                        create: vi.fn().mockResolvedValue({})
                    },
                    user: {
                        update: vi.fn().mockResolvedValue({})
                    }
                };
                return await callback(mockTx);
            });

            mockPrisma.gym.findUnique.mockResolvedValue(null); // No existing gym with slug
            mockPrisma.gym.findUnique.mockResolvedValueOnce(mockGym); // Final verification

            // Act
            await createGym(mockCtx, validFullInput);

            // Assert
            expect(createdImages).toHaveLength(1);
            expect(createdImages[0]).toEqual({
                gymId: 'gym-456',
                url: 'https://example.com/gallery1.jpg',
                caption: 'Main area',
                order: 1,
                imageType: 'GALLERY'
            });
        });
    });
});