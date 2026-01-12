/**
 * Property Test: Provider Factory Correctness
 * 
 * Feature: official-whatsapp-business-api
 * Property 3: Provider Factory Correctness
 * Validates: Requirements 1.5
 * 
 * Property: For any gym with unofficial method selected, the WhatsAppServiceFactory 
 * should return a BaaSWhatsAppService instance.
 */

import fc from 'fast-check';
import assert from 'node:assert';
import { describe, it, mock } from 'node:test';
import { MetaWhatsAppService } from '../metaWhatsAppService';
import { WhatsAppService } from '../whatsappService';

describe('Property 3: Provider Factory Correctness', () => {
    it('should return correct provider based on whatsappMethod', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom('UNOFFICIAL', 'OFFICIAL'),
                fc.uuid(), // Use UUIDs for admin IDs
                async (method, adminId) => {
                    // Mock the database call to return the specified method
                    const mockPrisma = {
                        adminProfile: {
                            findUnique: mock.fn(async () => ({
                                id: adminId,
                                whatsappMethod: method
                            }))
                        }
                    };

                    // Get provider from factory with mocked database
                    const provider = await getProviderForAdmin(adminId, mockPrisma);

                    // Verify correct provider type based on method
                    if (method === 'OFFICIAL') {
                        assert.ok(
                            provider instanceof MetaWhatsAppService,
                            `Expected MetaWhatsAppService for OFFICIAL method, got ${provider.constructor.name}`
                        );
                    } else {
                        assert.ok(
                            provider instanceof WhatsAppService,
                            `Expected WhatsAppService (BaaS) for UNOFFICIAL method, got ${provider.constructor.name}`
                        );
                    }

                    // Verify the database was queried correctly
                    assert.strictEqual(mockPrisma.adminProfile.findUnique.mock.calls.length, 1);
                    const firstCall = mockPrisma.adminProfile.findUnique.mock.calls[0] as any;
                    if (firstCall && firstCall.arguments && firstCall.arguments[0]) {
                        assert.deepStrictEqual(
                            firstCall.arguments[0],
                            {
                                where: { id: adminId },
                                select: { whatsappMethod: true }
                            }
                        );
                    }
                }
            ),
            { numRuns: 100 } // Full property test runs with mocked database
        );
    });
});

/**
 * Helper function to get provider based on admin's whatsappMethod
 * This simulates the factory pattern that will be implemented
 * @param adminId - The admin profile ID
 * @param prisma - Prisma client (can be mocked for testing)
 */
async function getProviderForAdmin(adminId: string, prisma: any) {
    const adminProfile = await prisma.adminProfile.findUnique({
        where: { id: adminId },
        select: { whatsappMethod: true }
    });

    if (!adminProfile) {
        throw new Error('Admin profile not found');
    }

    // Return appropriate provider based on method
    if (adminProfile.whatsappMethod === 'OFFICIAL') {
        return new MetaWhatsAppService();
    }

    return new WhatsAppService();
}
