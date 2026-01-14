/**
 * DashboardAnalyticsService
 * 
 * Provides financial analytics and calculations for gym dashboards.
 * Uses FinancialCalculationService to ensure consistency across all financial data.
 * 
 * Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 16.1, 16.2, 16.3, 16.4, 16.5, 16.8, 16.9
 */

import { PrismaClient } from '@/lib/prisma/generated/client';
import { FinancialCalculationService } from '../financial/FinancialCalculationService';

/**
 * Dashboard financial metrics
 * 
 * - totalRevenue: All-time captured revenue minus refunds (from all subscriptions regardless of status)
 * - totalOutstanding: Sum of unpaid amounts across all subscriptions
 * - totalDiscounts: Sum of all discounts given
 * - paymentCollectionRate: Percentage of expected revenue that was collected
 * - averageRevenuePerMember: Average revenue per subscription
 */
export interface DashboardFinancials {
    totalRevenue: number;
    totalOutstanding: number;
    totalDiscounts: number;
    paymentCollectionRate: number;
    averageRevenuePerMember: number;
}

/**
 * Monthly discount tracking metrics
 * Requirement: 15.6
 */
export interface MonthlyDiscountMetrics {
    month: string; // Format: YYYY-MM
    totalDiscounts: number;
    discountCount: number;
    averageDiscount: number;
    discountsByType: {
        percentage: { count: number; amount: number };
        fixed: { count: number; amount: number };
    };
}

/**
 * DashboardAnalyticsService
 * 
 * Calculates comprehensive financial analytics for gym dashboards.
 * All calculations use FinancialCalculationService for consistency.
 */
export class DashboardAnalyticsService {
    private financialService: FinancialCalculationService;

    constructor(
        private prisma: PrismaClient
    ) {
        this.financialService = new FinancialCalculationService();
    }

    /**
     * Calculates dashboard financials for a gym
     * 
     * Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 16.1, 16.2, 16.3, 16.4, 16.5, 16.8, 16.9
     * 
     * @param gymId - The gym ID to calculate financials for
     * @returns Dashboard financial metrics
     */
    async calculateDashboardFinancials(gymId: string): Promise<DashboardFinancials> {
        // Fetch ALL subscriptions with payments for accurate total revenue calculation (Requirement 16.1, 16.2)
        // Note: Removed status filter to include revenue from all subscriptions (expired, cancelled, etc.)
        const subscriptions = await this.prisma.gymSubscription.findMany({
            where: {
                plan: {
                    gymId
                }
                // No status filter - include ALL subscriptions for accurate total revenue
            },
            include: {
                plan: true,
                payments: {
                    where: {
                        status: { in: ['CAPTURED', 'REFUNDED'] }, // Include both captured and refunded (Requirement 12.1, 12.2)
                        planScope: 'GYM', // Filter by GYM scope (Requirement 12.3)
                        gymSubscriptionId: { not: null } // Only payments with valid subscription (exclude orphaned/test payments)
                    }
                }
            }
        });

        let totalRevenue = 0;
        let totalOutstanding = 0;
        let totalDiscounts = 0;
        let totalExpected = 0;

        // Calculate financials for each subscription (Requirement 16.1, 16.2)
        for (const sub of subscriptions) {
            // Use FinancialCalculationService for all calculations (Requirement 16.1, 16.2)
            const financials = this.financialService.calculateFinancials({
                planPrice: sub.plan.price,
                payments: sub.payments
            });

            // Calculate revenue from captured payments (Requirement 12.1)
            const capturedPayments = sub.payments.filter(p => p.status === 'CAPTURED');
            const capturedRevenue = capturedPayments.reduce((sum, p) => {
                return sum + (p.finalAmount ?? p.amount);
            }, 0);

            // Subtract refunded payments from revenue (Requirement 12.2)
            const refundedPayments = sub.payments.filter(p => p.status === 'REFUNDED');
            const refundedAmount = refundedPayments.reduce((sum, p) => {
                return sum + (p.finalAmount ?? p.amount);
            }, 0);

            // Add to total revenue (captured - refunded) (Requirement 12.1, 12.2)
            totalRevenue += (capturedRevenue - refundedAmount);

            // Add outstanding amount using FinancialCalculationService (Requirement 16.2, 16.4)
            totalOutstanding += financials.outstandingAmount;

            // Add total discounts (Requirement 12.4, 16.5)
            totalDiscounts += financials.totalDiscounts;

            // Add expected amount (plan price) for collection rate calculation (Requirement 16.8)
            totalExpected += sub.plan.price;
        }

        // Calculate payment collection rate (Requirement 16.8)
        // Formula: (total_paid / total_expected) × 100
        const paymentCollectionRate = totalExpected > 0
            ? (totalRevenue / totalExpected) * 100
            : 0;

        // Calculate average revenue per member (Requirement 16.9)
        const averageRevenuePerMember = subscriptions.length > 0
            ? totalRevenue / subscriptions.length
            : 0;

        return {
            totalRevenue,
            totalOutstanding,
            totalDiscounts,
            paymentCollectionRate,
            averageRevenuePerMember
        };
    }

    /**
     * Tracks total discounts given per month for reporting
     * 
     * Requirement: 15.6
     * 
     * @param gymId - The gym ID to track discounts for
     * @param startDate - Start date for tracking (optional, defaults to 6 months ago)
     * @param endDate - End date for tracking (optional, defaults to now)
     * @returns Monthly discount metrics
     */
    async getMonthlyDiscountMetrics(
        gymId: string,
        startDate?: Date,
        endDate?: Date
    ): Promise<MonthlyDiscountMetrics[]> {
        // Default to last 6 months if not specified
        const end = endDate || new Date();
        const start = startDate || new Date(end.getFullYear(), end.getMonth() - 6, 1);

        // Fetch all payments with discounts in the date range
        const paymentsWithDiscounts = await this.prisma.payment.findMany({
            where: {
                gymId,
                planScope: 'GYM',
                status: 'CAPTURED',
                discountAmount: { gt: 0 },
                createdAt: {
                    gte: start,
                    lte: end
                }
            },
            select: {
                discountAmount: true,
                discountType: true,
                createdAt: true
            }
        });

        // Group payments by month
        const monthlyData = new Map<string, {
            totalDiscounts: number;
            discountCount: number;
            percentageDiscounts: { count: number; amount: number };
            fixedDiscounts: { count: number; amount: number };
        }>();

        for (const payment of paymentsWithDiscounts) {
            const monthKey = `${payment.createdAt.getFullYear()}-${String(payment.createdAt.getMonth() + 1).padStart(2, '0')}`;

            if (!monthlyData.has(monthKey)) {
                monthlyData.set(monthKey, {
                    totalDiscounts: 0,
                    discountCount: 0,
                    percentageDiscounts: { count: 0, amount: 0 },
                    fixedDiscounts: { count: 0, amount: 0 }
                });
            }

            const data = monthlyData.get(monthKey)!;
            const discountAmount = payment.discountAmount || 0;

            data.totalDiscounts += discountAmount;
            data.discountCount += 1;

            if (payment.discountType === 'PERCENTAGE') {
                data.percentageDiscounts.count += 1;
                data.percentageDiscounts.amount += discountAmount;
            } else if (payment.discountType === 'FIXED_AMOUNT') {
                data.fixedDiscounts.count += 1;
                data.fixedDiscounts.amount += discountAmount;
            }
        }

        // Convert to array and sort by month
        const metrics: MonthlyDiscountMetrics[] = Array.from(monthlyData.entries())
            .map(([month, data]) => ({
                month,
                totalDiscounts: data.totalDiscounts,
                discountCount: data.discountCount,
                averageDiscount: data.discountCount > 0 ? data.totalDiscounts / data.discountCount : 0,
                discountsByType: {
                    percentage: data.percentageDiscounts,
                    fixed: data.fixedDiscounts
                }
            }))
            .sort((a, b) => a.month.localeCompare(b.month));

        return metrics;
    }
}
