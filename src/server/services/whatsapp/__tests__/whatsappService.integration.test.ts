/**
 * WhatsApp Service Integration Tests
 * 
 * Integration tests for WhatsApp service with database operations
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 10.3, 10.4
 */

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../../../db';
import { WhatsAppService } from '../whatsappService';
import { WhatsAppServiceFactory } from '../whatsappServiceFactory';
import type { IWhatsAppService } from '../whatsappServiceInterface';

// This test file is designed to run against a test database
// It tests the actual database operations and service integration

describe('WhatsApp Service Integration Tests', () => {
    let whatsappService: IWhatsAppService;
    let testAdminId: string;
    let testUserId: string;

    beforeAll(async () => {
        // Skip if not in test environment or if database is not available
        if (process.env.NODE_ENV !== 'test') {
            console.log('Skipping integration tests - not in test environment');
            return;
        }

        try {
            // Test database connection
            await prisma.$connect();
        } catch (error) {
            console.log('Skipping integration tests - database not available');
            return;
        }
    });

    afterAll(async () => {
        if (process.env.NODE_ENV === 'test') {
            await prisma.$disconnect();
        }
    });

    beforeEach(async () => {
        if (process.env.NODE_ENV !== 'test') {
            return;
        }

        // Create test user and admin profile
        const testUser = await prisma.user.create({
            data: {
                clerkId: `test-clerk-${Date.now()}`,
                email: `test-${Date.now()}@example.com`,
                name: 'Test Admin User',
                platformRoles: 'ADMIN'
            }
        });

        testUserId = testUser.id;

        const testAdmin = await prisma.adminProfile.create({
            data: {
                userId: testUserId,
                unofficialWhatsappClientId: null,
                unofficialWhatsappAPIKey: null
            }
        });

        testAdminId = testAdmin.id;

        // Create service instance
        const factory = WhatsAppServiceFactory.getInstance();
        whatsappService = factory.createService();
    });

    afterEach(async () => {
        if (process.env.NODE_ENV !== 'test') {
            return;
        }

        // Clean up test data
        if (testAdminId) {
            await prisma.adminProfile.delete({
                where: { id: testAdminId }
            });
        }

        if (testUserId) {
            await prisma.user.delete({
                where: { id: testUserId }
            });
        }
    });

    describe('Credential Management Integration', () => {
        it('should save and retrieve credentials from database', async () => {
            if (process.env.NODE_ENV !== 'test') {
                return;
            }

            // Arrange
            const testCredentials = {
                clientId: 'test-client-123',
                apiKey: 'test-api-key-123'
            };

            // Act - Save credentials
            await whatsappService.saveCredentials(testAdminId, testCredentials);

            // Act - Retrieve credentials
            const retrievedCredentials = await whatsappService.getStoredCredentials(testAdminId);

            // Assert
            expect(retrievedCredentials).toEqual(testCredentials);
        });

        it('should return null when no credentials are stored', async () => {
            if (process.env.NODE_ENV !== 'test') {
                return;
            }

            // Act
            const credentials = await whatsappService.getStoredCredentials(testAdminId);

            // Assert
            expect(credentials).toBeNull();
        });

        it('should clear credentials from database', async () => {
            if (process.env.NODE_ENV !== 'test') {
                return;
            }

            // Arrange
            const testCredentials = {
                clientId: 'test-client-123',
                apiKey: 'test-api-key-123'
            };

            await whatsappService.saveCredentials(testAdminId, testCredentials);

            // Act
            await whatsappService.clearCredentials(testAdminId);

            // Assert
            const credentials = await whatsappService.getStoredCredentials(testAdminId);
            expect(credentials).toBeNull();
        });

        it('should handle database errors gracefully', async () => {
            if (process.env.NODE_ENV !== 'test') {
                return;
            }

            // Arrange - Use invalid admin ID
            const invalidAdminId = 'invalid-admin-id';
            const testCredentials = {
                clientId: 'test-client-123',
                apiKey: 'test-api-key-123'
            };

            // Act & Assert
            await expect(whatsappService.saveCredentials(invalidAdminId, testCredentials))
                .rejects.toThrow();
        });
    });

    describe('Service Health Check Integration', () => {
        it('should perform health check with database connection', async () => {
            if (process.env.NODE_ENV !== 'test') {
                return;
            }

            // Act
            const healthStatus = await whatsappService.getHealthStatus();

            // Assert
            expect(healthStatus).toHaveProperty('service');
            expect(healthStatus).toHaveProperty('database');
            expect(healthStatus).toHaveProperty('api');
            expect(healthStatus).toHaveProperty('config');
            expect(healthStatus).toHaveProperty('timestamp');
            expect(healthStatus.database).toBe('healthy');
        });
    });

    describe('Service Factory Integration', () => {
        it('should create service instance through factory', async () => {
            if (process.env.NODE_ENV !== 'test') {
                return;
            }

            // Act
            const factory = WhatsAppServiceFactory.getInstance();
            const service = factory.createService();

            // Assert
            expect(service).toBeInstanceOf(WhatsAppService);
            expect(typeof service.generateCredentials).toBe('function');
            expect(typeof service.getStoredCredentials).toBe('function');
            expect(typeof service.saveCredentials).toBe('function');
            expect(typeof service.getConnectionStatus).toBe('function');
            expect(typeof service.sendMessage).toBe('function');
            expect(typeof service.sendBulkMessages).toBe('function');
        });

        it('should validate configuration before creating service', async () => {
            if (process.env.NODE_ENV !== 'test') {
                return;
            }

            // This test would need to mock environment variables
            // to test configuration validation
            const factory = WhatsAppServiceFactory.getInstance();

            // Act & Assert - Should not throw if config is valid
            expect(() => factory.createService()).not.toThrow();
        });
    });

    describe('Database Schema Validation', () => {
        it('should verify AdminProfile has WhatsApp fields', async () => {
            if (process.env.NODE_ENV !== 'test') {
                return;
            }

            // Act - Query the admin profile to verify schema
            const adminProfile = await prisma.adminProfile.findUnique({
                where: { id: testAdminId },
                select: {
                    id: true,
                    unofficialWhatsappClientId: true,
                    unofficialWhatsappAPIKey: true
                }
            });

            // Assert
            expect(adminProfile).toBeDefined();
            expect(adminProfile).toHaveProperty('unofficialWhatsappClientId');
            expect(adminProfile).toHaveProperty('unofficialWhatsappAPIKey');
        });

        it('should handle null WhatsApp fields correctly', async () => {
            if (process.env.NODE_ENV !== 'test') {
                return;
            }

            // Act - Query admin profile with null WhatsApp fields
            const adminProfile = await prisma.adminProfile.findUnique({
                where: { id: testAdminId }
            });

            // Assert
            expect(adminProfile?.unofficialWhatsappClientId).toBeNull();
            expect(adminProfile?.unofficialWhatsappAPIKey).toBeNull();
        });
    });
});

/**
 * Test Helper Functions
 */

export const WhatsAppServiceTestHelpers = {
    /**
     * Create a test admin profile for testing
     */
    async createTestAdmin(): Promise<{ userId: string; adminId: string }> {
        const testUser = await prisma.user.create({
            data: {
                clerkId: `test-clerk-${Date.now()}`,
                email: `test-${Date.now()}@example.com`,
                name: 'Test Admin User',
                platformRoles: 'ADMIN'
            }
        });

        const testAdmin = await prisma.adminProfile.create({
            data: {
                userId: testUser.id,
                unofficialWhatsappClientId: null,
                unofficialWhatsappAPIKey: null
            }
        });

        return {
            userId: testUser.id,
            adminId: testAdmin.id
        };
    },

    /**
     * Clean up test admin profile
     */
    async cleanupTestAdmin(userId: string, adminId: string): Promise<void> {
        await prisma.adminProfile.delete({
            where: { id: adminId }
        });

        await prisma.user.delete({
            where: { id: userId }
        });
    },

    /**
     * Verify service interface compliance
     */
    verifyServiceInterface(service: IWhatsAppService): boolean {
        const requiredMethods = [
            'generateCredentials',
            'getStoredCredentials',
            'saveCredentials',
            'getConnectionStatus',
            'disconnect',
            'sendMessage',
            'sendBulkMessages',
            'validateCredentials',
            'isWhatsAppReady',
            'clearCredentials',
            'getHealthStatus'
        ];

        return requiredMethods.every(method =>
            typeof service[method] === 'function'
        );
    }
};