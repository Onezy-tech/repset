/**
 * Customer Data Consistency Service Tests
 * Tests for customer data validation and synchronization functionality
 */

import { PrismaClient } from '@prisma/client';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerDataConsistencyService } from '../customer-data-consistency';
import { RazorpayService } from '../razorpay';

// Mock dependencies
vi.mock('../../logger');
vi.mock('../razorpay');

const mockPrisma = {
    user: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
    },
    paymentMethod: {
        updateMany: vi.fn(),
    },
} as unknown as PrismaClient;

const mockRazorpayService = {
    getCustomer: vi.fn(),
} as unknown as RazorpayService;

describe('CustomerDataConsistencyService', () => {
    let service: CustomerDataConsistencyService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new CustomerDataConsistencyService(mockPrisma, mockRazorpayService);
    });

    describe('validateCustomerDataIntegrity', () => {
        it('should return invalid when user not found', async () => {
            (mockPrisma.user.findUnique as Mock).mockResolvedValue(null);

            const result = await service.validateCustomerDataIntegrity('user-123');

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Local user not found');
        });

        it('should return error when user email is missing', async () => {
            (mockPrisma.user.findUnique as Mock).mockResolvedValue({
                id: 'user-123',
                name: 'John Doe',
                email: null,
                phone: '+1234567890',
                paymentMethods: []
            });

            const result = await service.validateCustomerDataIntegrity('user-123');

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('User email is required for customer validation');
        });

        it('should return warning when user name is empty', async () => {
            (mockPrisma.user.findUnique as Mock).mockResolvedValue({
                id: 'user-123',
                name: '',
                email: 'john@example.com',
                phone: '+1234567890',
                paymentMethods: []
            });

            const result = await service.validateCustomerDataIntegrity('user-123');

            expect(result.isValid).toBe(true);
            expect(result.warnings).toContain('User name is empty, may cause issues with payment processing');
        });

        it('should return warning when no Razorpay customer association found', async () => {
            (mockPrisma.user.findUnique as Mock).mockResolvedValue({
                id: 'user-123',
                name: 'John Doe',
                email: 'john@example.com',
                phone: '+1234567890',
                paymentMethods: []
            });

            const result = await service.validateCustomerDataIntegrity('user-123');

            expect(result.isValid).toBe(true);
            expect(result.warnings).toContain('No Razorpay customer association found');
        });

        it('should detect multiple Razorpay customer IDs as error', async () => {
            (mockPrisma.user.findUnique as Mock).mockResolvedValue({
                id: 'user-123',
                name: 'John Doe',
                email: 'john@example.com',
                phone: '+1234567890',
                paymentMethods: [
                    { razorpayCustomerId: 'cust_123', createdAt: new Date(), updatedAt: new Date() },
                    { razorpayCustomerId: 'cust_456', createdAt: new Date(), updatedAt: new Date() }
                ]
            });

            const result = await service.validateCustomerDataIntegrity('user-123');

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Multiple Razorpay customer IDs found: cust_123, cust_456');
            expect(result.inconsistencies).toHaveLength(1);
            expect(result.inconsistencies[0].field).toBe('razorpayCustomerId');
            expect(result.inconsistencies[0].severity).toBe('high');
            expect(result.inconsistencies[0].canAutoResolve).toBe(false);
        });

        it('should detect email inconsistency between local and Razorpay', async () => {
            (mockPrisma.user.findUnique as Mock).mockResolvedValue({
                id: 'user-123',
                name: 'John Doe',
                email: 'john@example.com',
                phone: '+1234567890',
                paymentMethods: [
                    { razorpayCustomerId: 'cust_123', createdAt: new Date(), updatedAt: new Date() }
                ]
            });

            (mockRazorpayService.getCustomer as Mock).mockResolvedValue({
                id: 'cust_123',
                email: 'different@example.com',
                name: 'John Doe',
                contact: '+1234567890',
                notes: { user_id: 'user-123' }
            });

            const result = await service.validateCustomerDataIntegrity('user-123');

            expect(result.isValid).toBe(true);
            expect(result.inconsistencies).toHaveLength(1);
            expect(result.inconsistencies[0].field).toBe('email');
            expect(result.inconsistencies[0].localValue).toBe('john@example.com');
            expect(result.inconsistencies[0].razorpayValue).toBe('different@example.com');
            expect(result.inconsistencies[0].severity).toBe('high');
            expect(result.inconsistencies[0].canAutoResolve).toBe(false);
        });

        it('should detect name inconsistency as auto-resolvable', async () => {
            (mockPrisma.user.findUnique as Mock).mockResolvedValue({
                id: 'user-123',
                name: 'John Doe',
                email: 'john@example.com',
                phone: '+1234567890',
                paymentMethods: [
                    { razorpayCustomerId: 'cust_123', createdAt: new Date(), updatedAt: new Date() }
                ]
            });

            (mockRazorpayService.getCustomer as Mock).mockResolvedValue({
                id: 'cust_123',
                email: 'john@example.com',
                name: 'John Smith',
                contact: '+1234567890',
                notes: { user_id: 'user-123' }
            });

            const result = await service.validateCustomerDataIntegrity('user-123');

            expect(result.isValid).toBe(true);
            expect(result.inconsistencies).toHaveLength(1);
            expect(result.inconsistencies[0].field).toBe('name');
            expect(result.inconsistencies[0].canAutoResolve).toBe(true);
            expect(result.inconsistencies[0].resolutionStrategy).toBe('update_razorpay_from_local');
        });

        it('should detect missing user_id in Razorpay notes', async () => {
            (mockPrisma.user.findUnique as Mock).mockResolvedValue({
                id: 'user-123',
                name: 'John Doe',
                email: 'john@example.com',
                phone: '+1234567890',
                paymentMethods: [
                    { razorpayCustomerId: 'cust_123', createdAt: new Date(), updatedAt: new Date() }
                ]
            });

            (mockRazorpayService.getCustomer as Mock).mockResolvedValue({
                id: 'cust_123',
                email: 'john@example.com',
                name: 'John Doe',
                contact: '+1234567890',
                notes: {}
            });

            const result = await service.validateCustomerDataIntegrity('user-123');

            expect(result.isValid).toBe(true);
            expect(result.inconsistencies).toHaveLength(1);
            expect(result.inconsistencies[0].field).toBe('user_id_reference');
            expect(result.inconsistencies[0].canAutoResolve).toBe(true);
            expect(result.inconsistencies[0].resolutionStrategy).toBe('update_razorpay_notes');
        });

        it('should handle Razorpay customer not found error', async () => {
            (mockPrisma.user.findUnique as Mock).mockResolvedValue({
                id: 'user-123',
                name: 'John Doe',
                email: 'john@example.com',
                phone: '+1234567890',
                paymentMethods: [
                    { razorpayCustomerId: 'cust_123', createdAt: new Date(), updatedAt: new Date() }
                ]
            });

            (mockRazorpayService.getCustomer as Mock).mockRejectedValue(
                new Error('Customer not found')
            );

            const result = await service.validateCustomerDataIntegrity('user-123');

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Razorpay customer cust_123 not found');
            expect(result.inconsistencies).toHaveLength(1);
            expect(result.inconsistencies[0].field).toBe('customer_existence');
            expect(result.inconsistencies[0].severity).toBe('high');
            expect(result.inconsistencies[0].canAutoResolve).toBe(true);
        });

        it('should return valid when all data is consistent', async () => {
            (mockPrisma.user.findUnique as Mock).mockResolvedValue({
                id: 'user-123',
                name: 'John Doe',
                email: 'john@example.com',
                phone: '+1234567890',
                paymentMethods: [
                    { razorpayCustomerId: 'cust_123', createdAt: new Date(), updatedAt: new Date() }
                ]
            });

            (mockRazorpayService.getCustomer as Mock).mockResolvedValue({
                id: 'cust_123',
                email: 'john@example.com',
                name: 'John Doe',
                contact: '+1234567890',
                notes: { user_id: 'user-123' }
            });

            const result = await service.validateCustomerDataIntegrity('user-123');

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
            expect(result.warnings).toHaveLength(0);
            expect(result.inconsistencies).toHaveLength(0);
        });
    });

    describe('reconcileCustomerData', () => {
        it('should return error when validation fails', async () => {
            (mockPrisma.user.findUnique as Mock).mockResolvedValue(null);

            const result = await service.reconcileCustomerData('user-123');

            expect(result.success).toBe(false);
            expect(result.errors).toContain('Local user not found');
        });

        it('should skip auto-resolvable inconsistencies when autoResolve is false', async () => {
            (mockPrisma.user.findUnique as Mock).mockResolvedValue({
                id: 'user-123',
                name: 'John Doe',
                email: 'john@example.com',
                phone: '+1234567890',
                paymentMethods: [
                    { id: 'pm-123', razorpayCustomerId: 'cust_123' }
                ]
            });

            (mockRazorpayService.getCustomer as Mock).mockResolvedValue({
                id: 'cust_123',
                email: 'john@example.com',
                name: 'John Smith', // Different name
                contact: '+1234567890',
                notes: { user_id: 'user-123' }
            });

            const result = await service.reconcileCustomerData('user-123', false);

            expect(result.success).toBe(true);
            expect(result.warnings).toContain('Skipping auto-resolvable inconsistency: name');
            expect(result.changes).toHaveLength(0);
        });

        it('should handle orphaned customer references', async () => {
            (mockPrisma.user.findUnique as Mock).mockResolvedValue({
                id: 'user-123',
                name: 'John Doe',
                email: 'john@example.com',
                phone: '+1234567890',
                paymentMethods: [
                    { id: 'pm-123', razorpayCustomerId: 'cust_123' }
                ]
            });

            (mockRazorpayService.getCustomer as Mock).mockRejectedValue(
                new Error('Customer not found')
            );

            (mockPrisma.paymentMethod.updateMany as Mock).mockResolvedValue({ count: 1 });

            const result = await service.reconcileCustomerData('user-123', true);

            expect(result.success).toBe(true);
            expect(result.changes).toHaveLength(1);
            expect(result.changes[0].field).toBe('razorpayCustomerId');
            expect(result.changes[0].action).toBe('delete');
            expect(result.changes[0].newValue).toBe(null);

            expect(mockPrisma.paymentMethod.updateMany).toHaveBeenCalledWith({
                where: {
                    userId: 'user-123',
                    razorpayCustomerId: 'cust_123'
                },
                data: {
                    razorpayCustomerId: null
                }
            });
        });

        it('should return success when no inconsistencies found', async () => {
            (mockPrisma.user.findUnique as Mock).mockResolvedValue({
                id: 'user-123',
                name: 'John Doe',
                email: 'john@example.com',
                phone: '+1234567890',
                paymentMethods: [
                    { id: 'pm-123', razorpayCustomerId: 'cust_123' }
                ]
            });

            (mockRazorpayService.getCustomer as Mock).mockResolvedValue({
                id: 'cust_123',
                email: 'john@example.com',
                name: 'John Doe',
                contact: '+1234567890',
                notes: { user_id: 'user-123' }
            });

            const result = await service.reconcileCustomerData('user-123');

            expect(result.success).toBe(true);
            expect(result.customerId).toBe('cust_123');
            expect(result.changes).toHaveLength(0);
            expect(result.errors).toHaveLength(0);
        });
    });

    describe('synchronizeCustomerData', () => {
        it('should call reconcileCustomerData and return result', async () => {
            const mockReconciliationResult = {
                success: true,
                customerId: 'cust_123',
                changes: [],
                errors: [],
                warnings: []
            };

            // Mock the reconcileCustomerData method
            const reconcileSpy = vi.spyOn(service, 'reconcileCustomerData')
                .mockResolvedValue(mockReconciliationResult);

            const result = await service.synchronizeCustomerData('user-123');

            expect(reconcileSpy).toHaveBeenCalledWith('user-123', true);
            expect(result).toEqual(mockReconciliationResult);
        });

        it('should handle reconciliation failure', async () => {
            const mockReconciliationResult = {
                success: false,
                customerId: '',
                changes: [],
                errors: ['Reconciliation failed'],
                warnings: []
            };

            vi.spyOn(service, 'reconcileCustomerData')
                .mockResolvedValue(mockReconciliationResult);

            const result = await service.synchronizeCustomerData('user-123');

            expect(result.success).toBe(false);
            expect(result.errors).toContain('Reconciliation failed');
        });
    });

    describe('generateConsistencyReport', () => {
        it('should generate comprehensive consistency report', async () => {
            const mockUsers = [
                {
                    id: 'user-1',
                    email: 'user1@example.com',
                    paymentMethods: [
                        { razorpayCustomerId: 'cust_1' }
                    ]
                },
                {
                    id: 'user-2',
                    email: 'user2@example.com',
                    paymentMethods: [
                        { razorpayCustomerId: 'cust_2' }
                    ]
                }
            ];

            (mockPrisma.user.findMany as Mock).mockResolvedValue(mockUsers);

            // Mock validation results
            const validateSpy = vi.spyOn(service, 'validateCustomerDataIntegrity')
                .mockImplementation(async (userId) => {
                    if (userId === 'user-1') {
                        return {
                            isValid: true,
                            errors: [],
                            warnings: [],
                            inconsistencies: []
                        };
                    } else {
                        return {
                            isValid: true,
                            errors: [],
                            warnings: [],
                            inconsistencies: [
                                {
                                    field: 'name',
                                    localValue: 'User Two',
                                    razorpayValue: 'User 2',
                                    severity: 'medium' as const,
                                    canAutoResolve: true,
                                    resolutionStrategy: 'update_razorpay_from_local'
                                }
                            ]
                        };
                    }
                });

            const report = await service.generateConsistencyReport();

            expect(report.totalCustomers).toBe(2);
            expect(report.syncedCustomers).toBe(1);
            expect(report.pendingCustomers).toBe(1);
            expect(report.conflictedCustomers).toBe(0);
            expect(report.inconsistencies).toHaveLength(1);
            expect(validateSpy).toHaveBeenCalledTimes(2);
        });

        it('should handle validation errors in report generation', async () => {
            const mockUsers = [
                {
                    id: 'user-1',
                    email: 'user1@example.com',
                    paymentMethods: [
                        { razorpayCustomerId: 'cust_1' }
                    ]
                }
            ];

            (mockPrisma.user.findMany as Mock).mockResolvedValue(mockUsers);

            vi.spyOn(service, 'validateCustomerDataIntegrity')
                .mockRejectedValue(new Error('Validation failed'));

            const report = await service.generateConsistencyReport();

            expect(report.totalCustomers).toBe(1);
            expect(report.conflictedCustomers).toBe(1);
            expect(report.syncedCustomers).toBe(0);
        });

        it('should return empty report on error', async () => {
            (mockPrisma.user.findMany as Mock).mockRejectedValue(new Error('Database error'));

            const report = await service.generateConsistencyReport();

            expect(report.totalCustomers).toBe(0);
            expect(report.syncedCustomers).toBe(0);
            expect(report.pendingCustomers).toBe(0);
            expect(report.conflictedCustomers).toBe(0);
            expect(report.inconsistencies).toHaveLength(0);
        });
    });
});