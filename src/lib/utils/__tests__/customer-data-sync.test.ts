/**
 * Customer Data Sync Utilities Tests
 * Tests for customer data synchronization helper functions
 */

import { PrismaClient } from '@prisma/client';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerDataConsistencyService } from '../../services/customer-data-consistency';
import { RazorpayService } from '../../services/razorpay';
import { CustomerDataSyncManager, createCustomerDataSyncManager, validateCustomerForPayment } from '../customer-data-sync';

// Mock dependencies
vi.mock('../../logger');
vi.mock('../../services/razorpay');
vi.mock('../../services/customer-data-consistency');

const mockPrisma = {
    paymentMethod: {
        findFirst: vi.fn(),
    },
} as unknown as PrismaClient;

const mockRazorpayService = {
    getCustomer: vi.fn(),
} as unknown as RazorpayService;

const mockConsistencyService = {
    validateCustomerDataIntegrity: vi.fn(),
    reconcileCustomerData: vi.fn(),
    generateConsistencyReport: vi.fn(),
} as unknown as CustomerDataConsistencyService;

describe('CustomerDataSyncManager', () => {
    let syncManager: CustomerDataSyncManager;

    beforeEach(() => {
        vi.clearAllMocks();

        // Mock the CustomerDataConsistencyService constructor
        (CustomerDataConsistencyService as any).mockImplementation(() => mockConsistencyService);

        syncManager = new CustomerDataSyncManager(mockPrisma, mockRazorpayService);
    });

    describe('validateAndSyncCustomer', () => {
        it('should return success when validation passes and no inconsistencies', async () => {
            (mockConsistencyService.validateCustomerDataIntegrity as Mock).mockResolvedValue({
                isValid: true,
                errors: [],
                warnings: [],
                inconsistencies: []
            });

            const result = await syncManager.validateAndSyncCustomer('user-123');

            expect(result.success).toBe(true);
            expect(result.validationPassed).toBe(true);
            expect(result.reconciliationPassed).toBe(true);
            expect(result.changesApplied).toBe(0);
            expect(result.errors).toHaveLength(0);
        });

        it('should return failure when validation fails', async () => {
            (mockConsistencyService.validateCustomerDataIntegrity as Mock).mockResolvedValue({
                isValid: false,
                errors: ['User not found'],
                warnings: [],
                inconsistencies: []
            });

            const result = await syncManager.validateAndSyncCustomer('user-123');

            expect(result.success).toBe(false);
            expect(result.validationPassed).toBe(false);
            expect(result.errors).toContain('User not found');
        });

        it('should attempt reconciliation when inconsistencies found', async () => {
            (mockConsistencyService.validateCustomerDataIntegrity as Mock).mockResolvedValue({
                isValid: true,
                errors: [],
                warnings: [],
                inconsistencies: [
                    {
                        field: 'name',
                        localValue: 'John Doe',
                        razorpayValue: 'John Smith',
                        severity: 'medium',
                        canAutoResolve: true,
                        resolutionStrategy: 'update_razorpay_from_local'
                    }
                ]
            });

            (mockConsistencyService.reconcileCustomerData as Mock).mockResolvedValue({
                success: true,
                customerId: 'cust_123',
                changes: [
                    {
                        field: 'name',
                        oldValue: 'John Smith',
                        newValue: 'John Doe',
                        source: 'local',
                        action: 'update'
                    }
                ],
                errors: [],
                warnings: []
            });

            const result = await syncManager.validateAndSyncCustomer('user-123');

            expect(result.success).toBe(true);
            expect(result.reconciliationPassed).toBe(true);
            expect(result.changesApplied).toBe(1);
            expect(mockConsistencyService.reconcileCustomerData).toHaveBeenCalledWith('user-123', true);
        });

        it('should return failure when reconciliation fails', async () => {
            (mockConsistencyService.validateCustomerDataIntegrity as Mock).mockResolvedValue({
                isValid: true,
                errors: [],
                warnings: [],
                inconsistencies: [
                    {
                        field: 'email',
                        localValue: 'john@example.com',
                        razorpayValue: 'different@example.com',
                        severity: 'high',
                        canAutoResolve: false,
                        resolutionStrategy: 'manual_intervention'
                    }
                ]
            });

            (mockConsistencyService.reconcileCustomerData as Mock).mockResolvedValue({
                success: false,
                customerId: '',
                changes: [],
                errors: ['Cannot resolve email mismatch'],
                warnings: []
            });

            const result = await syncManager.validateAndSyncCustomer('user-123');

            expect(result.success).toBe(false);
            expect(result.reconciliationPassed).toBe(false);
            expect(result.errors).toContain('Cannot resolve email mismatch');
        });

        it('should handle exceptions gracefully', async () => {
            (mockConsistencyService.validateCustomerDataIntegrity as Mock).mockRejectedValue(
                new Error('Database connection failed')
            );

            const result = await syncManager.validateAndSyncCustomer('user-123');

            expect(result.success).toBe(false);
            expect(result.errors).toContain('Sync failed: Database connection failed');
        });
    });

    describe('validateBeforePaymentMethodCreation', () => {
        it('should allow proceeding when no critical issues found', async () => {
            (mockConsistencyService.validateCustomerDataIntegrity as Mock).mockResolvedValue({
                isValid: true,
                errors: [],
                warnings: [],
                inconsistencies: [
                    {
                        field: 'name',
                        localValue: 'John Doe',
                        razorpayValue: 'John Smith',
                        severity: 'medium',
                        canAutoResolve: true,
                        resolutionStrategy: 'update_razorpay_from_local'
                    }
                ]
            });

            const result = await syncManager.validateBeforePaymentMethodCreation('user-123');

            expect(result.canProceed).toBe(true);
            expect(result.issues).toHaveLength(0);
        });

        it('should prevent proceeding when critical issues found', async () => {
            (mockConsistencyService.validateCustomerDataIntegrity as Mock).mockResolvedValue({
                isValid: true,
                errors: [],
                warnings: [],
                inconsistencies: [
                    {
                        field: 'email',
                        localValue: 'john@example.com',
                        razorpayValue: 'different@example.com',
                        severity: 'high',
                        canAutoResolve: false,
                        resolutionStrategy: 'manual_intervention'
                    }
                ]
            });

            const result = await syncManager.validateBeforePaymentMethodCreation('user-123');

            expect(result.canProceed).toBe(false);
            expect(result.issues).toContain('Critical customer data inconsistencies detected');
            expect(result.recommendations).toContain('Contact support to resolve customer data conflicts');
        });

        it('should detect multiple customer IDs issue', async () => {
            (mockConsistencyService.validateCustomerDataIntegrity as Mock).mockResolvedValue({
                isValid: false,
                errors: [],
                warnings: [],
                inconsistencies: [
                    {
                        field: 'razorpayCustomerId',
                        localValue: ['cust_123', 'cust_456'],
                        razorpayValue: 'multiple_customers',
                        severity: 'high',
                        canAutoResolve: false,
                        resolutionStrategy: 'manual_intervention'
                    }
                ]
            });

            const result = await syncManager.validateBeforePaymentMethodCreation('user-123');

            expect(result.canProceed).toBe(false);
            expect(result.issues).toContain('Multiple Razorpay customer accounts detected');
            expect(result.recommendations).toContain('Resolve duplicate customer accounts before proceeding');
        });

        it('should handle orphaned customer references', async () => {
            (mockConsistencyService.validateCustomerDataIntegrity as Mock).mockResolvedValue({
                isValid: false,
                errors: [],
                warnings: [],
                inconsistencies: [
                    {
                        field: 'customer_existence',
                        localValue: 'cust_123',
                        razorpayValue: null,
                        severity: 'high',
                        canAutoResolve: true,
                        resolutionStrategy: 'remove_local_reference'
                    }
                ]
            });

            const result = await syncManager.validateBeforePaymentMethodCreation('user-123');

            expect(result.canProceed).toBe(true); // Can proceed because it's auto-resolvable
            expect(result.issues).toContain('Invalid customer reference detected');
            expect(result.recommendations).toContain('Customer data will be cleaned up automatically');
        });
    });

    describe('validateAfterCustomerCreation', () => {
        it('should return valid when customer is properly linked', async () => {
            (mockConsistencyService.validateCustomerDataIntegrity as Mock).mockResolvedValue({
                isValid: true,
                errors: [],
                warnings: [],
                inconsistencies: []
            });

            (mockPrisma.paymentMethod.findFirst as Mock).mockResolvedValue({
                id: 'pm-123',
                userId: 'user-123',
                razorpayCustomerId: 'cust_123'
            });

            (mockRazorpayService.getCustomer as Mock).mockResolvedValue({
                id: 'cust_123',
                notes: { user_id: 'user-123' }
            });

            const result = await syncManager.validateAfterCustomerCreation('user-123', 'cust_123');

            expect(result.isValid).toBe(true);
            expect(result.needsSync).toBe(false);
            expect(result.issues).toHaveLength(0);
        });

        it('should detect improper customer linking', async () => {
            (mockConsistencyService.validateCustomerDataIntegrity as Mock).mockResolvedValue({
                isValid: true,
                errors: [],
                warnings: [],
                inconsistencies: []
            });

            (mockPrisma.paymentMethod.findFirst as Mock).mockResolvedValue(null);

            const result = await syncManager.validateAfterCustomerCreation('user-123', 'cust_123');

            expect(result.isValid).toBe(false);
            expect(result.issues).toContain('New customer is not properly linked to local account');
        });

        it('should detect need for sync when inconsistencies exist', async () => {
            (mockConsistencyService.validateCustomerDataIntegrity as Mock).mockResolvedValue({
                isValid: true,
                errors: [],
                warnings: [],
                inconsistencies: [
                    {
                        field: 'name',
                        localValue: 'John Doe',
                        razorpayValue: 'John Smith',
                        severity: 'medium',
                        canAutoResolve: true,
                        resolutionStrategy: 'update_razorpay_from_local'
                    }
                ]
            });

            (mockPrisma.paymentMethod.findFirst as Mock).mockResolvedValue({
                id: 'pm-123',
                userId: 'user-123',
                razorpayCustomerId: 'cust_123'
            });

            (mockRazorpayService.getCustomer as Mock).mockResolvedValue({
                id: 'cust_123',
                notes: { user_id: 'user-123' }
            });

            const result = await syncManager.validateAfterCustomerCreation('user-123', 'cust_123');

            expect(result.isValid).toBe(true);
            expect(result.needsSync).toBe(true);
            expect(result.issues).toContain('1 minor inconsistencies detected');
        });
    });

    describe('generateHealthReport', () => {
        it('should generate healthy report when all customers are synced', async () => {
            (mockConsistencyService.generateConsistencyReport as Mock).mockResolvedValue({
                totalCustomers: 100,
                syncedCustomers: 100,
                pendingCustomers: 0,
                conflictedCustomers: 0,
                orphanedLocalCustomers: 0,
                inconsistencies: []
            });

            const report = await syncManager.generateHealthReport();

            expect(report.overallHealth).toBe('healthy');
            expect(report.summary.totalCustomers).toBe(100);
            expect(report.summary.healthyCustomers).toBe(100);
            expect(report.summary.customersWithErrors).toBe(0);
        });

        it('should generate warning report when customers have warnings', async () => {
            (mockConsistencyService.generateConsistencyReport as Mock).mockResolvedValue({
                totalCustomers: 100,
                syncedCustomers: 80,
                pendingCustomers: 20,
                conflictedCustomers: 0,
                orphanedLocalCustomers: 0,
                inconsistencies: [
                    {
                        field: 'name',
                        severity: 'medium',
                        canAutoResolve: true
                    }
                ]
            });

            const report = await syncManager.generateHealthReport();

            expect(report.overallHealth).toBe('warning');
            expect(report.summary.customersWithWarnings).toBe(20);
            expect(report.recommendations).toContain('Schedule customer data synchronization');
        });

        it('should generate critical report when customers have errors', async () => {
            (mockConsistencyService.generateConsistencyReport as Mock).mockResolvedValue({
                totalCustomers: 100,
                syncedCustomers: 70,
                pendingCustomers: 20,
                conflictedCustomers: 5,
                orphanedLocalCustomers: 5,
                inconsistencies: [
                    {
                        field: 'email',
                        severity: 'high',
                        canAutoResolve: false
                    }
                ]
            });

            const report = await syncManager.generateHealthReport();

            expect(report.overallHealth).toBe('critical');
            expect(report.summary.customersWithErrors).toBe(10);
            expect(report.recommendations).toContain('Resolve customer data conflicts immediately');
            expect(report.recommendations).toContain('Address 1 high-priority data inconsistencies');
        });
    });
});

describe('Utility Functions', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('createCustomerDataSyncManager', () => {
        it('should create sync manager with default config', () => {
            const manager = createCustomerDataSyncManager(mockPrisma, mockRazorpayService);
            expect(manager).toBeInstanceOf(CustomerDataSyncManager);
        });

        it('should create sync manager with custom config', () => {
            const customConfig = {
                autoResolveInconsistencies: false,
                syncIntervalHours: 12
            };

            const manager = createCustomerDataSyncManager(mockPrisma, mockRazorpayService, customConfig);
            expect(manager).toBeInstanceOf(CustomerDataSyncManager);
        });
    });

    describe('validateCustomerForPayment', () => {
        it('should return canProceed true when validation passes', async () => {
            // Create a mock sync manager
            const mockSyncManager = {
                validateBeforePaymentMethodCreation: vi.fn().mockResolvedValue({
                    canProceed: true,
                    issues: [],
                    recommendations: []
                })
            };

            // Mock the constructor to return our mock
            vi.spyOn(CustomerDataSyncManager.prototype, 'validateBeforePaymentMethodCreation')
                .mockImplementation(mockSyncManager.validateBeforePaymentMethodCreation);

            const result = await validateCustomerForPayment('user-123', mockPrisma, mockRazorpayService);

            expect(result.canProceed).toBe(true);
            expect(result.message).toBeUndefined();
        });

        it('should return canProceed false when validation fails', async () => {
            // Create a mock sync manager
            const mockSyncManager = {
                validateBeforePaymentMethodCreation: vi.fn().mockResolvedValue({
                    canProceed: false,
                    issues: ['Critical data inconsistency', 'Multiple customer accounts'],
                    recommendations: []
                })
            };

            vi.spyOn(CustomerDataSyncManager.prototype, 'validateBeforePaymentMethodCreation')
                .mockImplementation(mockSyncManager.validateBeforePaymentMethodCreation);

            const result = await validateCustomerForPayment('user-123', mockPrisma, mockRazorpayService);

            expect(result.canProceed).toBe(false);
            expect(result.message).toBe('Critical data inconsistency; Multiple customer accounts');
        });

        it('should handle exceptions gracefully', async () => {
            vi.spyOn(CustomerDataSyncManager.prototype, 'validateBeforePaymentMethodCreation')
                .mockRejectedValue(new Error('Service unavailable'));

            const result = await validateCustomerForPayment('user-123', mockPrisma, mockRazorpayService);

            expect(result.canProceed).toBe(false);
            expect(result.message).toBe('Unable to validate customer data');
        });
    });
});