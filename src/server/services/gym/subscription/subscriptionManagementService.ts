import { PrismaClient, SubscriptionStatus } from "@/lib/prisma/generated/client";
import { ServiceContext } from "@/server/types/serviceContext";
import { TRPCError } from "@trpc/server";
import { AuditTrailService } from "../financial/AuditTrailService";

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

export interface SchedulePlanChangeInput {
    subscriptionId: string;
    newPlanId: string;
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
    private auditTrailService: AuditTrailService;

    constructor(
        private prisma: PrismaClient,
        private userId: string
    ) {
        this.auditTrailService = new AuditTrailService(prisma, userId);
    }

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

        // Check if member already has an active or pending subscription to this gym
        // Allow renewal if subscription is EXPIRED or CANCELLED
        const blockingSubscriptions = await this.prisma.gymSubscription.findMany({
            where: {
                memberProfileId: input.memberProfileId,
                plan: { gymId: plan.gymId },
                status: { in: ['ACTIVE', 'INACTIVE'] } // Only block ACTIVE and INACTIVE, allow EXPIRED/CANCELLED
            }
        });

        if (blockingSubscriptions.length > 0) {
            const status = blockingSubscriptions[0]?.status;
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: `Member has an existing ${status} subscription. Please complete or cancel it before creating a new one.`
            });
        }

        // Calculate subscription dates
        const startDate = input.startDate || new Date();
        const currentPeriodEnd = new Date(startDate);
        currentPeriodEnd.setDate(currentPeriodEnd.getDate() + plan.durationDays);

        // Create subscription with ACTIVE status (member gets immediate access, outstanding tracked separately)
        const subscription = await this.prisma.gymSubscription.create({
            data: {
                planId: input.planId,
                memberProfileId: input.memberProfileId,
                startDate,
                currentPeriodEnd,
                status: 'ACTIVE',
                autoRenewal: input.autoRenewal || false,
                gracePeriodDays: input.gracePeriodDays || 0,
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

        // Create audit log for subscription creation
        await this.prisma.subscriptionAuditLog.create({
            data: {
                subscriptionId: subscription.id,
                action: 'CREATED',
                oldValue: undefined,
                newValue: {
                    planId: subscription.planId,
                    status: subscription.status,
                    startDate: subscription.startDate.toISOString(),
                    currentPeriodEnd: subscription.currentPeriodEnd?.toISOString()
                },
                reason: 'Subscription created',
                performedBy: this.userId
            }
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
                // INACTIVE means unpaid or partially paid
                updateData.suspendedAt = null;
                updateData.suspensionReason = null;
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

        // Create audit log for subscription status change (Requirement 8.3)
        await this.auditTrailService.logSubscriptionStatusChange({
            subscriptionId: subscription.id,
            oldStatus: subscription.status,
            newStatus: updatedSubscription.status,
            reason: input.reason || `Status changed to ${input.status}`
        });

        // Log status change if applicable
        if (input.status === 'INACTIVE') {
            await this.auditTrailService.logSubscriptionSuspension({
                subscriptionId: subscription.id,
                reason: input.suspensionReason || input.reason
            });
        }

        // Log cancellation if applicable
        if (input.status === 'CANCELLED') {
            await this.auditTrailService.logSubscriptionCancellation({
                subscriptionId: subscription.id,
                reason: input.cancellationReason || input.reason
            });
        }

        return updatedSubscription;
    }

    /**
     * Extends a subscription by adding days to the current period end
     * Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7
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

        // Requirement 13.1: Validate extension days is greater than zero
        if (input.extensionDays <= 0) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Extension days must be greater than zero"
            });
        }

        // Requirement 13.2: Validate extension days does not exceed 365 days
        if (input.extensionDays > 365) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Extension days cannot exceed 365 days"
            });
        }

        // Requirement 13.7: Allow extensions only for ACTIVE or EXPIRED subscriptions
        if (subscription.status !== 'ACTIVE' && subscription.status !== 'EXPIRED') {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: `Extensions are only allowed for ACTIVE or EXPIRED subscriptions. Current status: ${subscription.status}`
            });
        }

        // Requirement 13.3: Calculate new end date as current_period_end + extension_days
        const currentEndDate = subscription.currentPeriodEnd || new Date();
        const newEndDate = new Date(currentEndDate);
        newEndDate.setDate(newEndDate.getDate() + input.extensionDays);

        // Requirement 13.4: Update currentPeriodEnd to the new end date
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

        // Requirement 13.5: Record the extension in audit log
        // Requirement 13.6: Record who performed the extension and the reason
        await this.auditTrailService.logSubscriptionExtension({
            subscriptionId: subscription.id,
            extensionDays: input.extensionDays,
            oldEndDate: currentEndDate,
            newEndDate,
            reason: input.reason || `Extended by ${input.extensionDays} days`
        });

        return updatedSubscription;
    }

    /**
     * Schedules a plan change to take effect at the next billing cycle
     * Requirements: 11.1, 11.2, 11.3
     * 
     * NOTE: This feature is disabled as scheduledPlanChange field doesn't exist in schema
     * Use renewal instead for plan changes
     */
    /*
    async schedulePlanChange(input: SchedulePlanChangeInput) {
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

        // Validate new plan exists and belongs to the same gym
        const newPlan = await this.prisma.gymPlan.findUnique({
            where: { id: input.newPlanId },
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
                message: "New plan cannot be the same as current plan"
            });
        }

        const oldValue = {
            planId: subscription.planId,
            scheduledPlanChange: subscription.scheduledPlanChange
        };

        // Create scheduled plan change data
        const scheduledChange = {
            newPlanId: input.newPlanId,
            newPlanName: newPlan.name,
            newPlanPrice: newPlan.price,
            currentPlanId: subscription.planId,
            currentPlanName: subscription.plan.name,
            currentPlanPrice: subscription.plan.price,
            scheduledAt: new Date().toISOString(),
            scheduledBy: this.userId,
            reason: input.reason || 'Plan change requested',
            effectiveDate: subscription.currentPeriodEnd?.toISOString() || new Date().toISOString()
        };

        // Update subscription with scheduled plan change
        const updatedSubscription = await this.prisma.gymSubscription.update({
            where: { id: input.subscriptionId },
            data: {
                scheduledPlanChange: scheduledChange,
                lastStatusChange: new Date(),
                statusChangedBy: this.userId
            },
            include: {
                plan: { include: { gym: true } },
                memberProfile: { include: { user: true } }
            }
        });

        // Create audit log for plan change scheduling
        await this.prisma.subscriptionAuditLog.create({
            data: {
                subscriptionId: subscription.id,
                action: 'PLAN_CHANGE_SCHEDULED',
                oldValue,
                newValue: {
                    scheduledPlanChange: scheduledChange
                },
                reason: input.reason || `Plan change scheduled from ${subscription.plan.name} to ${newPlan.name}`,
                performedBy: this.userId
            }
        });

        // Send notification to member (Requirement 11.3)
        // This will be handled by the email notification service
        try {
            // Import and use email notification service
            const { getEmailNotificationService } = await import('@/server/services/email/emailNotificationService');
            const emailService = getEmailNotificationService();

            await emailService.sendPlanChangeScheduledNotification({
                userId: subscription.memberProfile.userId,
                memberName: subscription.memberProfile.user.name || 'Member',
                currentPlanName: subscription.plan.name,
                newPlanName: newPlan.name,
                effectiveDate: subscription.currentPeriodEnd || new Date(),
                gymName: subscription.plan.gym.name
            });
        } catch (error) {
            console.error('Failed to send plan change notification:', error);
            // Don't fail the operation if notification fails
        }

        return updatedSubscription;
    }
    */

    /**
     * Applies scheduled plan changes for subscriptions that have reached their cycle end
     * Requirements: 11.4, 11.5
     * 
     * NOTE: This feature is disabled as scheduledPlanChange field doesn't exist in schema
     */
    /*
    async applyScheduledPlanChanges(gymId: string) {
        const now = new Date();

        // Find subscriptions with scheduled plan changes that have reached their cycle end
        const subscriptionsWithScheduledChanges = await this.prisma.gymSubscription.findMany({
            where: {
                plan: { gymId },
                scheduledPlanChange: { not: Prisma.JsonNull },
                currentPeriodEnd: {
                    lte: now
                }
            },
            include: {
                plan: { include: { gym: true } },
                memberProfile: { include: { user: true } }
            }
        });

        const results = [];

        for (const subscription of subscriptionsWithScheduledChanges) {
            try {
                const scheduledChange = subscription.scheduledPlanChange as any;

                if (!scheduledChange || !scheduledChange.newPlanId) {
                    continue;
                }

                // Validate new plan still exists
                const newPlan = await this.prisma.gymPlan.findUnique({
                    where: { id: scheduledChange.newPlanId }
                });

                if (!newPlan) {
                    console.error(`New plan ${scheduledChange.newPlanId} not found for subscription ${subscription.id}`);
                    continue;
                }

                const oldValue = {
                    planId: subscription.planId,
                    scheduledPlanChange: subscription.scheduledPlanChange
                };

                // Calculate new period end based on new plan duration
                const newPeriodEnd = new Date(subscription.currentPeriodEnd || now);
                newPeriodEnd.setDate(newPeriodEnd.getDate() + newPlan.durationDays);

                // Apply the plan change
                const updatedSubscription = await this.prisma.gymSubscription.update({
                    where: { id: subscription.id },
                    data: {
                        planId: scheduledChange.newPlanId,
                        scheduledPlanChange: Prisma.JsonNull, // Clear the scheduled change
                        currentPeriodEnd: newPeriodEnd,
                        startDate: subscription.currentPeriodEnd || now, // New cycle starts
                        status: 'INACTIVE', // Inactive until payment for new plan
                        lastStatusChange: new Date(),
                        statusChangedBy: 'SYSTEM'
                    },
                    include: {
                        plan: { include: { gym: true } },
                        memberProfile: { include: { user: true } }
                    }
                });

                // Create audit log for plan change
                await this.prisma.subscriptionAuditLog.create({
                    data: {
                        subscriptionId: subscription.id,
                        action: 'PLAN_CHANGED',
                        oldValue,
                        newValue: {
                            planId: scheduledChange.newPlanId,
                            currentPeriodEnd: newPeriodEnd.toISOString(),
                            status: 'PENDING'
                        },
                        reason: `Scheduled plan change applied: ${scheduledChange.reason || 'Plan change'}`,
                        performedBy: this.userId
                    }
                });

                // Send notification about plan change applied
                try {
                    const { getEmailNotificationService } = await import('@/server/services/email/emailNotificationService');
                    const emailService = getEmailNotificationService();

                    await emailService.sendPlanChangeAppliedNotification({
                        userId: updatedSubscription.memberProfile.userId,
                        memberName: updatedSubscription.memberProfile.user.name || 'Member',
                        oldPlanName: subscription.plan.name,
                        newPlanName: newPlan.name,
                        newPlanPrice: newPlan.price,
                        gymName: updatedSubscription.plan.gym.name
                    });
                } catch (error) {
                    console.error('Failed to send plan change applied notification:', error);
                }

                results.push({
                    success: true,
                    subscriptionId: subscription.id,
                    oldPlanId: subscription.planId,
                    newPlanId: scheduledChange.newPlanId
                });
            } catch (error) {
                results.push({
                    success: false,
                    subscriptionId: subscription.id,
                    error: error instanceof Error ? error.message : 'Unknown error'
                });
            }
        }

        return {
            processed: subscriptionsWithScheduledChanges.length,
            results
        };
    }
    */

    /**
     * Cancels a scheduled plan change
     * 
     * NOTE: This feature is disabled as scheduledPlanChange field doesn't exist in schema
     */
    /*
    async cancelScheduledPlanChange(subscriptionId: string, reason?: string) {
        const subscription = await this.prisma.gymSubscription.findUnique({
            where: { id: subscriptionId },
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

        if (!subscription.scheduledPlanChange) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "No scheduled plan change to cancel"
            });
        }

        const oldValue = {
            scheduledPlanChange: subscription.scheduledPlanChange
        };

        // Clear scheduled plan change
        const updatedSubscription = await this.prisma.gymSubscription.update({
            where: { id: subscriptionId },
            data: {
                scheduledPlanChange: Prisma.JsonNull,
                lastStatusChange: new Date(),
                statusChangedBy: this.userId
            },
            include: {
                plan: { include: { gym: true } },
                memberProfile: { include: { user: true } }
            }
        });

        // Create audit log for plan change cancellation
        await this.prisma.subscriptionAuditLog.create({
            data: {
                subscriptionId: subscription.id,
                action: 'CANCELLED',
                oldValue,
                newValue: {
                    scheduledPlanChange: null
                },
                reason: reason || 'Scheduled plan change cancelled',
                performedBy: this.userId
            }
        });

        return updatedSubscription;
    }
    */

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
     * Pauses a subscription with optional end date
     */
    async pauseSubscription(subscriptionId: string, reason: string, pauseEndDate?: Date) {
        const subscription = await this.prisma.gymSubscription.findUnique({
            where: { id: subscriptionId },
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

        // Only allow pausing ACTIVE subscriptions
        if (subscription.status !== 'ACTIVE') {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: `Can only pause ACTIVE subscriptions. Current status: ${subscription.status}`
            });
        }

        // Validate pause end date if provided
        if (pauseEndDate && pauseEndDate <= new Date()) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Pause end date must be in the future"
            });
        }

        const oldValue = {
            status: subscription.status,
            pausedAt: subscription.pausedAt,
            pauseReason: subscription.pauseReason,
            pauseEndDate: subscription.pauseEndDate
        };

        // Update subscription to PAUSED status
        const updatedSubscription = await this.prisma.gymSubscription.update({
            where: { id: subscriptionId },
            data: {
                status: 'PAUSED',
                pausedAt: new Date(),
                pauseReason: reason,
                pauseEndDate: pauseEndDate || null,
                lastStatusChange: new Date(),
                statusChangedBy: this.userId,
                statusChangeReason: `Subscription paused: ${reason}`
            },
            include: {
                plan: { include: { gym: true } },
                memberProfile: { include: { user: true } }
            }
        });

        // Create audit log for pause action
        await this.auditTrailService.logSubscriptionStatusChange({
            subscriptionId: subscription.id,
            oldStatus: subscription.status,
            newStatus: 'PAUSED',
            reason: `Subscription paused: ${reason}${pauseEndDate ? ` until ${pauseEndDate.toISOString()}` : ''}`
        });

        return updatedSubscription;
    }

    /**
     * Resumes a paused subscription
     */
    async resumeSubscription(subscriptionId: string, extendByPausedDays: boolean = true) {
        const subscription = await this.prisma.gymSubscription.findUnique({
            where: { id: subscriptionId },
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

        // Only allow resuming PAUSED subscriptions
        if (subscription.status !== 'PAUSED') {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: `Can only resume PAUSED subscriptions. Current status: ${subscription.status}`
            });
        }

        if (!subscription.pausedAt) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Subscription pause date not found"
            });
        }

        const oldValue = {
            status: subscription.status,
            pausedAt: subscription.pausedAt,
            pauseReason: subscription.pauseReason,
            pauseEndDate: subscription.pauseEndDate,
            currentPeriodEnd: subscription.currentPeriodEnd
        };

        // Calculate days paused
        const pausedDays = Math.floor(
            (new Date().getTime() - subscription.pausedAt.getTime()) / (1000 * 60 * 60 * 24)
        );

        // Prepare update data
        const updateData: any = {
            status: 'ACTIVE',
            pausedAt: null,
            pauseReason: null,
            pauseEndDate: null,
            lastStatusChange: new Date(),
            statusChangedBy: this.userId,
            statusChangeReason: `Subscription resumed after ${pausedDays} days`
        };

        // Extend subscription by paused days if requested
        if (extendByPausedDays && subscription.currentPeriodEnd) {
            const newEndDate = new Date(subscription.currentPeriodEnd);
            newEndDate.setDate(newEndDate.getDate() + pausedDays);
            updateData.currentPeriodEnd = newEndDate;
        }

        // Update subscription to ACTIVE status
        const updatedSubscription = await this.prisma.gymSubscription.update({
            where: { id: subscriptionId },
            data: updateData,
            include: {
                plan: { include: { gym: true } },
                memberProfile: { include: { user: true } }
            }
        });

        // Create audit log for resume action
        await this.auditTrailService.logSubscriptionStatusChange({
            subscriptionId: subscription.id,
            oldStatus: subscription.status,
            newStatus: 'ACTIVE',
            reason: `Subscription resumed after ${pausedDays} days${extendByPausedDays ? ' (extended by paused duration)' : ''}`
        });

        return updatedSubscription;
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
     * Validates status transitions according to Requirements 5.8-5.11
     */
    private validateStatusTransition(
        currentStatus: SubscriptionStatus,
        newStatus: SubscriptionStatus
    ): SubscriptionValidationResult {
        const errors: string[] = [];

        // Define valid transitions
        const validTransitions: Record<SubscriptionStatus, SubscriptionStatus[]> = {
            ACTIVE: ['INACTIVE', 'PAUSED', 'CANCELLED', 'EXPIRED'],
            INACTIVE: ['ACTIVE', 'CANCELLED', 'EXPIRED'],
            PAUSED: ['ACTIVE', 'CANCELLED', 'EXPIRED'],
            CANCELLED: [], // Cannot transition from cancelled (Requirement 5.11)
            EXPIRED: ['ACTIVE', 'INACTIVE'] // Can reactivate expired subscriptions (Requirement 5.10)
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
