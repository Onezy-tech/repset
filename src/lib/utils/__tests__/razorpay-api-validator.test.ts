/**
 * Tests for RazorpayApiValidator
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { logger } from '../../logger';
import { RAZORPAY_API_LIMITS, RazorpayApiValidator } from '../razorpay-api-validator';

// Mock logger
vi.mock('../../logger', () => ({
    logger: {
        warn: vi.fn(),
        error: vi.fn(),
        info: vi.fn()
    }
}));

describe('RazorpayApiValidator', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('validateListCustomersParams', () => {
        it('should validate valid parameters', () => {
            const params = { count: 50, skip: 10 };
            const result = RazorpayApiValidator.validateListCustomersParams(params);

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
            expect(result.warnings).toHaveLength(0);
            expect(result.correctedParams).toEqual(params);
        });

        it('should correct count parameter when it exceeds maximum', () => {
            const params = { count: 1000, skip: 0 };
            const result = RazorpayApiValidator.validateListCustomersParams(params);

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
            expect(result.warnings).toHaveLength(1);
            expect(result.warnings[0]).toContain('count 1000 exceeds maximum limit');
            expect(result.correctedParams.count).toBe(RAZORPAY_API_LIMITS.listCustomers.maxCount);
        });

        it('should handle invalid count parameter', () => {
            const params = { count: -5, skip: 0 };
            const result = RazorpayApiValidator.validateListCustomersParams(params);

            expect(result.isValid).toBe(false);
            expect(result.errors).toHaveLength(1);
            expect(result.errors[0]).toContain('count must be a positive number');
            expect(result.correctedParams.count).toBe(10); // Default value
        });

        it('should handle invalid skip parameter', () => {
            const params = { count: 50, skip: -1 };
            const result = RazorpayApiValidator.validateListCustomersParams(params);

            expect(result.isValid).toBe(false);
            expect(result.errors).toHaveLength(1);
            expect(result.errors[0]).toContain('skip must be a number >= 0');
            expect(result.correctedParams.skip).toBe(0);
        });

        it('should set default values when parameters are missing', () => {
            const params = {};
            const result = RazorpayApiValidator.validateListCustomersParams(params);

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
            expect(result.correctedParams.count).toBe(10);
            expect(result.correctedParams.skip).toBe(0);
        });

        it('should log warnings when parameters are corrected', () => {
            const params = { count: 150 };
            RazorpayApiValidator.validateListCustomersParams(params);

            expect(logger.warn).toHaveBeenCalledWith(
                'Razorpay listCustomers parameter validation',
                expect.objectContaining({
                    originalParams: params,
                    warnings: expect.arrayContaining([expect.stringContaining('count 150 exceeds maximum limit')])
                })
            );
        });
    });

    describe('validateCreateCustomerParams', () => {
        it('should validate valid customer parameters', () => {
            const params = {
                name: 'John Doe',
                email: 'john@example.com',
                contact: '9876543210',
                notes: { user_id: '123' }
            };
            const result = RazorpayApiValidator.validateCreateCustomerParams(params);

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
            expect(result.warnings).toHaveLength(0);
            expect(result.correctedParams).toEqual(params);
        });

        it('should handle missing required fields', () => {
            const params = { name: '', email: '' };
            const result = RazorpayApiValidator.validateCreateCustomerParams(params);

            expect(result.isValid).toBe(false);
            expect(result.errors).toHaveLength(2);
            expect(result.errors).toContain('name is required and must be a non-empty string');
            expect(result.errors).toContain('email is required and must be a non-empty string');
        });

        it('should validate email format', () => {
            const params = { name: 'John Doe', email: 'invalid-email' };
            const result = RazorpayApiValidator.validateCreateCustomerParams(params);

            expect(result.isValid).toBe(false);
            expect(result.errors).toHaveLength(1);
            expect(result.errors[0]).toContain('email must be a valid email address');
        });

        it('should handle invalid contact field', () => {
            const params = { name: 'John Doe', email: 'john@example.com', contact: 123 as any };
            const result = RazorpayApiValidator.validateCreateCustomerParams(params);

            expect(result.isValid).toBe(true);
            expect(result.warnings).toHaveLength(1);
            expect(result.warnings[0]).toContain('contact should be a string');
            expect(result.correctedParams.contact).toBe('123');
        });

        it('should handle invalid notes field', () => {
            const params = { name: 'John Doe', email: 'john@example.com', notes: 'invalid' as any };
            const result = RazorpayApiValidator.validateCreateCustomerParams(params);

            expect(result.isValid).toBe(true);
            expect(result.warnings).toHaveLength(1);
            expect(result.warnings[0]).toContain('notes should be an object');
            expect(result.correctedParams.notes).toBeUndefined();
        });
    });

    describe('validateListPaymentsParams', () => {
        it('should validate valid payment parameters', () => {
            const params = { count: 25, skip: 5 };
            const result = RazorpayApiValidator.validateListPaymentsParams(params);

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
            expect(result.warnings).toHaveLength(0);
            expect(result.correctedParams).toEqual(params);
        });

        it('should correct count parameter when it exceeds maximum', () => {
            const params = { count: 500, skip: 0 };
            const result = RazorpayApiValidator.validateListPaymentsParams(params);

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
            expect(result.warnings).toHaveLength(1);
            expect(result.warnings[0]).toContain('count 500 exceeds maximum limit');
            expect(result.correctedParams.count).toBe(RAZORPAY_API_LIMITS.listPayments.maxCount);
        });
    });

    describe('validateGenericParams', () => {
        it('should validate required fields', () => {
            const params = { name: 'test' };
            const rules = { required: ['name', 'email'] };
            const result = RazorpayApiValidator.validateGenericParams(params, rules);

            expect(result.isValid).toBe(false);
            expect(result.errors).toHaveLength(1);
            expect(result.errors[0]).toContain('email is required');
        });

        it('should apply numeric limits', () => {
            const params = { count: 200, skip: -5 };
            const rules = {
                limits: {
                    count: { max: 100, type: 'number' },
                    skip: { min: 0, type: 'number' }
                }
            };
            const result = RazorpayApiValidator.validateGenericParams(params, rules);

            expect(result.isValid).toBe(true);
            expect(result.warnings).toHaveLength(2);
            expect(result.correctedParams.count).toBe(100);
            expect(result.correctedParams.skip).toBe(0);
        });

        it('should validate field types', () => {
            const params = { count: 'invalid' };
            const rules = {
                limits: {
                    count: { type: 'number' }
                }
            };
            const result = RazorpayApiValidator.validateGenericParams(params, rules);

            expect(result.isValid).toBe(false);
            expect(result.errors).toHaveLength(1);
            expect(result.errors[0]).toContain('count must be of type number');
        });
    });

    describe('validateCreateOrderParams', () => {
        it('should validate valid order parameters', () => {
            const params = {
                amount: 1000,
                currency: 'INR',
                receipt: 'order_123',
                notes: { key: 'value' }
            };
            const result = RazorpayApiValidator.validateCreateOrderParams(params);

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
            expect(result.correctedParams).toEqual(params);
        });

        it('should handle invalid amount parameter', () => {
            const params = { amount: -100, currency: 'INR' };
            const result = RazorpayApiValidator.validateCreateOrderParams(params);

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('amount must be a positive number');
        });

        it('should handle missing currency parameter', () => {
            const params = { amount: 1000, currency: '' };
            const result = RazorpayApiValidator.validateCreateOrderParams(params);

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('currency is required and must be a string');
        });
    });

    describe('validateCreateSubscriptionParams', () => {
        it('should validate valid subscription parameters', () => {
            const params = {
                plan_id: 'plan_123',
                customer_notify: true,
                quantity: 1,
                total_count: 12
            };
            const result = RazorpayApiValidator.validateCreateSubscriptionParams(params);

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should handle missing required fields', () => {
            const params = {
                plan_id: '',
                customer_notify: 'true' as any,
                total_count: -1
            };
            const result = RazorpayApiValidator.validateCreateSubscriptionParams(params);

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('plan_id is required and must be a string');
            expect(result.errors).toContain('customer_notify must be a boolean');
            expect(result.errors).toContain('total_count must be a positive number');
        });
    });

    describe('validateCreatePlanParams', () => {
        it('should validate valid plan parameters', () => {
            const params = {
                period: 'monthly',
                interval: 1,
                item: {
                    name: 'Test Plan',
                    amount: 1000,
                    currency: 'INR',
                    description: 'Test description'
                }
            };
            const result = RazorpayApiValidator.validateCreatePlanParams(params);

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should handle invalid period parameter', () => {
            const params = {
                period: 'invalid',
                interval: 1,
                item: {
                    name: 'Test Plan',
                    amount: 1000,
                    currency: 'INR'
                }
            };
            const result = RazorpayApiValidator.validateCreatePlanParams(params);

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('period must be one of: daily, weekly, monthly, yearly');
        });

        it('should handle invalid item parameters', () => {
            const params = {
                period: 'monthly',
                interval: 1,
                item: {
                    name: '',
                    amount: -100,
                    currency: ''
                }
            };
            const result = RazorpayApiValidator.validateCreatePlanParams(params);

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('item.name is required and must be a string');
            expect(result.errors).toContain('item.amount must be a positive number');
            expect(result.errors).toContain('item.currency is required and must be a string');
        });
    });

    describe('RAZORPAY_API_LIMITS', () => {
        it('should have correct limits defined', () => {
            expect(RAZORPAY_API_LIMITS.listCustomers.maxCount).toBe(100);
            expect(RAZORPAY_API_LIMITS.listCustomers.minSkip).toBe(0);
            expect(RAZORPAY_API_LIMITS.listPayments.maxCount).toBe(100);
            expect(RAZORPAY_API_LIMITS.listPayments.minSkip).toBe(0);
            expect(RAZORPAY_API_LIMITS.listSubscriptions.maxCount).toBe(100);
            expect(RAZORPAY_API_LIMITS.listSubscriptions.minSkip).toBe(0);
        });
    });
});