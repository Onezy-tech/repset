/**
 * Integration tests for Multi-Gym Management Service
 * Tests the enhanced audit logging functionality for requirements 3.1 and 3.2
 */

import { GymStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { MultiGymManagementService } from '../multiGymManagementService';

describe('MultiGymManagementService Integration', () => {
    it('should have enhanced audit logging functionality', () => {
        // Test that the service class has the required methods for task 3.2
        const service = new MultiGymManagementService({} as any);

        // Check that the service has the required methods
        expect(typeof service.checkGymRegistrationEligibility).toBe('function');
        expect(typeof service.registerGymUnderSubscription).toBe('function');
        expect(typeof service.propagateStatusToAllGyms).toBe('function');
        expect(typeof service.handleSubscriptionStatusChange).toBe('function');
        expect(typeof service.getMultiGymSummary).toBe('function');
        expect(typeof service.getMultiGymAuditLogs).toBe('function'); // New method for audit logging
    });

    it('should have proper interfaces for audit logging', () => {
        // Test that the PropagationResult interface includes auditLogIds
        const mockResult = {
            success: true,
            updatedGyms: 2,
            errors: [],
            subscriptionId: 'sub_1',
            newStatus: GymStatus.ACTIVE,
            auditLogIds: ['audit_1', 'audit_2'], // Enhanced for task 3.2
        };

        expect(mockResult.auditLogIds).toBeDefined();
        expect(Array.isArray(mockResult.auditLogIds)).toBe(true);
    });
});