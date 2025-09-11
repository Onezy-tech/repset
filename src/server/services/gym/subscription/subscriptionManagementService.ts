import { ServiceContext } from "@/server/types/serviceContext";
import { AuditAction, PrismaClient, SubscriptionStatus } from "@prisma/client";
import { TRPCError } from "@trpc/server";

export interface CreateSubscriptionInput {
    memberProfileId: string;
    planId: string;
    startDate?: Date;
    autoRenewal?: boolean;
    gracePeriodDays?: number;
}

export interface UpdateSubscriptionStatusInput {
    subscriptionId: string;
    status: SubscriptionStatus;
    reason?: string;
    suspensionReason?: string;
    cancellationReason?: string;
}

export interface ExtendSubscriptionInput {
    subscriptionId: string;
    extensionDays: number;
    reason?: string;
}

export interface SubscriptionFilters {
    status?: SubscriptionStatus[];
    planId?: string;
    memberProfileId?: string;
    dateRange?: {
        start: Date;
        end: Date;
    };
    search?: string;
}

export interface SubscriptionValidationResult {
    isValid: boolean;
    errors: string[];
}

export class SubscriptionManagementService {
    constructor(
        private prisma: PrismaClient,
        private userId: string
    ) { }

    /**
     * Creates a new subscription for a member
     */
    async createSubscription(input: CreateSubscriptionInput) {
        // Validate member exists and belongs to the gym
        const memberProfile = await this.prisma.memberProfile.findUnique({
            where: { id: input.memberProfileId },
            include: {
                user: true,
                gymSubscriptions: {
                    where: { status: 'ACTIVE' },
                    include: { plan: true }
                }
            }
        });

        if (!memberProfile) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "Member profile not found"
            });
        }

        // Validate plan exists
        const plan = await this.prisma.gymPlan.findUnique({
            where: { id: input.planId },
            include: { gym: true }
        });

        if (!plan) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "Gym plan not found"
            });
        }

        // Check if member already has an active subscription to this gym
        const existingSubscription = memberProfile.gymSubscriptions.find(
            sub => sub.plan.gymId === plan.gymId
        );

        if (existingSubscription) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Member already has an active subscription to this gym"
            });
        }

        // Calculate subscription dates
        const startDate = input.startDate || new Date();
        const currentPeriodEnd = new Date(startDate);
        currentPeriodEnd.setDate(currentPeriodEnd.getDate() + plan.durationDays);

        // Create subscription
        const subscription = await this.prisma.gymSubscription.create({
            data: {
                planId: input.planId,
                memberProfileId: input.memberProfileId,
                startDate,
                currentPeriodEnd,
                status: 'ACTIVE',
                autoRenewal: input.autoRenewal || false,
                gracePeriodDays: input.gracePeriodDays || 0,
                outstandingAmount: plan.price,
                lastStatusChange: new Date(),
                statusChangedBy: this.userId
            },
            include: {
                plan: {
                    include: { gym: true }
                },
                memberProfile: {
                    include: { user: true }
                }
            }
        });

        // Create audit log
        await this.createAuditLog({
            subscriptionId: subscription.id,
            action: 'CREATED',
            newValue: {
                planId: subscription.planId,
                status: subscription.status,
                startDate: subscription.startDate,
                currentPeriodEnd: subscription.currentPeriodEnd
            },
            reason: 'Subscription created'
        });

        return subscription;
    }

    /**
     * Updates subscription status with proper validation and audit logging
     */
    async updateSubscriptionStatus(input: UpdateSubscriptionStatusInput) {
        const subscription = await this.prisma.gymSubscription.findUnique({
            where: { id: input.subscriptionId },
            include: {
                plan: { include: { gym: true } },
                memberProfile: { include: { user: true } }
            }
        });

        if (!subscription) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "Subscription not found"
            });
        }

        // Validate status transition
        const validationResult = this.validateStatusTransition(
            subscription.status,
            input.status
        );

        if (!validationResult.isValid) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: `Invalid status transition: ${validationResult.errors.join(', ')}`
            });
        }

        const oldValue = {
            status: subscription.status,
            suspendedAt: subscription.suspendedAt,
            cancelledAt: subscription.cancelledAt
        };

        // Prepare update data
        const updateData: any = {
            status: input.status,
            lastStatusChange: new Date(),
            statusChangedBy: this.userId,
            statusChangeReason: input.reason
        };

        // Handle status-specific updates
        switch (input.status) {
            case 'INACTIVE':
                updateData.suspendedAt = new Date();
                updateData.suspensionReason = input.suspensionReason;
                break;
            case 'CANCELLED':
                updateData.cancelledAt = new Date();
                updateData.cancellationReason = input.cancellationReason;
                break;
            case 'ACTIVE':
                // Clear suspension/cancellation data when reactivating
                updateData.suspendedAt = null;
                updateData.suspensionReason = null;
                updateData.cancelledAt = null;
                updateData.cancellationReason = null;
                break;
        }

        // Update subscription
        const updatedSubscription = await this.prisma.gymSubscription.update({
            where: { id: input.subscriptionId },
            data: updateData,
            include: {
                plan: { include: { gym: true } },
                memberProfile: { include: { user: true } }
            }
        });

        // Create audit log
        await this.createAuditLog({
            subscriptionId: subscription.id,
            action: 'STATUS_CHANGED',
            oldValue,
            newValue: {
                status: updatedSubscription.status,
                suspendedAt: updatedSubscription.suspendedAt,
                cancelledAt: updatedSubscription.cancelledAt
            },
            reason: input.reason || `Status changed to ${input.status}`
        });

        return updatedSubscription;
    }

    /**
     * Extends a subscription by adding days to the current period end
     */
    async extendSubscription(input: ExtendSubscriptionInput) {
        const subscription = await this.prisma.gymSubscription.findUnique({
            where: { id: input.subscriptionId },
            include: {
                plan: { include: { gym: true } },
                memberProfile: { include: { user: true } }
            }
        });

        if (!subscription) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "Subscription not found"
            });
        }

        if (input.extensionDays <= 0) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Extension days must be positive"
            });
        }

        const oldValue = {
            currentPeriodEnd: subscription.currentPeriodEnd
        };

        // Calculate new end date
        const newEndDate = new Date(subscription.currentPeriodEnd || new Date());
        newEndDate.setDate(newEndDate.getDate() + input.extensionDays);

        // Update subscription
        const updatedSubscription = await this.prisma.gymSubscription.update({
            where: { id: input.subscriptionId },
            data: {
                currentPeriodEnd: newEndDate,
                lastStatusChange: new Date(),
                statusChangedBy: this.userId
            },
            include: {
                plan: { include: { gym: true } },
                memberProfile: { include: { user: true } }
            }
        });

        // Create audit log
        await this.createAuditLog({
            subscriptionId: subscription.id,
            action: 'EXTENDED',
            oldValue,
            newValue: {
                currentPeriodEnd: updatedSubscription.currentPeriodEnd
            },
            reason: input.reason || `Extended by ${input.extensionDays} days`
        });

        return updatedSubscription;
    }

    /**
     * Cancels a subscription with proper reason tracking
     */
    async cancelSubscription(subscriptionId: string, reason: string) {
        return this.updateSubscriptionStatus({
            subscriptionId,
            status: 'CANCELLED',
            cancellationReason: reason,
            reason: `Subscription cancelled: ${reason}`
        });
    }

    /**
     * Suspends a subscription with proper reason tracking
     */
    async suspendSubscription(subscriptionId: string, reason: string) {
        return this.updateSubscriptionStatus({
            subscriptionId,
            status: 'INACTIVE',
            suspensionReason: reason,
            reason: `Subscription suspended: ${reason}`
        });
    }

    /**
     * Gets subscriptions for a gym with filtering and pagination
     */
    async getSubscriptionsByGym(
        gymId: string,
        filters?: SubscriptionFilters,
        pagination?: { page: number; limit: number }
    ) {
        // Build where clause
        const where: any = {
            plan: { gymId }
        };

        if (filters?.status && filters.status.length > 0) {
            where.status = { in: filters.status };
        }

        if (filters?.planId) {
            where.planId = filters.planId;
        }

        if (filters?.memberProfileId) {
            where.memberProfileId = filters.memberProfileId;
        }

        if (filters?.dateRange) {
            where.startDate = {
                gte: filters.dateRange.start,
                lte: filters.dateRange.end
            };
        }

        if (filters?.search) {
            where.OR = [
                {
                    memberProfile: {
                        user: {
                            OR: [
                                { name: { contains: filters.search, mode: "insensitive" } },
                                { email: { contains: filters.search, mode: "insensitive" } }
                            ]
                        }
                    }
                },
                {
                    plan: {
                        name: { contains: filters.search, mode: "insensitive" }
                    }
                }
            ];
        }

        // Get total count
        const totalCount = await this.prisma.gymSubscription.count({ where });

        // Calculate pagination
        const page = pagination?.page || 1;
        const limit = pagination?.limit || 20;
        const skip = (page - 1) * limit;

        // Get subscriptions
        const subscriptions = await this.prisma.gymSubscription.findMany({
            where,
            include: {
                plan: {
                    include: { gym: true }
                },
                memberProfile: {
                    include: { user: true }
                },
                payments: {
                    where: { status: 'CAPTURED' },
                    orderBy: { createdAt: 'desc' }
                }
            },
            orderBy: { createdAt: 'desc' },
            skip,
            take: limit
        });

        return {
            subscriptions,
            pagination: {
                page,
                limit,
                total: totalCount,
                totalPages: Math.ceil(totalCount / limit),
                hasNext: page * limit < totalCount,
                hasPrev: page > 1
            }
        };
    }

    /**
     * Validates subscription business rules
     */
    validateSubscription(subscription: any): SubscriptionValidationResult {
        const errors: string[] = [];

        // Check if subscription is expired
        if (subscription.currentPeriodEnd && new Date() > subscription.currentPeriodEnd) {
            if (subscription.status === 'ACTIVE') {
                errors.push('Subscription is expired but still marked as active');
            }
        }

        // Check outstanding amount
        if (subscription.outstandingAmount > 0 && subscription.status === 'ACTIVE') {
            errors.push('Active subscription has outstanding payment amount');
        }

        // Check for conflicting dates
        if (subscription.suspendedAt && subscription.cancelledAt) {
            errors.push('Subscription cannot be both suspended and cancelled');
        }

        // Check status consistency
        if (subscription.status === 'INACTIVE' && !subscription.suspendedAt) {
            errors.push('Inactive subscription must have suspension date');
        }

        if (subscription.status === 'CANCELLED' && !subscription.cancelledAt) {
            errors.push('Cancelled subscription must have cancellation date');
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    /**
     * Validates status transitions
     */
    private validateStatusTransition(
        currentStatus: SubscriptionStatus,
        newStatus: SubscriptionStatus
    ): SubscriptionValidationResult {
        const errors: string[] = [];

        // Define valid transitions
        const validTransitions: Record<SubscriptionStatus, SubscriptionStatus[]> = {
            ACTIVE: ['INACTIVE', 'CANCELLED', 'EXPIRED'],
            INACTIVE: ['ACTIVE', 'CANCELLED', 'EXPIRED'],
            CANCELLED: [], // Cannot transition from cancelled
            EXPIRED: ['ACTIVE'] // Can reactivate expired subscriptions
        };

        if (!validTransitions[currentStatus]?.includes(newStatus)) {
            errors.push(`Cannot transition from ${currentStatus} to ${newStatus}`);
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    /**
     * Creates an audit log entry
     */
    private async createAuditLog({
        subscriptionId,
        action,
        oldValue,
        newValue,
        reason
    }: {
        subscriptionId: string;
        action: AuditAction;
        oldValue?: any;
        newValue?: any;
        reason?: string;
    }) {
        await this.prisma.subscriptionAuditLog.create({
            data: {
                subscriptionId,
                action,
                oldValue: oldValue ? JSON.stringify(oldValue) : undefined,
                newValue: newValue ? JSON.stringify(newValue) : undefined,
                reason,
                performedBy: this.userId
            }
        });
    }

    /**
     * Manually updates outstanding amount for a subscription
     * Admin only - allows manual override of outstanding amount
     */
    async updateOutstandingAmount(subscriptionId: string, newOutstandingAmount: number, reason?: string) {
        const subscription = await this.prisma.gymSubscription.findUnique({
            where: { id: subscriptionId },
            include: { plan: true }
        });

        if (!subscription) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "Subscription not found"
            });
        }

        if (newOutstandingAmount < 0) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Outstanding amount cannot be negative"
            });
        }

        const oldValue = {
            outstandingAmount: subscription.outstandingAmount,
            totalPaid: subscription.totalPaid
        };

        // Calculate new total paid based on plan price and outstanding amount
        const newTotalPaid = subscription.plan.price - newOutstandingAmount;

        // Determine if status should change
        let newStatus = subscription.status;
        let newPeriodEnd = subscription.currentPeriodEnd;

        if (newOutstandingAmount === 0 && subscription.status !== 'ACTIVE') {
            // Fully paid - activate subscription
            newStatus = 'ACTIVE';
            const baseDate = new Date();
            newPeriodEnd = new Date(baseDate);
            newPeriodEnd.setDate(newPeriodEnd.getDate() + subscription.plan.durationDays);
        } else if (newOutstandingAmount > 0 && subscription.status === 'ACTIVE') {
            // Has outstanding amount - set to inactive
            newStatus = 'INACTIVE';
        }

        // Update subscription
        const updatedSubscription = await this.prisma.gymSubscription.update({
            where: { id: subscriptionId },
            data: {
                outstandingAmount: newOutstandingAmount,
                totalPaid: Math.max(0, newTotalPaid), // Ensure totalPaid is not negative
                status: newStatus,
                currentPeriodEnd: newPeriodEnd,
                lastStatusChange: newStatus !== subscription.status ? new Date() : subscription.lastStatusChange,
                statusChangedBy: newStatus !== subscription.status ? this.userId : subscription.statusChangedBy
            },
            include: {
                plan: { include: { gym: true } },
                memberProfile: { include: { user: true } }
            }
        });

        // Create audit log
        await this.createAuditLog({
            subscriptionId,
            action: 'STATUS_CHANGED',
            oldValue,
            newValue: {
                outstandingAmount: updatedSubscription.outstandingAmount,
                totalPaid: updatedSubscription.totalPaid,
                status: updatedSubscription.status
            },
            reason: reason || 'Manual outstanding amount update'
        });

        return updatedSubscription;
    }

    /**
     * Recalculates subscription totals based on actual payments
     * Fixes any inconsistencies between payments and subscription totals
     */
    async recalculateSubscriptionTotals(subscriptionId: string) {
        return await this.prisma.$transaction(async (tx) => {
            const subscription = await tx.gymSubscription.findUnique({
                where: { id: subscriptionId },
                include: { plan: true }
            });

            if (!subscription) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "Subscription not found"
                });
            }

            // Get all captured payments for this subscription
            const allPayments = await tx.payment.findMany({
                where: {
                    gymSubscriptionId: subscriptionId,
                    status: 'CAPTURED'
                }
            });

            const actualTotalPaid = allPayments.reduce((sum, p) => sum + (p.finalAmount || p.amount), 0);
            const newOutstandingAmount = Math.max(0, subscription.plan.price - actualTotalPaid);

            const oldValue = {
                totalPaid: subscription.totalPaid,
                outstandingAmount: subscription.outstandingAmount,
                status: subscription.status
            };

            // Determine correct status
            let newStatus = subscription.status;
            let newPeriodEnd = subscription.currentPeriodEnd;

            if (actualTotalPaid >= subscription.plan.price) {
                // Fully paid - should be ACTIVE
                if (subscription.status !== 'ACTIVE') {
                    newStatus = 'ACTIVE';
                    const baseDate = new Date();
                    newPeriodEnd = new Date(baseDate);
                    newPeriodEnd.setDate(newPeriodEnd.getDate() + subscription.plan.durationDays);
                }
            } else if (actualTotalPaid > 0) {
                // Partially paid - should be INACTIVE
                if (subscription.status === 'ACTIVE') {
                    newStatus = 'INACTIVE';
                }
            } else {
                // No payments - should be INACTIVE
                newStatus = 'INACTIVE';
            }

            // Update subscription
            const updatedSubscription = await tx.gymSubscription.update({
                where: { id: subscriptionId },
                data: {
                    totalPaid: actualTotalPaid,
                    outstandingAmount: newOutstandingAmount,
                    status: newStatus,
                    currentPeriodEnd: newPeriodEnd,
                    lastStatusChange: newStatus !== subscription.status ? new Date() : subscription.lastStatusChange,
                    statusChangedBy: newStatus !== subscription.status ? this.userId : subscription.statusChangedBy,
                    lastPaymentDate: allPayments.length > 0 ? allPayments[allPayments.length - 1]?.createdAt : subscription.lastPaymentDate
                },
                include: {
                    plan: { include: { gym: true } },
                    memberProfile: { include: { user: true } }
                }
            });

            // Create audit log
            await this.createAuditLog({
                subscriptionId,
                action: 'STATUS_CHANGED',
                oldValue,
                newValue: {
                    totalPaid: updatedSubscription.totalPaid,
                    outstandingAmount: updatedSubscription.outstandingAmount,
                    status: updatedSubscription.status
                },
                reason: `Recalculated from ${allPayments.length} payments totaling ₹${actualTotalPaid}`
            });

            console.log(`Subscription ${subscriptionId} recalculated:`, {
                oldTotalPaid: subscription.totalPaid,
                newTotalPaid: actualTotalPaid,
                oldOutstanding: subscription.outstandingAmount,
                newOutstanding: newOutstandingAmount,
                oldStatus: subscription.status,
                newStatus: updatedSubscription.status,
                planPrice: subscription.plan.price,
                paymentCount: allPayments.length
            });

            return updatedSubscription;
        });
    }

    /**
     * Upgrades/downgrades a subscription to a different plan
     * Automatically calculates price differences and adjusts outstanding amounts
     */
    async upgradeSubscription(subscriptionId: string, newPlanId: string, reason?: string) {
        return await this.prisma.$transaction(async (tx) => {
            const subscription = await tx.gymSubscription.findUnique({
                where: { id: subscriptionId },
                include: {
                    plan: true,
                    memberProfile: { include: { user: true } }
                }
            });

            if (!subscription) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "Subscription not found"
                });
            }

            const newPlan = await tx.gymPlan.findUnique({
                where: { id: newPlanId },
                include: { gym: true }
            });

            if (!newPlan) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "New plan not found"
                });
            }

            if (newPlan.gymId !== subscription.plan.gymId) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: "New plan must belong to the same gym"
                });
            }

            if (newPlan.id === subscription.planId) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: "Cannot upgrade to the same plan"
                });
            }

            const oldValue = {
                planId: subscription.planId,
                planName: subscription.plan.name,
                planPrice: subscription.plan.price,
                totalPaid: subscription.totalPaid,
                outstandingAmount: subscription.outstandingAmount
            };

            // Calculate price difference
            const priceDifference = newPlan.price - subscription.plan.price;
            const isUpgrade = priceDifference > 0;

            // Calculate new outstanding amount
            let newOutstandingAmount: number;
            let newTotalPaid = subscription.totalPaid;

            if (isUpgrade) {
                // Upgrade: Add price difference to outstanding
                newOutstandingAmount = subscription.outstandingAmount + priceDifference;
            } else {
                // Downgrade: Reduce outstanding or add to total paid
                const absoluteDifference = Math.abs(priceDifference);

                if (subscription.outstandingAmount >= absoluteDifference) {
                    // Reduce outstanding amount
                    newOutstandingAmount = subscription.outstandingAmount - absoluteDifference;
                } else {
                    // Outstanding is less than difference, so reduce outstanding to 0 and add excess to total paid
                    const excessAmount = absoluteDifference - subscription.outstandingAmount;
                    newOutstandingAmount = 0;
                    newTotalPaid = subscription.totalPaid + excessAmount;
                }
            }

            // Determine new status based on outstanding amount
            let newStatus = subscription.status;
            let newPeriodEnd = subscription.currentPeriodEnd;

            if (newOutstandingAmount === 0 && subscription.status !== 'ACTIVE') {
                // Fully paid - activate subscription
                newStatus = 'ACTIVE';
                const baseDate = new Date();
                newPeriodEnd = new Date(baseDate);
                newPeriodEnd.setDate(newPeriodEnd.getDate() + newPlan.durationDays);
            } else if (newOutstandingAmount > 0 && subscription.status === 'ACTIVE') {
                // Has outstanding amount - set to inactive
                newStatus = 'INACTIVE';
            }

            // Update subscription
            const updatedSubscription = await tx.gymSubscription.update({
                where: { id: subscriptionId },
                data: {
                    planId: newPlanId,
                    totalPaid: newTotalPaid,
                    outstandingAmount: newOutstandingAmount,
                    status: newStatus,
                    currentPeriodEnd: newPeriodEnd,
                    lastStatusChange: newStatus !== subscription.status ? new Date() : subscription.lastStatusChange,
                    statusChangedBy: newStatus !== subscription.status && this.userId ? this.userId : subscription.statusChangedBy
                },
                include: {
                    plan: { include: { gym: true } },
                    memberProfile: { include: { user: true } }
                }
            });

            // Create audit log
            await this.createAuditLog({
                subscriptionId,
                action: 'STATUS_CHANGED',
                oldValue,
                newValue: {
                    planId: updatedSubscription.planId,
                    planName: updatedSubscription.plan.name,
                    planPrice: updatedSubscription.plan.price,
                    totalPaid: updatedSubscription.totalPaid,
                    outstandingAmount: updatedSubscription.outstandingAmount,
                    priceDifference,
                    isUpgrade,
                    newStatus: updatedSubscription.status
                },
                reason: reason || `Plan ${isUpgrade ? 'upgraded' : 'downgraded'} from ${subscription.plan.name} to ${newPlan.name}`
            });

            console.log(`Subscription ${subscriptionId} ${isUpgrade ? 'upgraded' : 'downgraded'}:`, {
                oldPlan: subscription.plan.name,
                newPlan: newPlan.name,
                oldPrice: subscription.plan.price,
                newPrice: newPlan.price,
                priceDifference,
                oldOutstanding: subscription.outstandingAmount,
                newOutstanding: newOutstandingAmount,
                oldTotalPaid: subscription.totalPaid,
                newTotalPaid,
                oldStatus: subscription.status,
                newStatus: updatedSubscription.status
            });

            return updatedSubscription;
        });
    }

    /**
     * Processes expired subscriptions (for scheduled tasks)
     */
    async processExpiredSubscriptions(gymId: string) {
        const expiredSubscriptions = await this.prisma.gymSubscription.findMany({
            where: {
                plan: { gymId },
                status: 'ACTIVE',
                currentPeriodEnd: {
                    lt: new Date()
                }
            },
            include: {
                plan: true,
                memberProfile: { include: { user: true } }
            }
        });

        const results = [];

        for (const subscription of expiredSubscriptions) {
            try {
                const updated = await this.updateSubscriptionStatus({
                    subscriptionId: subscription.id,
                    status: 'EXPIRED',
                    reason: 'Automatic expiration due to end date reached'
                });
                results.push({ success: true, subscriptionId: subscription.id });
            } catch (error) {
                results.push({
                    success: false,
                    subscriptionId: subscription.id,
                    error: error instanceof Error ? error.message : 'Unknown error'
                });
            }
        }

        return {
            processed: expiredSubscriptions.length,
            results
        };
    }
}

/**
 * Factory function to create subscription management service
 */
export function createSubscriptionManagementService(ctx: ServiceContext) {
    return new SubscriptionManagementService(ctx.prisma, ctx.user.id);
}