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
 */
export interface DashboardFinancials {
    totalRevenue: number;
    totalOutstanding: number;
    totalDiscounts: number;
    paymentCollectionRate: number;
    averageRevenuePerMember: number;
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
        // Fetch all active and inactive subscriptions with payments (Requirement 16.1, 16.2)
        const subscriptions = await this.prisma.gymSubscription.findMany({
            where: {
                plan: {
                    gymId
                },
                status: { in: ['ACTIVE', 'INACTIVE'] }
            },
            include: {
                plan: true,
                payments: {
                    where: {
                        status: { in: ['CAPTURED', 'REFUNDED'] }, // Include both captured and refunded (Requirement 12.1, 12.2)
                        planScope: 'GYM' // Filter by GYM scope (Requirement 12.3)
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
}
