import { PlatformPlanStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import z from 'zod';

// Import the schema from the router file
// Note: We'll recreate the schema here for testing since it's not exported
const createPlatformPlanSchema = z.object({
    name: z.string()
        .min(3, "Plan name must be at least 3 characters long")
        .max(100, "Plan name cannot exceed 100 characters")
        .trim()
        .refine(val => val.length > 0, "Plan name is required"),
    description: z.string()
        .min(10, "Description must be at least 10 characters long")
        .max(500, "Description cannot exceed 500 characters")
        .optional(),
    price: z.number()
        .positive("Price must be a positive number")
        .multipleOf(0.01, "Price can have at most 2 decimal places")
        .max(999999.99, "Price cannot exceed 999,999.99")
        .refine(val => !isNaN(val), "Price must be a valid number"),
    duration: z.number()
        .int("Duration must be a whole number")
        .min(1, "Duration must be at least 1 day")
        .max(3650, "Duration cannot exceed 10 years (3650 days)"),
    trialDuration: z.number()
        .int("Trial duration must be a whole number")
        .min(0, "Trial duration cannot be negative")
        .max(365, "Trial duration cannot exceed 365 days")
        .default(0),
    gymLimit: z.number()
        .int("Gym limit must be a whole number")
        .min(1, "Gym limit must be at least 1")
        .max(10000, "Gym limit cannot exceed 10,000"),
    features: z.array(z.string().min(1, "Feature cannot be empty"))
        .default([])
        .refine(features => features.length <= 50, "Cannot have more than 50 features"),
    status: z.nativeEnum(PlatformPlanStatus, {
        errorMap: () => ({ message: "Status must be either ACTIVE or INACTIVE" })
    }).default(PlatformPlanStatus.ACTIVE),
});

describe('createPlatformPlan tRPC Input Schema Validation', () => {
    describe('Updated zod schema validation for all new fields', () => {
        it('should validate successfully with all valid fields', () => {
            const validInput = {
                name: 'Premium Plan',
                description: 'A comprehensive premium plan with all features',
                price: 149.99,
                duration: 30,
                trialDuration: 14,
                gymLimit: 10,
                features: ['Advanced Analytics', 'Priority Support'],
                status: PlatformPlanStatus.ACTIVE,
            };

            const result = createPlatformPlanSchema.parse(validInput);
            expect(result).toEqual(validInput);
        });

        it('should apply default values for optional fields', () => {
            const minimalInput = {
                name: 'Basic Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            const result = createPlatformPlanSchema.parse(minimalInput);
            expect(result.trialDuration).toBe(0);
            expect(result.features).toEqual([]);
            expect(result.status).toBe(PlatformPlanStatus.ACTIVE);
            expect(result.description).toBeUndefined();
        });

        it('should validate all required fields are present', () => {
            const incompleteInput = {
                name: 'Test Plan',
                price: 99.99,
                // Missing duration and gymLimit
            };

            expect(() => createPlatformPlanSchema.parse(incompleteInput)).toThrow();
        });

        it('should validate trialDuration field correctly', () => {
            const validTrialDurations = [0, 7, 14, 30, 365];

            validTrialDurations.forEach(trialDuration => {
                const input = {
                    name: 'Test Plan',
                    price: 99.99,
                    duration: 30,
                    trialDuration,
                    gymLimit: 5,
                };

                const result = createPlatformPlanSchema.parse(input);
                expect(result.trialDuration).toBe(trialDuration);
            });
        });

        it('should validate razorpayPlanId is not required in input schema', () => {
            // razorpayPlanId should not be part of input schema as it's generated
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
                razorpayPlanId: 'should_not_be_accepted',
            };

            // This should succeed because razorpayPlanId is not in the schema
            const result = createPlatformPlanSchema.parse(input);
            expect(result).not.toHaveProperty('razorpayPlanId');
        });
    });

    describe('Price validation with positive numbers and decimal places', () => {
        it('should accept valid positive prices', () => {
            const validPrices = [0.01, 1, 99.99, 149.50, 999999.99];

            validPrices.forEach(price => {
                const input = {
                    name: 'Test Plan',
                    price,
                    duration: 30,
                    gymLimit: 5,
                };

                const result = createPlatformPlanSchema.parse(input);
                expect(result.price).toBe(price);
            });
        });

        it('should reject negative prices', () => {
            const input = {
                name: 'Test Plan',
                price: -99.99,
                duration: 30,
                gymLimit: 5,
            };

            expect(() => createPlatformPlanSchema.parse(input)).toThrow('Price must be a positive number');
        });

        it('should reject zero price', () => {
            const input = {
                name: 'Test Plan',
                price: 0,
                duration: 30,
                gymLimit: 5,
            };

            expect(() => createPlatformPlanSchema.parse(input)).toThrow('Price must be a positive number');
        });

        it('should reject prices with more than 2 decimal places', () => {
            const input = {
                name: 'Test Plan',
                price: 99.999,
                duration: 30,
                gymLimit: 5,
            };

            expect(() => createPlatformPlanSchema.parse(input)).toThrow('Price can have at most 2 decimal places');
        });

        it('should reject prices exceeding maximum', () => {
            const input = {
                name: 'Test Plan',
                price: 1000000,
                duration: 30,
                gymLimit: 5,
            };

            expect(() => createPlatformPlanSchema.parse(input)).toThrow('Price cannot exceed 999,999.99');
        });

        it('should reject invalid price values', () => {
            const invalidPrices = [NaN, Infinity, -Infinity];

            invalidPrices.forEach(price => {
                const input = {
                    name: 'Test Plan',
                    price,
                    duration: 30,
                    gymLimit: 5,
                };

                expect(() => createPlatformPlanSchema.parse(input)).toThrow();
            });
        });
    });

    describe('Enum validation for PlatformPlanStatus', () => {
        it('should accept ACTIVE status', () => {
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
                status: PlatformPlanStatus.ACTIVE,
            };

            const result = createPlatformPlanSchema.parse(input);
            expect(result.status).toBe(PlatformPlanStatus.ACTIVE);
        });

        it('should accept INACTIVE status', () => {
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
                status: PlatformPlanStatus.INACTIVE,
            };

            const result = createPlatformPlanSchema.parse(input);
            expect(result.status).toBe(PlatformPlanStatus.INACTIVE);
        });

        it('should reject invalid status values', () => {
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
                status: 'INVALID_STATUS' as any,
            };

            expect(() => createPlatformPlanSchema.parse(input)).toThrow('Status must be either ACTIVE or INACTIVE');
        });

        it('should use ACTIVE as default status', () => {
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            const result = createPlatformPlanSchema.parse(input);
            expect(result.status).toBe(PlatformPlanStatus.ACTIVE);
        });
    });

    describe('TrialDuration validation for non-negative integers', () => {
        it('should accept valid non-negative integers', () => {
            const validTrialDurations = [0, 1, 7, 14, 30, 90, 365];

            validTrialDurations.forEach(trialDuration => {
                const input = {
                    name: 'Test Plan',
                    price: 99.99,
                    duration: 30,
                    trialDuration,
                    gymLimit: 5,
                };

                const result = createPlatformPlanSchema.parse(input);
                expect(result.trialDuration).toBe(trialDuration);
            });
        });

        it('should reject negative trial duration', () => {
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                trialDuration: -5,
                gymLimit: 5,
            };

            expect(() => createPlatformPlanSchema.parse(input)).toThrow('Trial duration cannot be negative');
        });

        it('should reject non-integer trial duration', () => {
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                trialDuration: 7.5,
                gymLimit: 5,
            };

            expect(() => createPlatformPlanSchema.parse(input)).toThrow('Trial duration must be a whole number');
        });

        it('should reject trial duration exceeding maximum', () => {
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                trialDuration: 400,
                gymLimit: 5,
            };

            expect(() => createPlatformPlanSchema.parse(input)).toThrow('Trial duration cannot exceed 365 days');
        });

        it('should use 0 as default trial duration', () => {
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            const result = createPlatformPlanSchema.parse(input);
            expect(result.trialDuration).toBe(0);
        });
    });

    describe('Error responses for invalid inputs', () => {
        it('should provide specific error for invalid name', () => {
            const input = {
                name: 'AB', // Too short
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            try {
                createPlatformPlanSchema.parse(input);
                expect.fail('Should have thrown validation error');
            } catch (error: any) {
                expect(error.issues[0].message).toBe('Plan name must be at least 3 characters long');
            }
        });

        it('should provide specific error for invalid description', () => {
            const input = {
                name: 'Test Plan',
                description: 'Too short', // Less than 10 characters
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            try {
                createPlatformPlanSchema.parse(input);
                expect.fail('Should have thrown validation error');
            } catch (error: any) {
                expect(error.issues[0].message).toBe('Description must be at least 10 characters long');
            }
        });

        it('should provide specific error for invalid duration', () => {
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 0, // Must be at least 1
                gymLimit: 5,
            };

            try {
                createPlatformPlanSchema.parse(input);
                expect.fail('Should have thrown validation error');
            } catch (error: any) {
                expect(error.issues[0].message).toBe('Duration must be at least 1 day');
            }
        });

        it('should provide specific error for invalid gymLimit', () => {
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 0, // Must be at least 1
            };

            try {
                createPlatformPlanSchema.parse(input);
                expect.fail('Should have thrown validation error');
            } catch (error: any) {
                expect(error.issues[0].message).toBe('Gym limit must be at least 1');
            }
        });

        it('should provide specific error for invalid features', () => {
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
                features: ['valid feature', ''], // Empty feature
            };

            try {
                createPlatformPlanSchema.parse(input);
                expect.fail('Should have thrown validation error');
            } catch (error: any) {
                expect(error.issues[0].message).toBe('Feature cannot be empty');
            }
        });

        it('should provide specific error for too many features', () => {
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
                features: Array(51).fill('feature'), // More than 50 features
            };

            try {
                createPlatformPlanSchema.parse(input);
                expect.fail('Should have thrown validation error');
            } catch (error: any) {
                expect(error.issues[0].message).toBe('Cannot have more than 50 features');
            }
        });

        it('should handle multiple validation errors', () => {
            const input = {
                name: 'AB', // Too short
                price: -99.99, // Negative
                duration: 0, // Invalid
                gymLimit: 0, // Invalid
                trialDuration: -5, // Negative
            };

            try {
                createPlatformPlanSchema.parse(input);
                expect.fail('Should have thrown validation error');
            } catch (error: any) {
                expect(error.issues.length).toBeGreaterThan(1);
                expect(error.issues.some((issue: any) => issue.message.includes('Plan name must be at least 3 characters'))).toBe(true);
                expect(error.issues.some((issue: any) => issue.message.includes('Price must be a positive number'))).toBe(true);
                expect(error.issues.some((issue: any) => issue.message.includes('Duration must be at least 1 day'))).toBe(true);
                expect(error.issues.some((issue: any) => issue.message.includes('Gym limit must be at least 1'))).toBe(true);
                expect(error.issues.some((issue: any) => issue.message.includes('Trial duration cannot be negative'))).toBe(true);
            }
        });
    });

    describe('Edge cases and boundary values', () => {
        it('should handle minimum valid values', () => {
            const input = {
                name: 'ABC', // Minimum 3 characters
                description: '1234567890', // Minimum 10 characters
                price: 0.01, // Minimum positive price
                duration: 1, // Minimum duration
                trialDuration: 0, // Minimum trial duration
                gymLimit: 1, // Minimum gym limit
                features: [], // Empty array
                status: PlatformPlanStatus.ACTIVE,
            };

            const result = createPlatformPlanSchema.parse(input);
            expect(result).toEqual(input);
        });

        it('should handle maximum valid values', () => {
            const input = {
                name: 'A'.repeat(100), // Maximum 100 characters
                description: 'A'.repeat(500), // Maximum 500 characters
                price: 999999.99, // Maximum price
                duration: 3650, // Maximum duration (10 years)
                trialDuration: 365, // Maximum trial duration
                gymLimit: 10000, // Maximum gym limit
                features: Array(50).fill('feature'), // Maximum 50 features
                status: PlatformPlanStatus.INACTIVE,
            };

            const result = createPlatformPlanSchema.parse(input);
            expect(result).toEqual(input);
        });

        it('should handle string trimming for name', () => {
            const input = {
                name: '  Test Plan  ', // With spaces
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            const result = createPlatformPlanSchema.parse(input);
            expect(result.name).toBe('Test Plan');
        });

        it('should reject empty name after trimming', () => {
            const input = {
                name: '   ', // Only spaces
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            expect(() => createPlatformPlanSchema.parse(input)).toThrow('Plan name is required');
        });
    });
});