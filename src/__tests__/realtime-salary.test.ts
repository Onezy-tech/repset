/**
 * Tests for real-time salary synchronization
 */

import { SalaryCacheInvalidator, SalaryRealtimeManager } from '@/lib/realtime-salary';

describe('Real-time Salary Synchronization', () => {
    let realtimeManager: SalaryRealtimeManager;
    let cacheInvalidator: SalaryCacheInvalidator;

    beforeEach(() => {
        realtimeManager = SalaryRealtimeManager.getInstance();
        cacheInvalidator = SalaryCacheInvalidator.getInstance();
    });

    describe('SalaryCacheInvalidator', () => {
        it('should invalidate staff cache correctly', () => {
            const staffId = 'staff-123';
            const gymId = 'gym-456';

            // Set some cache entries
            cacheInvalidator.set(`salary:overview:${staffId}:${gymId}`, { test: 'data' });
            cacheInvalidator.set(`salary:benefits:${staffId}:${gymId}`, { test: 'benefits' });

            // Verify cache is set
            expect(cacheInvalidator.get(`salary:overview:${staffId}:${gymId}`)).toEqual({ test: 'data' });

            // Invalidate staff cache
            cacheInvalidator.invalidateStaffCache(staffId, gymId);

            // Verify cache is cleared
            expect(cacheInvalidator.get(`salary:overview:${staffId}:${gymId}`)).toBeNull();
            expect(cacheInvalidator.get(`salary:benefits:${staffId}:${gymId}`)).toBeNull();
        });

        it('should handle cache TTL correctly', async () => {
            const key = 'test-key';
            const data = { test: 'data' };
            const ttlMinutes = 0.001; // Very short TTL for testing

            cacheInvalidator.set(key, data, ttlMinutes);

            // Should be available immediately
            expect(cacheInvalidator.get(key)).toEqual(data);

            // Wait for TTL to expire
            await new Promise(resolve => setTimeout(resolve, 100));

            // Should be null after TTL expires
            expect(cacheInvalidator.get(key)).toBeNull();
        });

        it('should cleanup expired entries', async () => {
            const key1 = 'test-key-1';
            const key2 = 'test-key-2';
            const data = { test: 'data' };

            // Set one with very short TTL and one with long TTL
            cacheInvalidator.set(key1, data, 0.001); // Very short
            cacheInvalidator.set(key2, data, 60); // Long

            // Wait for first to expire
            await new Promise(resolve => setTimeout(resolve, 100));

            // Run cleanup
            cacheInvalidator.cleanup();

            // First should be gone, second should remain
            expect(cacheInvalidator.get(key1)).toBeNull();
            expect(cacheInvalidator.get(key2)).toEqual(data);
        });
    });

    describe('SalaryRealtimeManager', () => {
        it('should handle employment details update', async () => {
            const staffId = 'staff-123';
            const gymId = 'gym-456';
            const updateData = {
                baseSalary: 50000,
                salaryType: 'MONTHLY',
                staffName: 'John Doe'
            };

            // This should not throw an error
            await expect(
                realtimeManager.handleEmploymentDetailsUpdate(staffId, gymId, updateData)
            ).resolves.not.toThrow();
        });

        it('should handle payroll calculation', async () => {
            const staffId = 'staff-123';
            const gymId = 'gym-456';
            const payrollData = {
                payrollId: 'payroll-789',
                yearToDateEarnings: 100000,
                bonuses: 5000,
                deductions: 2000,
                payPeriod: {
                    start: new Date('2024-01-01'),
                    end: new Date('2024-01-31')
                },
                staffName: 'John Doe'
            };

            // This should not throw an error
            await expect(
                realtimeManager.handlePayrollCalculated(staffId, gymId, payrollData)
            ).resolves.not.toThrow();
        });

        it('should handle manual adjustments', async () => {
            const staffId = 'staff-123';
            const gymId = 'gym-456';
            const adjustmentData = {
                adjustmentType: 'BONUS' as const,
                amount: 1000,
                reason: 'Performance bonus',
                staffName: 'John Doe'
            };

            // This should not throw an error
            await expect(
                realtimeManager.handleManualAdjustment(staffId, gymId, adjustmentData)
            ).resolves.not.toThrow();
        });

        it('should handle benefits updates', async () => {
            const staffId = 'staff-123';
            const gymId = 'gym-456';
            const benefitsData = {
                updateType: 'BENEFIT_TAGS' as const,
                changes: {
                    benefitTags: ['health-insurance', 'dental-coverage']
                },
                staffName: 'John Doe'
            };

            // This should not throw an error
            await expect(
                realtimeManager.handleBenefitsUpdate(staffId, gymId, benefitsData)
            ).resolves.not.toThrow();
        });

        it('should handle sync requests', async () => {
            const gymId = 'gym-456';
            const staffId = 'staff-123';
            const lastSyncTimestamp = new Date();

            // This should not throw an error
            await expect(
                realtimeManager.requestSync(gymId, staffId, lastSyncTimestamp)
            ).resolves.not.toThrow();
        });
    });

    describe('Integration Tests', () => {
        it('should invalidate cache when handling updates', async () => {
            const staffId = 'staff-123';
            const gymId = 'gym-456';

            // Set some cache entries
            cacheInvalidator.set(`salary:overview:${staffId}:${gymId}`, { test: 'data' });

            // Verify cache is set
            expect(cacheInvalidator.get(`salary:overview:${staffId}:${gymId}`)).toEqual({ test: 'data' });

            // Handle an update (this should invalidate cache)
            await realtimeManager.handleEmploymentDetailsUpdate(staffId, gymId, {
                baseSalary: 60000,
                staffName: 'John Doe'
            });

            // Cache should be invalidated
            expect(cacheInvalidator.get(`salary:overview:${staffId}:${gymId}`)).toBeNull();
        });
    });
});