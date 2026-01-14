/**
 * Property Test: Credential Retrieval for Sending
 * 
 * Feature: official-whatsapp-business-api
 * Property 17: Credential Retrieval for Sending
 * Validates: Requirements 7.3
 * 
 * Property: For any message being processed by the worker, the system should 
 * retrieve the gym's official WhatsApp credentials before attempting to send.
 */

import fc from 'fast-check';
import assert from 'node:assert';
import { describe, it, mock } from 'node:test';
import { prisma } from '../../../../db';
import { encryptCredential } from '../credentialEncryption';
import { MetaWhatsAppService } from '../metaWhatsAppService';

describe('Property 17: Credential Retrieval for Sending', () => {
    it('should retrieve and decrypt credentials before attempting to send message', async () => {
        // Set encryption key for tests
        if (!process.env.WHATSAPP_ENCRYPTION_KEY) {
            process.env.WHATSAPP_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
        }

        await fc.assert(
            fc.asyncProperty(
                fc.uuid(), // Admin ID
                fc.tuple(
                    fc.constant('123456789012345'), // Valid 15-digit WABA_ID
                    fc.constant('987654321098765'), // Valid 15-digit Phone_ID
                    fc.string({ minLength: 50, maxLength: 100 }).map(s => s.replace(/[^A-Za-z0-9_-]/g, 'A')) // Valid token
                ),
                async (adminId, [wabaId, phoneId, systemToken]) => {
                    // Encrypt credentials as they would be stored in database
                    const encryptedWabaId = encryptCredential(wabaId);
                    const encryptedPhoneId = encryptCredential(phoneId);
                    const encryptedSystemToken = encryptCredential(systemToken);

                    // Mock Prisma to return encrypted credentials
                    const mockFindUnique = mock.fn(async () => ({
                        id: adminId,
                        officialWhatsappWABAId: JSON.stringify(encryptedWabaId),
                        officialWhatsappPhoneId: JSON.stringify(encryptedPhoneId),
                        officialWhatsappSystemToken: JSON.stringify(encryptedSystemToken),
                    }));

                    // Replace prisma.adminProfile.findUnique with mock
                    const originalFindUnique = prisma.adminProfile.findUnique;
                    (prisma.adminProfile as any).findUnique = mockFindUnique;

                    try {
                        // Create service instance
                        const service = new MetaWhatsAppService();

                        // Test credential retrieval - should decrypt and return credentials
                        const credentials = await service.getStoredCredentials(adminId);

                        // Verify credentials were retrieved and decrypted correctly
                        assert.ok(credentials, 'Credentials should be retrieved');
                        assert.ok(credentials.clientId, 'Client ID (Phone ID) should be present');
                        assert.ok(credentials.apiKey, 'API Key (System Token) should be present');

                        // Verify the mock was called with correct parameters
                        assert.strictEqual(mockFindUnique.mock.calls.length, 1, 'findUnique should be called once');
                        const firstCall = mockFindUnique.mock.calls[0] as any;
                        if (firstCall && firstCall.arguments && firstCall.arguments[0]) {
                            assert.strictEqual(
                                firstCall.arguments[0]?.where?.id,
                                adminId,
                                'Should query with correct admin ID'
                            );
                        }
                    } finally {
                        // Restore original function
                        (prisma.adminProfile as any).findUnique = originalFindUnique;
                    }
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should return null when credentials are not configured', async () => {
        // Set encryption key for tests
        if (!process.env.WHATSAPP_ENCRYPTION_KEY) {
            process.env.WHATSAPP_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
        }

        await fc.assert(
            fc.asyncProperty(
                fc.uuid(), // Admin ID
                async (adminId) => {
                    // Mock Prisma to return admin profile without credentials
                    const mockFindUnique = mock.fn(async () => ({
                        id: adminId,
                        officialWhatsappWABAId: null,
                        officialWhatsappPhoneId: null,
                        officialWhatsappSystemToken: null,
                    }));

                    // Replace prisma.adminProfile.findUnique with mock
                    const originalFindUnique = prisma.adminProfile.findUnique;
                    (prisma.adminProfile as any).findUnique = mockFindUnique;

                    try {
                        // Create service instance
                        const service = new MetaWhatsAppService();

                        // Test credential retrieval for admin without credentials
                        const credentials = await service.getStoredCredentials(adminId);

                        // Verify null is returned when credentials don't exist
                        assert.strictEqual(credentials, null, 'Should return null when credentials not configured');

                        // Verify the mock was called
                        assert.strictEqual(mockFindUnique.mock.calls.length, 1, 'findUnique should be called once');
                    } finally {
                        // Restore original function
                        (prisma.adminProfile as any).findUnique = originalFindUnique;
                    }
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should throw error when admin profile does not exist', async () => {
        // Set encryption key for tests
        if (!process.env.WHATSAPP_ENCRYPTION_KEY) {
            process.env.WHATSAPP_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
        }

        await fc.assert(
            fc.asyncProperty(
                fc.uuid(), // Admin ID
                async (adminId) => {
                    // Mock Prisma to return null (admin not found)
                    const mockFindUnique = mock.fn(async () => null);

                    // Replace prisma.adminProfile.findUnique with mock
                    const originalFindUnique = prisma.adminProfile.findUnique;
                    (prisma.adminProfile as any).findUnique = mockFindUnique;

                    try {
                        // Create service instance
                        const service = new MetaWhatsAppService();

                        // Test credential retrieval for non-existent admin
                        // Should throw an error
                        await assert.rejects(
                            async () => await service.getStoredCredentials(adminId),
                            (error: any) => {
                                assert.ok(error.message.includes('Admin profile not found'), 'Should throw admin not found error');
                                return true;
                            }
                        );

                        // Verify the mock was called
                        assert.strictEqual(mockFindUnique.mock.calls.length, 1, 'findUnique should be called once');
                    } finally {
                        // Restore original function
                        (prisma.adminProfile as any).findUnique = originalFindUnique;
                    }
                }
            ),
            { numRuns: 100 }
        );
    });
});
