/**
 * ReconciliationService
 * 
 * Provides financial reconciliation functionality to identify and report
 * discrepancies between calculated and stored financial values.
 * 
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7
 */

import { PrismaClient } from '@/lib/prisma/generated/client';
import { FinancialCalculationService } from './FinancialCalculationService';

/**
 * Reconciliation report for a single subscription
 */
export interface ReconciliationReport {
    subscriptionId: string;
    memberName: string;
    planPrice: number;
    totalPaid: number;
    outstandingAmount: number;
    paymentCount: number;
    lastPaymentDate: Date | null;
}

/**
 * ReconciliationService
 * 
 * Generates financial reconciliation reports for gym subscriptions.
 * Uses FinancialCalculationService to ensure consistent calculations.
 */
export class ReconciliationService {
    private financialService: FinancialCalculationService;

    constructor(
        private prisma: PrismaClient
    ) {
        this.financialService = new FinancialCalculationService();
    }

    /**
     * Generates reconciliation report for a gym
     * 
     * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7
     * 
     * @param gymId - The gym ID to generate report for
     * @returns Array of reconciliation reports for all subscriptions
     */
    async generateReport(gymId: string): Promise<ReconciliationReport[]> {
        // Fetch all subscriptions for the gym with related data (Requirement 4.1, 4.2)
        const subscriptions = await this.prisma.gymSubscription.findMany({
            where: {
                plan: { gymId }
            },
            include: {
                plan: true,
                memberProfile: {
                    include: { user: true }
                },
                payments: {
                    where: { status: 'CAPTURED' }
                }
            }
        });

        // Generate report for each subscription (Requirement 4.5)
        return subscriptions.map(sub => {
            // Use FinancialCalculationService for all calculations (Requirement 4.2, 4.3)
            const financials = this.financialService.calculateFinancials({
                planPrice: sub.plan.price,
                payments: sub.payments
            });

            // Return report with all required fields (Requirement 4.5)
            return {
                subscriptionId: sub.id,
                memberName: sub.memberProfile.user.name || 'Unknown',
                planPrice: sub.plan.price,
                totalPaid: financials.totalPaid,
                outstandingAmount: financials.outstandingAmount,
                paymentCount: sub.payments.length,
                lastPaymentDate: sub.lastPaymentDate
            };
        });
    }
}
