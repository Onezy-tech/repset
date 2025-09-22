import { describe, expect, it } from 'vitest';
import {
    PaymentFormSkeleton,
    PaymentMethodSkeleton,
    PaymentProcessingSkeleton,
    SubscriptionDashboardSkeleton,
    SubscriptionSuccessSkeleton
} from '../SubscriptionLoadingStates';

// Test the loading state components
describe('SubscriptionLoadingStates', () => {
    it('exports all required skeleton components', () => {
        // Test that all components can be imported
        expect(SubscriptionDashboardSkeleton).toBeDefined();
        expect(PaymentFormSkeleton).toBeDefined();
        expect(PaymentMethodSkeleton).toBeDefined();
        expect(PaymentProcessingSkeleton).toBeDefined();
        expect(SubscriptionSuccessSkeleton).toBeDefined();
    });

    it('components are functions', () => {
        expect(typeof SubscriptionDashboardSkeleton).toBe('function');
        expect(typeof PaymentFormSkeleton).toBe('function');
        expect(typeof PaymentMethodSkeleton).toBe('function');
        expect(typeof PaymentProcessingSkeleton).toBe('function');
        expect(typeof SubscriptionSuccessSkeleton).toBe('function');
    });
});