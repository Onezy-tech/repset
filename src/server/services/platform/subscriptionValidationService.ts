import {  GymStatus, PrismaClient, SubscriptionStatus, TrialStatus  } from "@/lib/prisma/generated/client";
import { TRPCError } from "@trpc/server";
import { logger } from "../../../lib/logger";
import { getEnhancedCacheService } from "../cache/enhancedCacheService";
import { getSubscriptionGymAuditLogger } from "../monitoring/subscriptionGymAuditLogger";
import { getDistributedLockService } from "./distributedLockService";
import { ErrorType, getErrorHandlingService } from "./errorHandlingService";

/**
 * Interface for gym creation permission validation result
 */
export interface GymCreationPermission {
    canCreate: boolean;
    reason?: string;
    suggestedAction?: 'upgrade' | 'payment' | 'trial';
    currentGymCount: number;
    gymLimit: number;
    hasActivePlan: boolean;
    planType: 'trial' | 'active' | undefined;
    planName?: string;
}

/**
 * Interface for plan limit status
 */
export interface PlanLimitStatus {
    currentGymCount: number;
    gymLimit: number;
    canCreateMore: boolean;
    planName: string;
    planType: 'trial' | 'active';
}

/**
 * Interface for subscription context used in validation
 */
export interface SubscriptionContext {
    hasSubscription: boolean;
    subscription?: {
        id: string;
        status: SubscriptionStatus;
        trialStatus: TrialStatus;
        plan: {
            id: string;
            name: string;
            gymLimit: number;
        };
    };
}

/**
 * Subscription Validation Service
 * 
 * Provides centralized validation logic for gym creation permissions based on
 * platform subscription status and plan limits. Integrates with caching for
 * performance optimization.
 */
export class SubscriptionValidationService {
    private prisma: PrismaClient;
    private cacheService = getEnhancedCacheService();
    private errorHandlingService = getErrorHandlingService();
    private lockService = getDistributedLockService();
    private auditLogger: ReturnType<typeof getSubscriptionGymAuditLogger>;
    private readonly CACHE_TTL = 300; // 5 minutes

    constructor(prisma: PrismaClient) {
        this.prisma = prisma;
        this.auditLogger = getSubscriptionGymAuditLogger(this.prisma);
    }

    /**
     * Validate if a user can create a gym based on their subscription status and plan limits
     * Enhanced with comprehensive error handling and edge case management
     */
    async validateGymCreation(adminProfileId: string): Promise<GymCreationPermission> {
        const lockKey = `gym_creation_validation:${adminProfileId}`;

        return await this.lockService.executeWithLock(
            lockKey,
            async () => {
                return await this.errorHandlingService.executeWithRetry(
                    async () => {
                        return await this.performGymCreationValidation(adminProfileId);
                    },
                    {
                        errorType: ErrorType.VALIDATION_SERVICE_ERROR,
                        adminProfileId,
                        operation: 'validateGymCreation',
                        retryable: true
                    },
                    {
                        maxAttempts: 3,
                        baseDelayMs: 1000,
                        retryableErrors: [
                            ErrorType.SUBSCRIPTION_SERVICE_UNAVAILABLE,
                            ErrorType.CACHE_SERVICE_UNAVAILABLE,
                            ErrorType.DATABASE_TRANSACTION_FAILED
                        ]
                    }
                );
            },
            {
                ttlMs: 10000, // 10 second lock TTL
                maxRetries: 5
            }
        );
    }

    /**
     * Core gym creation validation logic with enhanced error handling
     */
    private async performGymCreationValidation(adminProfileId: string): Promise<GymCreationPermission> {
        const startTime = Date.now();

        try {
            logger.info('Validating gym creation permission', { adminProfileId });

            // Get subscription context with enhanced error handling
            const subscriptionContext = await this.getSubscriptionContextWithFallback(adminProfileId);

            // Get current gym count with fallback
            const currentGymCount = await this.getCurrentGymCountWithFallback(adminProfileId);

            // If no subscription, user can create gym but it will be pending approval
            if (!subscriptionContext.hasSubscription) {
                logger.info('No subscription found, allowing gym creation with pending approval', {
                    adminProfileId,
                    currentGymCount
                });

                // Log gym creation attempt for user with no plan
                await this.auditLogger.logGymCreationAttempt({
                    userId: adminProfileId,
                    adminProfileId,
                    result: 'SUCCESS',
                    details: {
                        planName: 'No Plan',
                        currentGymCount,
                        gymLimit: 0,
                        duration: Date.now() - startTime,
                        metadata: { reason: 'No subscription - pending approval' }
                    }
                });

                return {
                    canCreate: true,
                    reason: 'No platform subscription - gym will be pending approval',
                    suggestedAction: 'trial',
                    currentGymCount,
                    gymLimit: 0,
                    hasActivePlan: false,
                    planType: undefined
                };
            }

            const { subscription } = subscriptionContext;
            const { plan, status, trialStatus } = subscription!;

            // Determine plan type based on subscription status
            const planType = this.determinePlanType(status, trialStatus);

            // Check if subscription is in a valid state for gym creation
            if (!this.isSubscriptionValidForGymCreation(status, trialStatus)) {
                logger.warn('Subscription not valid for gym creation', {
                    adminProfileId,
                    status,
                    trialStatus
                });

                return {
                    canCreate: false,
                    reason: `Subscription status (${status}) does not allow gym creation`,
                    suggestedAction: 'payment',
                    currentGymCount,
                    gymLimit: plan.gymLimit,
                    hasActivePlan: false,
                    planType: undefined,
                    planName: plan.name
                };
            }

            // Check plan limits with enhanced error handling
            const planLimitStatus = await this.checkPlanLimitsWithFallback(adminProfileId);

            if (!planLimitStatus.canCreateMore) {
                logger.warn('Plan limit exceeded', {
                    adminProfileId,
                    currentGymCount: planLimitStatus.currentGymCount,
                    gymLimit: planLimitStatus.gymLimit,
                    planName: planLimitStatus.planName
                });

                // Log plan limit exceeded
                await this.auditLogger.logPlanLimitCheck({
                    userId: adminProfileId,
                    adminProfileId,
                    subscriptionId: subscription!.id,
                    planId: plan.id,
                    result: 'FAILURE',
                    details: {
                        planName: plan.name,
                        ...(planType && { planType }),
                        currentGymCount: planLimitStatus.currentGymCount,
                        gymLimit: planLimitStatus.gymLimit,
                        duration: Date.now() - startTime,
                        metadata: { reason: 'Plan limit exceeded' }
                    }
                });

                return {
                    canCreate: false,
                    reason: `Plan limit reached (${planLimitStatus.currentGymCount}/${planLimitStatus.gymLimit})`,
                    suggestedAction: 'upgrade',
                    currentGymCount: planLimitStatus.currentGymCount,
                    gymLimit: planLimitStatus.gymLimit,
                    hasActivePlan: true,
                    planType,
                    planName: plan.name
                };
            }

            // All checks passed
            logger.info('Gym creation validation passed', {
                adminProfileId,
                planType,
                currentGymCount: planLimitStatus.currentGymCount,
                gymLimit: planLimitStatus.gymLimit
            });

            // Log successful plan limit check
            await this.auditLogger.logPlanLimitCheck({
                userId: adminProfileId,
                adminProfileId,
                subscriptionId: subscription!.id,
                planId: plan.id,
                result: 'SUCCESS',
                details: {
                    planName: plan.name,
                    ...(planType && { planType }),
                    currentGymCount: planLimitStatus.currentGymCount,
                    gymLimit: planLimitStatus.gymLimit,
                    duration: Date.now() - startTime,
                    metadata: { reason: 'Plan limit check passed' }
                }
            });

            return {
                canCreate: true,
                reason: `Valid ${planType} subscription with available gym slots`,
                currentGymCount: planLimitStatus.currentGymCount,
                gymLimit: planLimitStatus.gymLimit,
                hasActivePlan: true,
                planType,
                planName: plan.name
            };

        } catch (error) {
            logger.error('Error in gym creation validation', {
                adminProfileId,
                error: error instanceof Error ? error.message : 'Unknown error'
            });

            // Log validation failure
            await this.auditLogger.logGymCreationFailure({
                userId: adminProfileId,
                adminProfileId,
                result: 'FAILURE',
                details: {
                    errorMessage: error instanceof Error ? error.message : 'Unknown error',
                    duration: Date.now() - startTime,
                    metadata: {
                        validationStep: 'subscription_validation',
                        fallbackApplied: true
                    }
                }
            }).catch(auditError => {
                logger.error('Failed to log validation failure audit', { auditError });
            });

            // Apply fallback logic based on error type
            return await this.applyValidationFallback(adminProfileId, error);
        }
    }

    /**
     * Check plan limits for a specific admin profile with enhanced error handling
     */
    async checkPlanLimits(adminProfileId: string): Promise<PlanLimitStatus> {
        return await this.errorHandlingService.executeWithRetry(
            async () => {
                return await this.checkPlanLimitsWithFallback(adminProfileId);
            },
            {
                errorType: ErrorType.PLAN_LIMITS_UNDETERMINED,
                adminProfileId,
                operation: 'checkPlanLimits',
                retryable: true
            },
            {
                maxAttempts: 3,
                baseDelayMs: 500
            }
        );
    }

    /**
     * Check plan limits with fallback logic
     */
    private async checkPlanLimitsWithFallback(adminProfileId: string): Promise<PlanLimitStatus> {
        try {
            logger.info('Checking plan limits', { adminProfileId });

            const cacheKey = `plan_limits:${adminProfileId}`;

            // Try to get from cache first
            const cachedResult = await this.cacheService.get<PlanLimitStatus>(
                cacheKey,
                async () => {
                    return await this.calculatePlanLimits(adminProfileId);
                },
                this.CACHE_TTL
            );

            if (cachedResult.success && cachedResult.data) {
                logger.info('Plan limits retrieved', {
                    adminProfileId,
                    fromCache: cachedResult.fromCache,
                    result: cachedResult.data
                });
                return cachedResult.data;
            }

            // Fallback to direct calculation if cache fails
            return await this.calculatePlanLimits(adminProfileId);

        } catch (error) {
            logger.error('Error checking plan limits', {
                adminProfileId,
                error: error instanceof Error ? error.message : 'Unknown error'
            });

            // Apply fallback logic for plan limits determination failure
            const fallbackResult = await this.errorHandlingService.handlePlanLimitsUndetermined({
                adminProfileId,
                operation: 'checkPlanLimits',
                originalError: error instanceof Error ? error : new Error('Unknown error'),
                metadata: { cacheAvailable: this.cacheService.isCacheAvailable() }
            });

            if (fallbackResult.success) {
                // Return a fallback plan limit status that allows creation with manual review
                return {
                    currentGymCount: 0,
                    gymLimit: 1, // Allow at least one gym
                    canCreateMore: true,
                    planName: 'Fallback Plan',
                    planType: 'trial'
                };
            }

            throw this.errorHandlingService.createTRPCError(
                "INTERNAL_SERVER_ERROR",
                "Failed to check plan limits and fallback failed",
                {
                    errorType: ErrorType.PLAN_LIMITS_UNDETERMINED,
                    adminProfileId,
                    operation: 'checkPlanLimits',
                    timestamp: new Date(),
                    retryable: false,
                    originalError: error instanceof Error ? error : new Error('Unknown error')
                }
            );
        }
    }

    /**
     * Get subscription context for an admin profile
     */
    private async getSubscriptionContext(adminProfileId: string): Promise<SubscriptionContext> {
        const cacheKey = `subscription_context:${adminProfileId}`;

        const cachedResult = await this.cacheService.get<SubscriptionContext>(
            cacheKey,
            async () => {
                return await this.fetchSubscriptionContext(adminProfileId);
            },
            this.CACHE_TTL
        );

        if (cachedResult.success && cachedResult.data) {
            return cachedResult.data;
        }

        // Fallback to direct fetch if cache fails
        return await this.fetchSubscriptionContext(adminProfileId);
    }

    /**
     * Fetch subscription context from database
     */
    private async fetchSubscriptionContext(adminProfileId: string): Promise<SubscriptionContext> {
        const subscription = await this.prisma.platformSubscription.findUnique({
            where: { adminProfileId },
            include: {
                plan: {
                    select: {
                        id: true,
                        name: true,
                        gymLimit: true
                    }
                }
            }
        });

        if (!subscription) {
            return { hasSubscription: false };
        }

        return {
            hasSubscription: true,
            subscription: {
                id: subscription.id,
                status: subscription.status,
                trialStatus: subscription.trialStatus,
                plan: subscription.plan
            }
        };
    }

    /**
     * Calculate plan limits by fetching current data
     */
    private async calculatePlanLimits(adminProfileId: string): Promise<PlanLimitStatus> {
        const subscription = await this.prisma.platformSubscription.findUnique({
            where: { adminProfileId },
            include: {
                plan: {
                    select: {
                        name: true,
                        gymLimit: true
                    }
                }
            }
        });

        if (!subscription) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "No active platform subscription found"
            });
        }

        const currentGymCount = await this.getCurrentGymCount(adminProfileId);
        const gymLimit = subscription.plan.gymLimit;
        const canCreateMore = gymLimit === -1 || currentGymCount < gymLimit;
        const planType = this.determinePlanType(subscription.status, subscription.trialStatus);

        // If planType is undefined, the subscription is not in a valid state
        if (planType === undefined) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Subscription is not in a valid state for gym creation"
            });
        }

        return {
            currentGymCount,
            gymLimit,
            canCreateMore,
            planName: subscription.plan.name,
            planType
        };
    }

    /**
     * Get current gym count for an admin profile
     */
    private async getCurrentGymCount(adminProfileId: string): Promise<number> {
        const cacheKey = `gym_count:${adminProfileId}`;

        const cachedResult = await this.cacheService.get<number>(
            cacheKey,
            async () => {
                return await this.prisma.gym.count({
                    where: {
                        creatorId: adminProfileId,
                        deletedAt: null,
                        // Count gyms with statuses that count against the limit
                        status: {
                            in: [GymStatus.PENDING, GymStatus.ON_TRIAL, GymStatus.ACTIVE]
                        }
                    }
                });
            },
            60 // 1 minute TTL for gym count as it changes less frequently
        );

        return cachedResult.data ?? 0;
    }

    /**
     * Determine plan type based on subscription status and trial status
     */
    private determinePlanType(status: SubscriptionStatus, trialStatus: TrialStatus): 'trial' | 'active' | undefined {
        if (status === SubscriptionStatus.ACTIVE) {
            if (trialStatus === TrialStatus.ACTIVE || trialStatus === TrialStatus.EXPIRING_SOON) {
                return 'trial';
            }
            return 'active';
        }
        return undefined;
    }

    /**
     * Check if subscription is in a valid state for gym creation
     */
    private isSubscriptionValidForGymCreation(status: SubscriptionStatus, trialStatus: TrialStatus): boolean {
        // Active subscriptions are valid
        if (status === SubscriptionStatus.ACTIVE) {
            // For active subscriptions, check trial status
            if (trialStatus === TrialStatus.EXPIRED) {
                return false; // Trial expired, needs payment
            }
            return true;
        }

        // Inactive, cancelled, or expired subscriptions are not valid
        return false;
    }

    /**
     * Get subscription context with enhanced error handling and fallback
     */
    private async getSubscriptionContextWithFallback(adminProfileId: string): Promise<SubscriptionContext> {
        try {
            return await this.getSubscriptionContext(adminProfileId);
        } catch (error) {
            logger.error('Failed to get subscription context, applying fallback', {
                adminProfileId,
                error: error instanceof Error ? error.message : 'Unknown error'
            });

            // Apply fallback logic for subscription service unavailability
            const fallbackResult = await this.errorHandlingService.handleSubscriptionServiceUnavailable({
                adminProfileId,
                operation: 'getSubscriptionContext',
                originalError: error instanceof Error ? error : new Error('Unknown error'),
                metadata: { cacheAvailable: this.cacheService.isCacheAvailable() }
            });

            if (fallbackResult.success) {
                // Return no subscription context to trigger pending approval flow
                return { hasSubscription: false };
            }

            throw error;
        }
    }

    /**
     * Get current gym count with fallback logic
     */
    private async getCurrentGymCountWithFallback(adminProfileId: string): Promise<number> {
        try {
            return await this.getCurrentGymCount(adminProfileId);
        } catch (error) {
            logger.error('Failed to get current gym count, using fallback', {
                adminProfileId,
                error: error instanceof Error ? error.message : 'Unknown error'
            });

            // Fallback to 0 gyms to allow creation
            return 0;
        }
    }

    /**
     * Apply validation fallback logic based on error type
     */
    private async applyValidationFallback(
        adminProfileId: string,
        error: unknown
    ): Promise<GymCreationPermission> {
        logger.error('Applying validation fallback logic', {
            adminProfileId,
            error: error instanceof Error ? error.message : 'Unknown error'
        });

        // Determine error type and apply appropriate fallback
        let fallbackResult;

        if (error instanceof Error && error.message.includes('subscription')) {
            fallbackResult = await this.errorHandlingService.handleSubscriptionServiceUnavailable({
                adminProfileId,
                operation: 'validateGymCreation',
                originalError: error,
                metadata: { fallbackApplied: true }
            });
        } else if (error instanceof Error && error.message.includes('plan limit')) {
            fallbackResult = await this.errorHandlingService.handlePlanLimitsUndetermined({
                adminProfileId,
                operation: 'validateGymCreation',
                originalError: error,
                metadata: { fallbackApplied: true }
            });
        } else {
            // Generic fallback for unknown errors
            fallbackResult = await this.errorHandlingService.handleSubscriptionServiceUnavailable({
                adminProfileId,
                operation: 'validateGymCreation',
                originalError: error instanceof Error ? error : new Error('Unknown error'),
                metadata: { fallbackApplied: true, errorType: 'unknown' }
            });
        }

        if (fallbackResult.success) {
            const currentGymCount = await this.getCurrentGymCountWithFallback(adminProfileId);

            return {
                canCreate: true,
                reason: fallbackResult.message,
                suggestedAction: 'trial',
                currentGymCount,
                gymLimit: 0,
                hasActivePlan: false,
                planType: undefined
            };
        }

        // If fallback also fails, throw error
        throw this.errorHandlingService.createTRPCError(
            "INTERNAL_SERVER_ERROR",
            "Validation failed and fallback unsuccessful",
            {
                errorType: ErrorType.VALIDATION_SERVICE_ERROR,
                adminProfileId,
                operation: 'validateGymCreation',
                timestamp: new Date(),
                retryable: false,
                originalError: error instanceof Error ? error : new Error('Unknown error')
            }
        );
    }

    /**
     * Validate subscription changes during registration process
     */
    async validateSubscriptionConsistency(
        adminProfileId: string,
        expectedSubscriptionState: {
            status?: SubscriptionStatus;
            trialStatus?: TrialStatus;
            planId?: string;
        }
    ): Promise<{
        isConsistent: boolean;
        currentState?: {
            status: SubscriptionStatus;
            trialStatus: TrialStatus;
            planId: string;
        };
        requiresRevalidation: boolean;
    }> {
        try {
            logger.info('Validating subscription consistency', {
                adminProfileId,
                expectedState: expectedSubscriptionState
            });

            const subscriptionContext = await this.getSubscriptionContextWithFallback(adminProfileId);

            if (!subscriptionContext.hasSubscription) {
                return {
                    isConsistent: !expectedSubscriptionState.status,
                    requiresRevalidation: !!expectedSubscriptionState.status
                };
            }

            const { subscription } = subscriptionContext;
            const currentState = {
                status: subscription!.status,
                trialStatus: subscription!.trialStatus,
                planId: subscription!.plan.id
            };

            const isConsistent = (
                (!expectedSubscriptionState.status || currentState.status === expectedSubscriptionState.status) &&
                (!expectedSubscriptionState.trialStatus || currentState.trialStatus === expectedSubscriptionState.trialStatus) &&
                (!expectedSubscriptionState.planId || currentState.planId === expectedSubscriptionState.planId)
            );

            logger.info('Subscription consistency validation result', {
                adminProfileId,
                isConsistent,
                currentState,
                expectedState: expectedSubscriptionState
            });

            return {
                isConsistent,
                currentState,
                requiresRevalidation: !isConsistent
            };

        } catch (error) {
            logger.error('Error validating subscription consistency', {
                adminProfileId,
                error: error instanceof Error ? error.message : 'Unknown error'
            });

            // Apply fallback for subscription change during registration
            const fallbackResult = await this.errorHandlingService.handleSubscriptionChangeDuringRegistration({
                adminProfileId,
                operation: 'validateSubscriptionConsistency',
                originalError: error instanceof Error ? error : new Error('Unknown error'),
                metadata: { expectedState: expectedSubscriptionState }
            });

            return {
                isConsistent: false,
                requiresRevalidation: true
            };
        }
    }

    /**
     * Invalidate cache for a specific admin profile
     */
    async invalidateCache(adminProfileId: string): Promise<void> {
        try {
            await Promise.all([
                this.cacheService.delete(`subscription_context:${adminProfileId}`),
                this.cacheService.delete(`plan_limits:${adminProfileId}`),
                this.cacheService.delete(`gym_count:${adminProfileId}`)
            ]);

            logger.info('Subscription validation cache invalidated', { adminProfileId });
        } catch (error) {
            logger.warn('Failed to invalidate subscription validation cache', {
                adminProfileId,
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }
}

/**
 * Factory function to create subscription validation service
 */
export function createSubscriptionValidationService(prisma: PrismaClient): SubscriptionValidationService {
    return new SubscriptionValidationService(prisma);
}

/**
 * Convenience function for validating gym creation permission
 */
export async function validateGymCreation(
    prisma: PrismaClient,
    adminProfileId: string
): Promise<GymCreationPermission> {
    const service = createSubscriptionValidationService(prisma);
    return await service.validateGymCreation(adminProfileId);
}

/**
 * Convenience function for checking plan limits
 */
export async function checkPlanLimits(
    prisma: PrismaClient,
    adminProfileId: string
): Promise<PlanLimitStatus> {
    const service = createSubscriptionValidationService(prisma);
    return await service.checkPlanLimits(adminProfileId);
}
