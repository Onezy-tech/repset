import { ServiceContext } from "@/server/types/serviceContext";
import { PaymentStatus, PrismaClient } from "@prisma/client";
import { TRPCError } from "@trpc/server";

// Define PaymentType locally until Prisma client is regenerated
type PaymentType = 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'UPI' | 'WALLET' | 'OTHER';

export interface DateRange {
    start: Date;
    end: Date;
}

export interface RevenueAnalytics {
    totalRevenue: number;
    actualRevenue: number;
    plannedRevenue: number;
    discountImpact: number;
    revenueGrowth: number;
    averageTransaction: number;
    totalTransactions: number;
    activeSubscriptions: number;
    monthlyRecurringRevenue: number;
    revenueByPaymentType: PaymentTypeRevenue[];
    monthlyTrend: MonthlyRevenueData[];
}

export interface PaymentTypeRevenue {
    paymentType: PaymentType;
    amount: number;
    count: number;
    percentage: number;
}

export interface MonthlyRevenueData {
    month: string;
    year: number;
    actualRevenue: number;
    plannedRevenue: number;
    discountAmount: number;
    transactionCount: number;
    activeSubscriptions: number;
}

export interface SubscriptionMetrics {
    totalSubscriptions: number;
    activeSubscriptions: number;
    inactiveSubscriptions: number;
    cancelledSubscriptions: number;
    expiredSubscriptions: number;
    subscriptionGrowth: number;
    churnRate: number;
    averageSubscriptionValue: number;
    lifetimeValue: number;
    subscriptionsByPlan: PlanMetrics[];
}

export interface PlanMetrics {
    planId: string;
    planName: string;
    activeCount: number;
    totalRevenue: number;
    averageRevenue: number;
    churnRate: number;
}

export interface FinancialReport {
    reportType: ReportType;
    dateRange: DateRange;
    gymId: string;
    gymName: string;
    generatedAt: Date;
    summary: RevenueAnalytics;
    subscriptionMetrics: SubscriptionMetrics;
    detailedBreakdown: DetailedBreakdown;
}

export interface DetailedBreakdown {
    paymentsByStatus: { status: PaymentStatus; count: number; amount: number }[];
    paymentsByType: PaymentTypeRevenue[];
    subscriptionsByStatus: { status: string; count: number; revenue: number }[];
    topPerformingPlans: PlanMetrics[];
    discountAnalysis: DiscountAnalysis;
}

export interface DiscountAnalysis {
    totalDiscountsGiven: number;
    discountsByType: { type: string; count: number; amount: number }[];
    averageDiscountPercentage: number;
    discountImpactOnRevenue: number;
}

export type ReportType = 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'CUSTOM';
export type ExportFormat = 'JSON' | 'CSV' | 'PDF';

export interface ExportData {
    format: ExportFormat;
    data: any;
    filename: string;
    mimeType: string;
}

export class FinancialReportingService {
    constructor(
        private prisma: PrismaClient,
        private userId: string
    ) { }

    /**
     * Gets comprehensive revenue analytics based on actual payments (not subscription amounts)
     */
    async getActualRevenueAnalytics(gymId: string, dateRange: DateRange): Promise<RevenueAnalytics> {
        // Validate gym access
        await this.validateGymAccess(gymId);

        // Calculate previous period for growth comparison
        const periodDays = Math.ceil((dateRange.end.getTime() - dateRange.start.getTime()) / (1000 * 60 * 60 * 24));
        const previousStart = new Date(dateRange.start.getTime() - (periodDays * 24 * 60 * 60 * 1000));
        const previousEnd = new Date(dateRange.start.getTime() - 1);

        // Get current period payments (actual revenue)
        const currentPayments = await this.prisma.payment.findMany({
            where: {
                gymId,
                planScope: 'GYM',
                status: 'CAPTURED',
                createdAt: {
                    gte: dateRange.start,
                    lte: dateRange.end
                }
            },
            include: {
                gymSubscription: {
                    include: { plan: true }
                }
            }
        });

        // Get previous period payments for growth calculation
        const previousPayments = await this.prisma.payment.findMany({
            where: {
                gymId,
                planScope: 'GYM',
                status: 'CAPTURED',
                createdAt: {
                    gte: previousStart,
                    lte: previousEnd
                }
            }
        });

        // Calculate actual revenue (sum of final amounts after discounts)
        const actualRevenue = currentPayments.reduce((sum, payment) =>
            sum + ((payment as any).finalAmount || payment.amount), 0
        );

        // Calculate planned revenue (sum of original amounts before discounts)
        const plannedRevenue = currentPayments.reduce((sum, payment) =>
            sum + ((payment as any).originalAmount || payment.amount), 0
        );

        // Calculate discount impact
        const discountImpact = currentPayments.reduce((sum, payment) =>
            sum + ((payment as any).discountAmount || 0), 0
        );

        // Calculate previous period revenue for growth
        const previousRevenue = previousPayments.reduce((sum, payment) =>
            sum + ((payment as any).finalAmount || payment.amount), 0
        );

        const revenueGrowth = previousRevenue > 0
            ? ((actualRevenue - previousRevenue) / previousRevenue) * 100
            : 0;

        // Calculate average transaction
        const averageTransaction = currentPayments.length > 0
            ? actualRevenue / currentPayments.length
            : 0;

        // Get active subscriptions count
        const activeSubscriptions = await this.prisma.gymSubscription.count({
            where: {
                plan: { gymId },
                status: 'ACTIVE'
            }
        });

        // Calculate MRR (Monthly Recurring Revenue) based on active subscriptions
        const monthlyRecurringRevenue = await this.calculateMonthlyRecurringRevenue(gymId);

        // Get revenue by payment type
        const revenueByPaymentType = await this.getRevenueByPaymentType(gymId, dateRange);

        // Get monthly trend (last 12 months)
        const monthlyTrend = await this.getMonthlyRevenueTrend(gymId, 12);

        return {
            totalRevenue: actualRevenue,
            actualRevenue,
            plannedRevenue,
            discountImpact,
            revenueGrowth,
            averageTransaction,
            totalTransactions: currentPayments.length,
            activeSubscriptions,
            monthlyRecurringRevenue,
            revenueByPaymentType,
            monthlyTrend
        };
    }

    /**
     * Gets revenue comparison between actual and planned amounts
     */
    async getRevenueComparison(gymId: string): Promise<{ actual: number; planned: number; discountImpact: number }> {
        await this.validateGymAccess(gymId);

        // Get all-time totals
        const payments = await this.prisma.payment.aggregate({
            where: {
                gymId,
                planScope: 'GYM',
                status: 'CAPTURED'
            },
            _sum: {
                amount: true,
                originalAmount: true,
                finalAmount: true,
                discountAmount: true
            }
        });

        const actual = payments._sum.finalAmount || payments._sum.amount || 0;
        const planned = payments._sum.originalAmount || payments._sum.amount || 0;
        const discountImpact = payments._sum.discountAmount || 0;

        return { actual, planned, discountImpact };
    }

    /**
     * Gets comprehensive subscription metrics
     */
    async getSubscriptionMetrics(gymId: string): Promise<SubscriptionMetrics> {
        await this.validateGymAccess(gymId);

        // Get subscription counts by status
        const subscriptionCounts = await this.prisma.gymSubscription.groupBy({
            by: ['status'],
            where: {
                plan: { gymId }
            },
            _count: true
        });

        const statusCounts = subscriptionCounts.reduce((acc, item) => {
            acc[item.status] = item._count;
            return acc;
        }, {} as Record<string, number>);

        const totalSubscriptions = Object.values(statusCounts).reduce((sum, count) => sum + count, 0);
        const activeSubscriptions = statusCounts.ACTIVE || 0;
        const inactiveSubscriptions = statusCounts.INACTIVE || 0;
        const cancelledSubscriptions = statusCounts.CANCELLED || 0;
        const expiredSubscriptions = statusCounts.EXPIRED || 0;

        // Calculate growth (active subscriptions this month vs last month)
        const currentMonth = new Date();
        const lastMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
        const thisMonthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);

        const currentActiveCount = await this.prisma.gymSubscription.count({
            where: {
                plan: { gymId },
                status: 'ACTIVE',
                startDate: { gte: thisMonthStart }
            }
        });

        const previousActiveCount = await this.prisma.gymSubscription.count({
            where: {
                plan: { gymId },
                status: 'ACTIVE',
                startDate: {
                    gte: lastMonth,
                    lt: thisMonthStart
                }
            }
        });

        const subscriptionGrowth = previousActiveCount > 0
            ? ((currentActiveCount - previousActiveCount) / previousActiveCount) * 100
            : 0;

        // Calculate churn rate (cancelled this month / active at start of month)
        const cancelledThisMonth = await this.prisma.gymSubscription.count({
            where: {
                plan: { gymId },
                status: 'CANCELLED',
                cancelledAt: {
                    gte: thisMonthStart,
                    lte: new Date()
                }
            }
        });

        const activeAtMonthStart = await this.prisma.gymSubscription.count({
            where: {
                plan: { gymId },
                status: 'ACTIVE',
                startDate: { lt: thisMonthStart }
            }
        });

        const churnRate = activeAtMonthStart > 0 ? (cancelledThisMonth / activeAtMonthStart) * 100 : 0;

        // Calculate average subscription value and lifetime value
        const subscriptionRevenue = await this.prisma.payment.aggregate({
            where: {
                gymId,
                planScope: 'GYM',
                status: 'CAPTURED',
                gymSubscription: { isNot: null }
            },
            _sum: { finalAmount: true },
            _count: true
        });

        const averageSubscriptionValue = subscriptionRevenue._count > 0
            ? (subscriptionRevenue._sum.finalAmount || 0) / subscriptionRevenue._count
            : 0;

        // Estimate lifetime value (average subscription value * average subscription duration in months)
        const averageDuration = await this.calculateAverageSubscriptionDuration(gymId);
        const lifetimeValue = averageSubscriptionValue * averageDuration;

        // Get metrics by plan
        const subscriptionsByPlan = await this.getSubscriptionMetricsByPlan(gymId);

        return {
            totalSubscriptions,
            activeSubscriptions,
            inactiveSubscriptions,
            cancelledSubscriptions,
            expiredSubscriptions,
            subscriptionGrowth,
            churnRate,
            averageSubscriptionValue,
            lifetimeValue,
            subscriptionsByPlan
        };
    }

    /**
     * Generates a comprehensive financial report
     */
    async generateFinancialReport(gymId: string, reportType: ReportType, customDateRange?: DateRange): Promise<FinancialReport> {
        await this.validateGymAccess(gymId);

        // Determine date range based on report type
        const dateRange = customDateRange || this.getDateRangeForReportType(reportType);

        // Get gym details
        const gym = await this.prisma.gym.findUnique({
            where: { id: gymId },
            select: { name: true }
        });

        if (!gym) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "Gym not found"
            });
        }

        // Generate all report sections
        const [summary, subscriptionMetrics, detailedBreakdown] = await Promise.all([
            this.getActualRevenueAnalytics(gymId, dateRange),
            this.getSubscriptionMetrics(gymId),
            this.getDetailedBreakdown(gymId, dateRange)
        ]);

        return {
            reportType,
            dateRange,
            gymId,
            gymName: gym.name,
            generatedAt: new Date(),
            summary,
            subscriptionMetrics,
            detailedBreakdown
        };
    }

    /**
     * Calculates actual revenue for a specific member (sum of their actual payments)
     */
    async calculateMemberActualRevenue(memberProfileId: string, gymId: string): Promise<number> {
        await this.validateGymAccess(gymId);

        const memberRevenue = await this.prisma.payment.aggregate({
            where: {
                gymId,
                planScope: 'GYM',
                status: 'CAPTURED',
                gymSubscription: {
                    memberProfileId
                }
            },
            _sum: {
                finalAmount: true,
                amount: true
            }
        });

        // Use finalAmount if available (includes discounts), otherwise use amount
        return memberRevenue._sum.finalAmount || memberRevenue._sum.amount || 0;
    }

    /**
     * Exports financial data in specified format
     */
    async exportPaymentData(gymId: string, format: ExportFormat, dateRange?: DateRange): Promise<ExportData> {
        await this.validateGymAccess(gymId);

        const payments = await this.prisma.payment.findMany({
            where: {
                gymId,
                planScope: 'GYM',
                ...(dateRange && {
                    createdAt: {
                        gte: dateRange.start,
                        lte: dateRange.end
                    }
                })
            },
            include: {
                gymSubscription: {
                    include: {
                        plan: true,
                        memberProfile: { include: { user: true } }
                    }
                },
                recordedByAdmin: { include: { user: true } }
            },
            orderBy: { createdAt: 'desc' }
        });

        const filename = `payments_${gymId}_${new Date().toISOString().split('T')[0]}`;

        switch (format) {
            case 'JSON':
                return {
                    format,
                    data: payments,
                    filename: `${filename}.json`,
                    mimeType: 'application/json'
                };

            case 'CSV':
                const csvData = this.convertPaymentsToCSV(payments);
                return {
                    format,
                    data: csvData,
                    filename: `${filename}.csv`,
                    mimeType: 'text/csv'
                };

            case 'PDF':
                // For PDF, return structured data that can be used by a PDF generator
                const pdfData = {
                    title: 'Payment Report',
                    dateRange,
                    payments: payments.map(p => ({
                        receiptNumber: p.receiptNumber,
                        memberName: p.gymSubscription?.memberProfile.user.name || 'N/A',
                        planName: p.gymSubscription?.plan.name || 'N/A',
                        amount: (p as any).finalAmount || p.amount,
                        paymentType: p.paymentType,
                        date: p.createdAt,
                        recordedBy: p.recordedByAdmin?.user.name || 'System'
                    }))
                };
                return {
                    format,
                    data: pdfData,
                    filename: `${filename}.pdf`,
                    mimeType: 'application/pdf'
                };

            default:
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: "Unsupported export format"
                });
        }
    }

    // Private helper methods

    private async validateGymAccess(gymId: string) {
        const userRole = await this.prisma.userRole.findUnique({
            where: {
                userId_gymId: {
                    userId: this.userId,
                    gymId
                }
            }
        });

        if (!userRole || !['ADMIN', 'STAFF'].includes(userRole.role)) {
            throw new TRPCError({
                code: "FORBIDDEN",
                message: "You don't have permission to access this gym's financial data"
            });
        }
    }

    private async calculateMonthlyRecurringRevenue(gymId: string): Promise<number> {
        const activeSubscriptions = await this.prisma.gymSubscription.findMany({
            where: {
                plan: { gymId },
                status: 'ACTIVE'
            },
            include: { plan: true }
        });

        return activeSubscriptions.reduce((sum, subscription) => {
            // Convert plan price to monthly equivalent
            const monthlyPrice = (subscription.plan.price * 30) / subscription.plan.durationDays;
            return sum + monthlyPrice;
        }, 0);
    }

    private async getRevenueByPaymentType(gymId: string, dateRange: DateRange): Promise<PaymentTypeRevenue[]> {
        const paymentsByType = await this.prisma.payment.groupBy({
            by: ['paymentType'],
            where: {
                gymId,
                planScope: 'GYM',
                status: 'CAPTURED',
                createdAt: {
                    gte: dateRange.start,
                    lte: dateRange.end
                }
            },
            _sum: { finalAmount: true, amount: true },
            _count: true
        });

        const totalRevenue = paymentsByType.reduce((sum, item) =>
            sum + (item._sum.finalAmount || item._sum.amount || 0), 0
        );

        return paymentsByType.map(item => ({
            paymentType: item.paymentType,
            amount: item._sum.finalAmount || item._sum.amount || 0,
            count: item._count,
            percentage: totalRevenue > 0 ? ((item._sum.finalAmount || item._sum.amount || 0) / totalRevenue) * 100 : 0
        }));
    }

    private async getMonthlyRevenueTrend(gymId: string, months: number): Promise<MonthlyRevenueData[]> {
        const trend: MonthlyRevenueData[] = [];

        for (let i = months - 1; i >= 0; i--) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
            const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);

            const [payments, activeSubscriptions] = await Promise.all([
                this.prisma.payment.findMany({
                    where: {
                        gymId,
                        planScope: 'GYM',
                        status: 'CAPTURED',
                        createdAt: {
                            gte: monthStart,
                            lte: monthEnd
                        }
                    }
                }),
                this.prisma.gymSubscription.count({
                    where: {
                        plan: { gymId },
                        status: 'ACTIVE',
                        startDate: { lte: monthEnd },
                        OR: [
                            { currentPeriodEnd: null },
                            { currentPeriodEnd: { gte: monthStart } }
                        ]
                    }
                })
            ]);

            const actualRevenue = payments.reduce((sum, p) => sum + ((p as any).finalAmount || p.amount), 0);
            const plannedRevenue = payments.reduce((sum, p) => sum + ((p as any).originalAmount || p.amount), 0);
            const discountAmount = payments.reduce((sum, p) => sum + ((p as any).discountAmount || 0), 0);

            trend.push({
                month: date.toLocaleDateString('en-US', { month: 'short' }),
                year: date.getFullYear(),
                actualRevenue,
                plannedRevenue,
                discountAmount,
                transactionCount: payments.length,
                activeSubscriptions
            });
        }

        return trend;
    }

    private async getSubscriptionMetricsByPlan(gymId: string): Promise<PlanMetrics[]> {
        const plans = await this.prisma.gymPlan.findMany({
            where: { gymId },
            include: {
                subscriptions: {
                    include: {
                        payments: {
                            where: { status: 'CAPTURED' }
                        }
                    }
                }
            }
        });

        return plans.map(plan => {
            const activeCount = plan.subscriptions.filter(s => s.status === 'ACTIVE').length;
            const totalRevenue = plan.subscriptions.reduce((sum, subscription) =>
                sum + subscription.payments.reduce((paySum, payment) =>
                    paySum + ((payment as any).finalAmount || payment.amount), 0
                ), 0
            );
            const averageRevenue = activeCount > 0 ? totalRevenue / activeCount : 0;

            // Calculate churn rate for this plan
            const cancelledCount = plan.subscriptions.filter(s => s.status === 'CANCELLED').length;
            const totalCount = plan.subscriptions.length;
            const churnRate = totalCount > 0 ? (cancelledCount / totalCount) * 100 : 0;

            return {
                planId: plan.id,
                planName: plan.name,
                activeCount,
                totalRevenue,
                averageRevenue,
                churnRate
            };
        });
    }

    private async calculateAverageSubscriptionDuration(gymId: string): Promise<number> {
        const completedSubscriptions = await this.prisma.gymSubscription.findMany({
            where: {
                plan: { gymId },
                status: { in: ['CANCELLED', 'EXPIRED'] },
                startDate: { not: null },
                OR: [
                    { cancelledAt: { not: null } },
                    { currentPeriodEnd: { not: null } }
                ]
            }
        });

        if (completedSubscriptions.length === 0) return 1; // Default to 1 month

        const totalDuration = completedSubscriptions.reduce((sum, subscription) => {
            const endDate = subscription.cancelledAt || subscription.currentPeriodEnd || new Date();
            const durationMs = endDate.getTime() - subscription.startDate.getTime();
            const durationMonths = durationMs / (1000 * 60 * 60 * 24 * 30); // Convert to months
            return sum + durationMonths;
        }, 0);

        return totalDuration / completedSubscriptions.length;
    }

    private async getDetailedBreakdown(gymId: string, dateRange: DateRange): Promise<DetailedBreakdown> {
        // Get payments by status
        const paymentsByStatus = await this.prisma.payment.groupBy({
            by: ['status'],
            where: {
                gymId,
                planScope: 'GYM',
                createdAt: {
                    gte: dateRange.start,
                    lte: dateRange.end
                }
            },
            _sum: { finalAmount: true, amount: true },
            _count: true
        });

        // Get payments by type
        const paymentsByType = await this.getRevenueByPaymentType(gymId, dateRange);

        // Get subscriptions by status
        const subscriptionsByStatus = await this.prisma.gymSubscription.groupBy({
            by: ['status'],
            where: {
                plan: { gymId }
            },
            _count: true
        });

        // Calculate revenue for each subscription status
        const subscriptionStatusWithRevenue = await Promise.all(
            subscriptionsByStatus.map(async (item) => {
                const revenue = await this.prisma.payment.aggregate({
                    where: {
                        gymId,
                        planScope: 'GYM',
                        status: 'CAPTURED',
                        gymSubscription: {
                            status: item.status
                        }
                    },
                    _sum: { finalAmount: true, amount: true }
                });

                return {
                    status: item.status,
                    count: item._count,
                    revenue: revenue._sum.finalAmount || revenue._sum.amount || 0
                };
            })
        );

        // Get top performing plans
        const topPerformingPlans = await this.getSubscriptionMetricsByPlan(gymId);
        topPerformingPlans.sort((a, b) => b.totalRevenue - a.totalRevenue);

        // Get discount analysis
        const discountAnalysis = await this.getDiscountAnalysis(gymId, dateRange);

        return {
            paymentsByStatus: paymentsByStatus.map(item => ({
                status: item.status,
                count: item._count,
                amount: item._sum.finalAmount || item._sum.amount || 0
            })),
            paymentsByType,
            subscriptionsByStatus: subscriptionStatusWithRevenue,
            topPerformingPlans: topPerformingPlans.slice(0, 5), // Top 5 plans
            discountAnalysis
        };
    }

    private async getDiscountAnalysis(gymId: string, dateRange: DateRange): Promise<DiscountAnalysis> {
        const paymentsWithDiscounts = await this.prisma.payment.findMany({
            where: {
                gymId,
                planScope: 'GYM',
                discountAmount: { gt: 0 },
                createdAt: {
                    gte: dateRange.start,
                    lte: dateRange.end
                }
            }
        });

        const totalDiscountsGiven = paymentsWithDiscounts.reduce((sum, p) => sum + (p.discountAmount || 0), 0);

        const discountsByType = paymentsWithDiscounts.reduce((acc, payment) => {
            const type = payment.discountType || 'UNKNOWN';
            if (!acc[type]) {
                acc[type] = { count: 0, amount: 0 };
            }
            acc[type].count++;
            acc[type].amount += payment.discountAmount || 0;
            return acc;
        }, {} as Record<string, { count: number; amount: number }>);

        const discountsByTypeArray = Object.entries(discountsByType).map(([type, data]) => ({
            type,
            count: data.count,
            amount: data.amount
        }));

        // Calculate average discount percentage
        const percentageDiscounts = paymentsWithDiscounts.filter(p => p.discountType === 'PERCENTAGE');
        const averageDiscountPercentage = percentageDiscounts.length > 0
            ? percentageDiscounts.reduce((sum, p) => {
                const originalAmount = (p as any).originalAmount || p.amount;
                const discountPercent = originalAmount > 0 ? (((p as any).discountAmount || 0) / originalAmount) * 100 : 0;
                return sum + discountPercent;
            }, 0) / percentageDiscounts.length
            : 0;

        // Calculate discount impact on revenue
        const totalRevenue = await this.prisma.payment.aggregate({
            where: {
                gymId,
                planScope: 'GYM',
                status: 'CAPTURED',
                createdAt: {
                    gte: dateRange.start,
                    lte: dateRange.end
                }
            },
            _sum: { originalAmount: true, amount: true }
        });

        const plannedRevenue = totalRevenue._sum.originalAmount || totalRevenue._sum.amount || 0;
        const discountImpactOnRevenue = plannedRevenue > 0 ? (totalDiscountsGiven / plannedRevenue) * 100 : 0;

        return {
            totalDiscountsGiven,
            discountsByType: discountsByTypeArray,
            averageDiscountPercentage,
            discountImpactOnRevenue
        };
    }

    private getDateRangeForReportType(reportType: ReportType): DateRange {
        const now = new Date();
        let start: Date;

        switch (reportType) {
            case 'MONTHLY':
                start = new Date(now.getFullYear(), now.getMonth(), 1);
                break;
            case 'QUARTERLY':
                const quarterStart = Math.floor(now.getMonth() / 3) * 3;
                start = new Date(now.getFullYear(), quarterStart, 1);
                break;
            case 'YEARLY':
                start = new Date(now.getFullYear(), 0, 1);
                break;
            default:
                // Default to current month
                start = new Date(now.getFullYear(), now.getMonth(), 1);
        }

        return { start, end: now };
    }

    private convertPaymentsToCSV(payments: any[]): string {
        const headers = [
            'Receipt Number',
            'Member Name',
            'Plan Name',
            'Original Amount',
            'Discount Amount',
            'Final Amount',
            'Payment Type',
            'Date',
            'Recorded By',
            'Notes'
        ];

        const rows = payments.map(payment => [
            payment.receiptNumber || '',
            payment.gymSubscription?.memberProfile.user.name || 'N/A',
            payment.gymSubscription?.plan.name || 'N/A',
            (payment as any).originalAmount || payment.amount,
            (payment as any).discountAmount || 0,
            (payment as any).finalAmount || payment.amount,
            payment.paymentType,
            payment.createdAt.toISOString().split('T')[0],
            payment.recordedByAdmin?.user.name || 'System',
            payment.notes || ''
        ]);

        return [headers, ...rows].map(row =>
            row.map(cell => `"${cell}"`).join(',')
        ).join('\n');
    }
}

/**
 * Factory function to create financial reporting service
 */
export function createFinancialReportingService(ctx: ServiceContext) {
    return new FinancialReportingService(ctx.prisma, ctx.user.id);
}