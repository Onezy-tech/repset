/**
 * FinancialCalculationService
 * 
 * Single source of truth for all financial calculations in the gym management system.
 * This service centralizes financial logic to ensure consistency across the application.
 * 
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3
 */

import { DiscountType, PaymentStatus } from '@/lib/prisma/generated/client';

/**
 * Input for financial calculations
 */
export interface FinancialCalculationInput {
    planPrice: number;
    payments: Array<{
        status: PaymentStatus;
        amount: number;
        finalAmount?: number | null;
        discountAmount?: number | null;
    }>;
}

/**
 * Result of financial calculations
 */
export interface FinancialCalculationResult {
    totalPaid: number;
    totalDiscounts: number;
    outstandingAmount: number;
    isFullyPaid: boolean;
}

/**
 * Input for payment validation
 */
export interface PaymentValidationInput {
    amount: number;
    planPrice: number;
    discount?: {
        type: DiscountType;
        value: number;
    };
}

/**
 * Result of payment validation
 */
export interface PaymentValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
}

/**
 * FinancialCalculationService
 * 
 * Provides centralized financial calculation and validation methods.
 * All financial operations in the system should use this service.
 */
export class FinancialCalculationService {
    /**
     * Calculates financial totals for a subscription
     * This is the authoritative calculation method
     * 
     * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6
     * 
     * @param input - Plan price and payments
     * @returns Financial calculation result
     */
    calculateFinancials(input: FinancialCalculationInput): FinancialCalculationResult {
        // Filter only CAPTURED payments (Requirement 1.4)
        const capturedPayments = input.payments.filter(
            (p) => p.status === PaymentStatus.CAPTURED
        );

        // Calculate total paid (sum of finalAmount, fallback to amount) (Requirement 1.5)
        const totalPaid = capturedPayments.reduce((sum, p) => {
            return sum + (p.finalAmount ?? p.amount);
        }, 0);

        // Calculate total discounts (Requirement 1.6)
        const totalDiscounts = capturedPayments.reduce((sum, p) => {
            return sum + (p.discountAmount ?? 0);
        }, 0);

        // Calculate outstanding amount (Requirement 1.3)
        // Formula: max(0, plan_price - total_paid - total_discounts)
        // Explanation: 
        // - totalPaid is the actual money received (finalAmount after discount)
        // - totalDiscounts is the discount amount given
        // - Together (totalPaid + totalDiscounts) should equal the plan price for full payment
        // Example: Plan ₹2,499, Paid ₹2,000, Discount ₹499 → Outstanding = ₹2,499 - ₹2,000 - ₹499 = ₹0
        const outstandingAmount = Math.max(0, input.planPrice - totalPaid - totalDiscounts);

        // Round to 2 decimal places to avoid floating point precision issues
        const roundedOutstanding = Math.round(outstandingAmount * 100) / 100;

        return {
            totalPaid: Math.round(totalPaid * 100) / 100,
            totalDiscounts: Math.round(totalDiscounts * 100) / 100,
            outstandingAmount: roundedOutstanding,
            isFullyPaid: roundedOutstanding <= 0.01, // Use tolerance-based comparison (within 1 paisa)
        };
    }

    /**
     * Validates payment amount against business rules
     * 
     * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5
     * 
     * @param input - Payment validation input
     * @returns Validation result with errors and warnings
     */
    validatePayment(input: PaymentValidationInput): PaymentValidationResult {
        const errors: string[] = [];
        const warnings: string[] = [];

        // Validate amount is positive (Requirement 2.1, 2.3)
        if (input.amount <= 0) {
            errors.push('Payment amount must be greater than zero');
        }

        // Validate amount doesn't exceed 150% of plan price (Requirement 2.2, 2.4)
        if (input.amount > input.planPrice * 1.5) {
            errors.push('Payment amount exceeds 150% of plan price');
        }

        // Validate discount (Requirement 2.5)
        if (input.discount) {
            const discountAmount = this.calculateDiscountAmount(
                input.amount,
                input.discount
            );

            // Discount cannot exceed payment amount (Requirement 2.5)
            if (discountAmount >= input.amount) {
                errors.push('Discount cannot exceed payment amount');
            }

            // Warning for large discounts (75% threshold)
            if (discountAmount > input.planPrice * 0.75) {
                warnings.push('Discount exceeds 75% of plan price');
            }
        }

        return {
            isValid: errors.length === 0,
            errors,
            warnings,
        };
    }

    /**
     * Calculates discount amount based on type
     * 
     * Requirements: 3.1, 3.2
     * 
     * @param amount - Payment amount
     * @param discount - Discount configuration
     * @returns Calculated discount amount
     */
    calculateDiscountAmount(
        amount: number,
        discount: { type: DiscountType; value: number }
    ): number {
        // Percentage discount (Requirement 3.1)
        if (discount.type === DiscountType.PERCENTAGE) {
            return (amount * discount.value) / 100;
        }

        // Fixed amount discount (Requirement 3.2)
        return discount.value;
    }

    /**
     * Calculates final amount after discount
     * 
     * Requirements: 3.3
     * 
     * @param amount - Original payment amount
     * @param discountAmount - Discount amount to subtract
     * @returns Final amount (always >= 0)
     */
    calculateFinalAmount(amount: number, discountAmount: number): number {
        // Ensure final amount is never negative (Requirement 3.3)
        return Math.max(0, amount - discountAmount);
    }
}
