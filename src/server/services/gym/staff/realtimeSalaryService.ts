/**
 * Real-time Salary Service
 * Wraps the existing salary service with real-time synchronization capabilities
 */

import { SalaryRealtimeManager } from '@/lib/realtime-salary';
import { ServiceContext } from '@/types/service';
import { PayrollRecord } from '../../../../types';
import {
    SalaryOverview,
    SalaryStats,
    StaffBenefits,
    staffSalaryService
} from './staffSalaryService';

const realtimeManager = SalaryRealtimeManager.getInstance();

/**
 * Enhanced salary overview with real-time synchronization
 */
export async function getStaffSalaryOverviewWithRealtime(
    ctx: ServiceContext,
    staffId: string,
    gymId: string
): Promise<SalaryOverview> {
    // Get salary overview from base service
    const overview = await staffSalaryService.getStaffSalaryOverview(ctx, staffId, gymId);

    // No real-time event needed for read operations
    return overview;
}

/**
 * Enhanced payroll history with real-time synchronization
 */
export async function getStaffPayrollHistoryWithRealtime(
    ctx: ServiceContext,
    staffId: string,
    gymId: string,
    filters?: any,
    pagination?: any
): Promise<{ records: PayrollRecord[]; totalCount: number; hasMore: boolean }> {
    // Get payroll history from base service
    const history = await staffSalaryService.getStaffPayrollHistory(ctx, staffId, gymId, filters, pagination);

    // Transform response to match expected interface
    const limit = pagination?.limit || 50;
    const offset = pagination?.offset || 0;
    const hasMore = (offset + history.records.length) < history.total;

    return {
        records: history.records,
        totalCount: history.total,
        hasMore
    };
}

/**
 * Enhanced benefits retrieval with real-time synchronization
 */
export async function getStaffBenefitsWithRealtime(
    ctx: ServiceContext,
    staffId: string,
    gymId: string
): Promise<StaffBenefits> {
    // Get benefits from base service
    const benefits = await staffSalaryService.getStaffBenefits(ctx, staffId, gymId);

    // No real-time event needed for read operations
    return benefits;
}

/**
 * Enhanced salary stats with real-time synchronization
 */
export async function getStaffSalaryStatsWithRealtime(
    ctx: ServiceContext,
    staffId: string,
    gymId: string,
    period: 'month' | 'quarter' | 'year'
): Promise<SalaryStats> {
    // Convert string period to TimePeriod object
    const timePeriod = convertPeriodToTimePeriod(period);

    // Get stats from base service
    const stats = await staffSalaryService.getStaffSalaryStats(ctx, staffId, gymId, timePeriod);

    // No real-time event needed for read operations
    return stats;
}

/**
 * Convert period string to TimePeriod object
 */
function convertPeriodToTimePeriod(period: 'month' | 'quarter' | 'year'): { start: Date; end: Date } {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    switch (period) {
        case 'month':
            return {
                start: new Date(currentYear, currentMonth, 1),
                end: new Date(currentYear, currentMonth + 1, 0)
            };
        case 'quarter':
            const quarterStartMonth = Math.floor(currentMonth / 3) * 3;
            return {
                start: new Date(currentYear, quarterStartMonth, 1),
                end: new Date(currentYear, quarterStartMonth + 3, 0)
            };
        case 'year':
            return {
                start: new Date(currentYear, 0, 1),
                end: new Date(currentYear, 11, 31)
            };
        default:
            // Default to current month
            return {
                start: new Date(currentYear, currentMonth, 1),
                end: new Date(currentYear, currentMonth + 1, 0)
            };
    }
}

/**
 * Trigger employment details update with real-time sync
 */
export async function updateEmploymentDetailsWithRealtime(
    ctx: ServiceContext,
    staffId: string,
    gymId: string,
    updates: {
        baseSalary?: number;
        salaryType?: string;
        benefitTags?: string[];
        employmentBenefits?: any;
    }
): Promise<void> {
    // Get staff name for real-time event
    const staffProfile = await ctx.prisma.staffProfile.findUnique({
        where: { id: staffId },
        include: {
            user: {
                select: { name: true }
            }
        }
    });

    // Update employment details in database
    await ctx.prisma.staffProfile.update({
        where: { id: staffId },
        data: {
            ...(updates.baseSalary && { baseSalary: updates.baseSalary }),
            ...(updates.salaryType && { salaryType: updates.salaryType }),
            ...(updates.benefitTags && { benefitTags: updates.benefitTags }),
            ...(updates.employmentBenefits && { employmentBenefits: updates.employmentBenefits }),
        }
    });

    // Trigger real-time update for employment details
    if (updates.baseSalary || updates.salaryType) {
        await realtimeManager.handleEmploymentDetailsUpdate(staffId, gymId, {
            baseSalary: updates.baseSalary,
            salaryType: updates.salaryType,
            staffName: staffProfile?.user.name || 'Unknown Staff'
        });
    }

    // Trigger real-time update for benefits
    if (updates.benefitTags || updates.employmentBenefits) {
        await realtimeManager.handleBenefitsUpdate(staffId, gymId, {
            updateType: updates.benefitTags ? 'BENEFIT_TAGS' : 'EMPLOYMENT_BENEFITS',
            changes: {
                benefitTags: updates.benefitTags,
                employmentBenefits: updates.employmentBenefits,
            },
            staffName: staffProfile?.user.name || 'Unknown Staff'
        });
    }
}/**
 *
 Trigger payroll calculation with real-time sync
 */
export async function calculatePayrollWithRealtime(
    ctx: ServiceContext,
    staffId: string,
    gymId: string,
    payPeriod: { start: Date; end: Date }
): Promise<string> {
    // Get staff name for real-time event
    const staffProfile = await ctx.prisma.staffProfile.findUnique({
        where: { id: staffId },
        include: {
            user: {
                select: { name: true }
            }
        }
    });

    // TODO: Implement payroll calculation logic
    // This would integrate with existing payroll calculation logic
    // For now, return a placeholder ID
    const payrollId = `payroll_${Date.now()}`;

    // Get updated salary overview to get current totals
    const overview = await staffSalaryService.getStaffSalaryOverview(ctx, staffId, gymId);

    // Trigger real-time update
    await realtimeManager.handlePayrollCalculated(staffId, gymId, {
        payrollId,
        yearToDateEarnings: overview.yearToDateEarnings.total,
        bonuses: overview.bonusesAndIncentives.total,
        deductions: overview.deductions.total,
        payPeriod,
        staffName: 'Staff Member' // TODO: Get actual staff name
    });

    return payrollId;
}

/**
 * Approve payroll with real-time sync
 */
export async function approvePayrollWithRealtime(
    ctx: ServiceContext,
    payrollId: string,
    staffId: string,
    gymId: string
): Promise<void> {
    // Get staff name for real-time event
    const staffProfile = await ctx.prisma.staffProfile.findUnique({
        where: { id: staffId },
        include: {
            user: {
                select: { name: true }
            }
        }
    });

    // TODO: Implement payroll approval logic
    // This would integrate with existing payroll system

    // Trigger real-time update
    await realtimeManager.handlePayrollApproved(staffId, gymId, {
        payrollId,
        payPeriod: {
            start: new Date(),
            end: new Date()
        },
        staffName: 'Staff Member' // TODO: Get actual staff name
    });
}

/**
 * Apply manual salary adjustment with real-time sync
 */
export async function applyManualAdjustmentWithRealtime(
    ctx: ServiceContext,
    staffId: string,
    gymId: string,
    adjustment: {
        type: 'BONUS' | 'DEDUCTION' | 'SALARY_CHANGE';
        amount: number;
        reason?: string;
    }
): Promise<void> {
    // Get staff name for real-time event
    const staffProfile = await ctx.prisma.staffProfile.findUnique({
        where: { id: staffId },
        include: {
            user: {
                select: { name: true }
            }
        }
    });

    // TODO: Implement salary adjustment logic
    // This would integrate with existing payroll adjustment system

    // Trigger real-time update
    await realtimeManager.handleManualAdjustment(staffId, gymId, {
        adjustmentType: adjustment.type,
        amount: adjustment.amount,
        reason: adjustment.reason,
        staffName: staffProfile?.user.name || 'Unknown Staff'
    });
}

/**
 * Update deduction policies with real-time sync
 */
export async function updateDeductionPoliciesWithRealtime(
    ctx: ServiceContext,
    staffId: string,
    gymId: string,
    deductionPolicies: any[]
): Promise<void> {
    // Get staff name for real-time event
    const staffProfile = await ctx.prisma.staffProfile.findUnique({
        where: { id: staffId },
        include: {
            user: {
                select: { name: true }
            }
        }
    });

    // Update deduction policies (this would integrate with existing deduction policy logic)
    // Implementation depends on how deduction policies are stored

    // Trigger real-time update
    await realtimeManager.handleBenefitsUpdate(staffId, gymId, {
        updateType: 'DEDUCTION_POLICIES',
        changes: {
            deductionPolicies
        },
        staffName: staffProfile?.user.name || 'Unknown Staff'
    });
}

/**
 * Trigger manual sync for all clients in a gym
 */
export async function triggerSalarySync(
    ctx: ServiceContext,
    gymId: string,
    staffId?: string,
    lastSyncTimestamp?: Date
): Promise<void> {
    await realtimeManager.requestSync(gymId, staffId, lastSyncTimestamp);
}

/**
 * Get salary updates since a timestamp
 */
export async function getSalaryUpdatesSince(
    ctx: ServiceContext,
    gymId: string,
    staffId?: string,
    since?: Date
): Promise<{
    updates: any[];
    syncTimestamp: Date;
    hasMore: boolean;
}> {
    const whereClause: any = {
        gymId,
    };

    if (staffId) {
        whereClause.staffId = staffId;
    }

    if (since) {
        whereClause.updatedAt = {
            gt: since
        };
    }

    // Get payroll record updates
    // TODO: Implement payroll updates retrieval
    // This would query actual payroll records from the database
    const payrollUpdates: any[] = [];

    // Get employment detail updates
    const employmentUpdates = await ctx.prisma.staffProfile.findMany({
        where: {
            ...(staffId && { id: staffId }),
            updatedAt: since ? { gt: since } : undefined
        },
        include: {
            user: {
                select: {
                    name: true
                }
            }
        },
        orderBy: {
            updatedAt: 'desc'
        },
        take: 50
    });

    const allUpdates = [
        ...payrollUpdates.map(record => ({
            type: 'PAYROLL_UPDATE',
            data: record,
            timestamp: record.updatedAt
        })),
        ...employmentUpdates.map(profile => ({
            type: 'EMPLOYMENT_UPDATE',
            data: profile,
            timestamp: profile.updatedAt
        }))
    ].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    return {
        updates: allUpdates.slice(0, 100),
        syncTimestamp: new Date(),
        hasMore: allUpdates.length === 100
    };
}
