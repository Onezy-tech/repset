/**
 * Property-Based Test: Credential Storage
 * Feature: official-whatsapp-business-api, Property 5: Test Message and Credential Storage
 * Validates: Requirements 2.4, 2.7
 * 
 * Property: For any valid credentials, when the test message succeeds, the credentials should be 
 * saved in encrypted form and the connection status should be marked as connected.
 */

import * as fc from 'fast-check';
import * as assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { prisma } from '../../../../db';
import { decryptCredential } from '../credentialEncryption';
import { MetaWhatsAppService } from '../metaWhatsAppService';

// Arbitraries for generating test data
const wabaIdArbitrary = fc.tuple(
    fc.constant('1'),
    fc.integer({ min: 10000000000000, max: 99999999999999 })
).map(([prefix, num]) => prefix + num.toString());

const phoneIdArbitrary = fc.tuple(
    fc.constant('1'),
    fc.integer({ min: 10000000000000, max: 99999999999999 })
).map(([prefix, num]) => prefix + num.toString());

const systemTokenArbitrary = fc.string({
    minLength: 100,
    maxLength: 200,
}).map(s => s.replace(/[^A-Za-z0-9]/g, 'A')); // Replace non-alphanumeric with 'A'

describe('Property 5: Test Message and Credential Storage', () => {
    it('should store credentials in encrypted form when saved', async () => {
        await fc.assert(
            fc.asyncProperty(
                wabaIdArbitrary,
                phoneIdArbitrary,
                systemTokenArbitrary,
                async (wabaId, phoneId, systemToken) => {
                    // Create a test user and admin profile for this test run
                    const testUser = await prisma.user.create({
                        data: {
                            email: `test-cred-storage-${Date.now()}-${Math.random()}@test.com`,
                            clerkId: `test_clerk_${Date.now()}_${Math.random()}`,
                            name: 'Test User Credential Storage',
                        }
                    });

                    const testAdminProfile = await prisma.adminProfile.create({
                        data: {
                            userId: testUser.id,
                        }
                    });

                    try {
                        const metaService = new MetaWhatsAppService();

                        // Save credentials
                        await metaService.saveOfficialCredentials(testAdminProfile.id, {
                            wabaId,
                            phoneId,
                            systemToken,
                        });

                        // Retrieve stored credentials from database
                        const adminProfile = await prisma.adminProfile.findUnique({
                            where: { id: testAdminProfile.id },
                            select: {
                                officialWhatsappWABAId: true,
                                officialWhatsappPhoneId: true,
                                officialWhatsappSystemToken: true,
                                officialWhatsappConnectedAt: true,
                            }
                        });

                        // Verify credentials are stored
                        assert.ok(adminProfile, 'Admin profile should exist');
                        assert.ok(adminProfile.officialWhatsappWABAId, 'WABA ID should be stored');
                        assert.ok(adminProfile.officialWhatsappPhoneId, 'Phone ID should be stored');
                        assert.ok(adminProfile.officialWhatsappSystemToken, 'System Token should be stored');

                        // Verify credentials are encrypted (not plain text)
                        assert.notEqual(
                            adminProfile.officialWhatsappWABAId,
                            wabaId,
                            'WABA ID should be encrypted, not plain text'
                        );
                        assert.notEqual(
                            adminProfile.officialWhatsappPhoneId,
                            phoneId,
                            'Phone ID should be encrypted, not plain text'
                        );
                        assert.notEqual(
                            adminProfile.officialWhatsappSystemToken,
                            systemToken,
                            'System Token should be encrypted, not plain text'
                        );

                        // Verify credentials can be decrypted back to original values
                        const decryptedWabaId = decryptCredential(
                            JSON.parse(adminProfile.officialWhatsappWABAId)
                        );
                        const decryptedPhoneId = decryptCredential(
                            JSON.parse(adminProfile.officialWhatsappPhoneId)
                        );
                        const decryptedSystemToken = decryptCredential(
                            JSON.parse(adminProfile.officialWhatsappSystemToken)
                        );

                        assert.equal(
                            decryptedWabaId,
                            wabaId,
                            'Decrypted WABA ID should match original'
                        );
                        assert.equal(
                            decryptedPhoneId,
                            phoneId,
                            'Decrypted Phone ID should match original'
                        );
                        assert.equal(
                            decryptedSystemToken,
                            systemToken,
                            'Decrypted System Token should match original'
                        );

                        // Verify connection status is set
                        assert.ok(
                            adminProfile.officialWhatsappConnectedAt,
                            'Connection timestamp should be set after saving credentials'
                        );
                    } finally {
                        // Cleanup test data
                        await prisma.adminProfile.delete({
                            where: { id: testAdminProfile.id }
                        }).catch(() => { });
                        await prisma.user.delete({
                            where: { id: testUser.id }
                        }).catch(() => { });
                    }
                }
            ),
            { numRuns: 10 } // Reduced runs for database operations
        );
    });

    it('should maintain encrypted storage across multiple credential updates', async () => {
        // Create a test user and admin profile for this test
        const testUser = await prisma.user.create({
            data: {
                email: `test-cred-multi-${Date.now()}@test.com`,
                clerkId: `test_clerk_multi_${Date.now()}_${Math.random()}`,
                name: 'Test User Multi Credential Storage',
            }
        });

        const testAdminProfile = await prisma.adminProfile.create({
            data: {
                userId: testUser.id,
            }
        });

        try {
            await fc.assert(
                fc.asyncProperty(
                    fc.array(
                        fc.record({
                            wabaId: wabaIdArbitrary,
                            phoneId: phoneIdArbitrary,
                            systemToken: systemTokenArbitrary,
                        }),
                        { minLength: 2, maxLength: 5 }
                    ),
                    async (credentialSets) => {
                        const metaService = new MetaWhatsAppService();

                        // Save each set of credentials sequentially
                        for (const credentials of credentialSets) {
                            await metaService.saveOfficialCredentials(
                                testAdminProfile.id,
                                credentials
                            );

                            // Verify the latest credentials are stored correctly
                            const adminProfile = await prisma.adminProfile.findUnique({
                                where: { id: testAdminProfile.id },
                                select: {
                                    officialWhatsappWABAId: true,
                                    officialWhatsappPhoneId: true,
                                    officialWhatsappSystemToken: true,
                                }
                            });

                            assert.ok(adminProfile, 'Admin profile should exist');

                            // Decrypt and verify
                            const decryptedWabaId = decryptCredential(
                                JSON.parse(adminProfile.officialWhatsappWABAId!)
                            );
                            const decryptedPhoneId = decryptCredential(
                                JSON.parse(adminProfile.officialWhatsappPhoneId!)
                            );
                            const decryptedSystemToken = decryptCredential(
                                JSON.parse(adminProfile.officialWhatsappSystemToken!)
                            );

                            assert.equal(
                                decryptedWabaId,
                                credentials.wabaId,
                                'Latest WABA ID should be stored'
                            );
                            assert.equal(
                                decryptedPhoneId,
                                credentials.phoneId,
                                'Latest Phone ID should be stored'
                            );
                            assert.equal(
                                decryptedSystemToken,
                                credentials.systemToken,
                                'Latest System Token should be stored'
                            );
                        }
                    }
                ),
                { numRuns: 5 } // Reduced runs for multiple database operations
            );
        } finally {
            // Cleanup test data
            await prisma.adminProfile.delete({
                where: { id: testAdminProfile.id }
            }).catch(() => { });
            await prisma.user.delete({
                where: { id: testUser.id }
            }).catch(() => { });
        }
    });
});
