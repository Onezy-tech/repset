/**
 * Property Test: Method Selection Persistence
 * 
 * Feature: official-whatsapp-business-api
 * Property 1: Method Selection Persistence
 * Validates: Requirements 1.2
 * 
 * Property: For any WhatsApp method selection (UNOFFICIAL or OFFICIAL), when saved,
 * all subsequent message operations for that gym should use the provider corresponding
 * to the saved method.
 */

import fc from 'fast-check';
import assert from 'node:assert';
import { after, describe, it } from 'node:test';
import { prisma } from '../../../../db';
import { MetaWhatsAppService } from '../metaWhatsAppService';
import { WhatsAppService } from '../whatsappService';
import { WhatsAppServiceFactory } from '../whatsappServiceFactory';

describe('Property 1: Method Selection Persistence', () => {
    let testAdminIds: string[] = [];

    // Cleanup test data after all tests
    after(async () => {
        if (testAdminIds.length > 0) {
            await prisma.adminProfile.deleteMany({
                where: {
                    id: { in: testAdminIds }
                }
            });
        }
    });

    it('should persist method selection and return correct provider for subsequent operations', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom('UNOFFICIAL', 'OFFICIAL'),
                fc.integer({ min: 1, max: 1000000 }), // For unique identifier
                async (method, uniqueId) => {
                    const factory = WhatsAppServiceFactory.getInstance();

                    // Create a test user and admin profile with the selected method
                    const timestamp = Date.now();
                    const email = `test-method-${uniqueId}-${timestamp}@test.example.com`;
                    const clerkId = `clerk_test_${timestamp}_${uniqueId}`;

                    const user = await prisma.user.create({
                        data: {
                            clerkId: clerkId,
                            email: email,
                            platformRoles: 'ADMIN'
                        }
                    });

                    const adminProfile = await prisma.adminProfile.create({
                        data: {
                            userId: user.id,
                            whatsappMethod: method
                        }
                    });

                    testAdminIds.push(adminProfile.id);

                    try {
                        // Clear cache to ensure fresh lookup
                        factory.clearProviderCache(adminProfile.id);

                        // Get provider - should match the saved method
                        const provider1 = await factory.getProvider(adminProfile.id);

                        // Verify correct provider type based on method
                        if (method === 'OFFICIAL') {
                            assert.ok(
                                provider1 instanceof MetaWhatsAppService,
                                `Expected MetaWhatsAppService for OFFICIAL method, got ${provider1.constructor.name}`
                            );
                        } else {
                            assert.ok(
                                provider1 instanceof WhatsAppService,
                                `Expected WhatsAppService for UNOFFICIAL method, got ${provider1.constructor.name}`
                            );
                        }

                        // Get provider again - should return the same cached instance
                        const provider2 = await factory.getProvider(adminProfile.id);

                        assert.strictEqual(
                            provider1,
                            provider2,
                            'Subsequent calls should return the same cached provider instance'
                        );

                        // Verify the provider type is still correct
                        if (method === 'OFFICIAL') {
                            assert.ok(
                                provider2 instanceof MetaWhatsAppService,
                                'Cached provider should maintain correct type for OFFICIAL method'
                            );
                        } else {
                            assert.ok(
                                provider2 instanceof WhatsAppService,
                                'Cached provider should maintain correct type for UNOFFICIAL method'
                            );
                        }

                        // Clear cache and get provider again - should create new instance but same type
                        factory.clearProviderCache(adminProfile.id);
                        const provider3 = await factory.getProvider(adminProfile.id);

                        // Should be a different instance (not cached)
                        assert.notStrictEqual(
                            provider1,
                            provider3,
                            'After cache clear, should create new provider instance'
                        );

                        // But should still be the correct type
                        if (method === 'OFFICIAL') {
                            assert.ok(
                                provider3 instanceof MetaWhatsAppService,
                                'New provider instance should maintain correct type for OFFICIAL method'
                            );
                        } else {
                            assert.ok(
                                provider3 instanceof WhatsAppService,
                                'New provider instance should maintain correct type for UNOFFICIAL method'
                            );
                        }
                    } finally {
                        // Cleanup: delete the test admin and user
                        await prisma.adminProfile.delete({
                            where: { id: adminProfile.id }
                        });
                        await prisma.user.delete({
                            where: { id: user.id }
                        });

                        // Remove from tracking array
                        testAdminIds = testAdminIds.filter(id => id !== adminProfile.id);
                    }
                }
            ),
            { numRuns: 100 } // Run 100 iterations as specified in design
        );
    });

    it('should handle method changes correctly', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 1, max: 1000000 }), // For unique identifier
                async (uniqueId) => {
                    const factory = WhatsAppServiceFactory.getInstance();

                    // Create a test user and admin profile starting with UNOFFICIAL
                    const timestamp = Date.now();
                    const email = `test-switch-${uniqueId}-${timestamp}@test.example.com`;
                    const clerkId = `clerk_test_switch_${timestamp}_${uniqueId}`;

                    const user = await prisma.user.create({
                        data: {
                            clerkId: clerkId,
                            email: email,
                            platformRoles: 'ADMIN'
                        }
                    });

                    const adminProfile = await prisma.adminProfile.create({
                        data: {
                            userId: user.id,
                            whatsappMethod: 'UNOFFICIAL'
                        }
                    });

                    testAdminIds.push(adminProfile.id);

                    try {
                        // Get provider for UNOFFICIAL method
                        factory.clearProviderCache(adminProfile.id);
                        const unofficialProvider = await factory.getProvider(adminProfile.id);

                        assert.ok(
                            unofficialProvider instanceof WhatsAppService,
                            'Should return WhatsAppService for UNOFFICIAL method'
                        );

                        // Switch to OFFICIAL method
                        await prisma.adminProfile.update({
                            where: { id: adminProfile.id },
                            data: { whatsappMethod: 'OFFICIAL' }
                        });

                        // Clear cache after method change
                        factory.clearProviderCache(adminProfile.id);

                        // Get provider again - should now return MetaWhatsAppService
                        const officialProvider = await factory.getProvider(adminProfile.id);

                        assert.ok(
                            officialProvider instanceof MetaWhatsAppService,
                            'Should return MetaWhatsAppService after switching to OFFICIAL method'
                        );

                        // Verify they are different instances
                        assert.notStrictEqual(
                            unofficialProvider,
                            officialProvider,
                            'Different methods should return different provider instances'
                        );
                    } finally {
                        // Cleanup
                        await prisma.adminProfile.delete({
                            where: { id: adminProfile.id }
                        });
                        await prisma.user.delete({
                            where: { id: user.id }
                        });

                        testAdminIds = testAdminIds.filter(id => id !== adminProfile.id);
                    }
                }
            ),
            { numRuns: 50 } // Fewer runs for this more complex test
        );
    });
});
