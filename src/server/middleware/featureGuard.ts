import { PermissionLevel } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import {
    FeatureAccessError,
    FeatureLimitExceededError,
    featureAccessService
} from "../services/features/featureAccessService";
import { Context } from "../trpc";

// Note: PermissionLevel.WRITE doesn't exist in Prisma schema
// Available levels are: NONE, READ, LIMITED, FULL

export interface FeatureGuardOptions {
    featureCode: string;
    minimumLevel?: PermissionLevel;
    capability?: string; // Optional capability to check within the feature
    resourceLimits?: {
        resourceType: string;
        countGetter?: (ctx: Context, input: any) => Promise<number>;
    }[];
}

/**
 * Create feature guard middleware for tRPC procedures
 * 
 * Note: Superadmins (users with platformRoles === "SUPERADMIN") automatically 
 * bypass all feature restrictions and have full access to all features.
 */
export function createFeatureGuard(options: FeatureGuardOptions) {
    return async ({ next, ctx, rawInput }: { next: any; ctx: Context; rawInput: any }) => {
        if (!ctx.user) {
            throw new TRPCError({
                code: "UNAUTHORIZED",
                message: "Authentication required to access this feature",
            });
        }

        // Check if user is superadmin - superadmins bypass all feature restrictions
        const user = await ctx.prisma.user.findUnique({
            where: { id: ctx.user.id },
            select: { platformRoles: true }
        });

        if (user?.platformRoles === "SUPERADMIN") {
            return next();
        }

        try {
            // Check consolidated feature access with capability support
            const accessResult = await featureAccessService.checkConsolidatedFeatureAccess(
                ctx.user.id,
                options.featureCode,
                options.capability
            );

            if (!accessResult.hasAccess) {
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: accessResult.reason || `Access denied to feature '${options.featureCode}'`,
                    cause: {
                        type: 'CONSOLIDATED_FEATURE_ACCESS_DENIED',
                        featureCode: options.featureCode,
                        capability: options.capability,
                        reason: accessResult.reason,
                        upgradeRequired: accessResult.upgradeRequired,
                        tierInfo: accessResult.tierInfo
                    }
                });
            }

            // Check if specific capability is available (if requested)
            if (options.capability && !accessResult.availableCapabilities.includes(options.capability)) {
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: `Capability '${options.capability}' not available for feature '${options.featureCode}'`,
                    cause: {
                        type: 'CAPABILITY_ACCESS_DENIED',
                        featureCode: options.featureCode,
                        capability: options.capability,
                        availableCapabilities: accessResult.availableCapabilities,
                        tierInfo: accessResult.tierInfo
                    }
                });
            }

            // Check resource limits if specified
            if (options.resourceLimits) {
                for (const limit of options.resourceLimits) {
                    let currentCount: number;

                    if (limit.countGetter) {
                        currentCount = await limit.countGetter(ctx, rawInput);
                    } else {
                        // Extract gymId from input if available
                        let gymId: string | undefined;
                        if (typeof rawInput === 'object' && rawInput !== null) {
                            const input = rawInput as Record<string, any>;
                            gymId = input.gymId || input.id || input.gym?.id;
                        }

                        currentCount = await featureAccessService.getCurrentResourceCount(
                            ctx.user.id,
                            limit.resourceType,
                            gymId,
                            options.featureCode
                        );
                    }

                    // Check if the resource limit is within the tier limitations
                    const tierLimitations = accessResult.limitations || {};
                    const resourceLimit = tierLimitations[limit.resourceType];

                    if (resourceLimit !== undefined && resourceLimit !== -1 && currentCount >= resourceLimit) {
                        throw new TRPCError({
                            code: "FORBIDDEN",
                            message: `Resource limit exceeded for '${options.featureCode}': ${currentCount}/${resourceLimit} ${limit.resourceType}`,
                            cause: {
                                type: 'RESOURCE_LIMIT_EXCEEDED',
                                featureCode: options.featureCode,
                                resourceType: limit.resourceType,
                                limit: resourceLimit,
                                current: currentCount,
                                tierInfo: accessResult.tierInfo
                            }
                        });
                    }
                }
            }

            return next();
        } catch (error) {
            // Handle consolidated feature errors
            if (error instanceof TRPCError) {
                throw error; // Re-throw TRPCErrors as-is
            }

            // Handle feature access errors
            if (error instanceof FeatureAccessError) {
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: error.message,
                    cause: {
                        type: 'FEATURE_ACCESS_DENIED',
                        featureCode: error.featureCode,
                        reason: error.reason,
                        upgradeRequired: error.upgradeRequired
                    }
                });
            }

            if (error instanceof FeatureLimitExceededError) {
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: error.message,
                    cause: {
                        type: 'FEATURE_LIMIT_EXCEEDED',
                        featureCode: error.featureCode,
                        resourceType: error.resourceType,
                        limit: error.limit,
                        current: error.current
                    }
                });
            }

            // Re-throw other errors
            throw error;
        }
    };
}

/**
 * Convenience function to create feature guard with common patterns
 */
export const featureGuards = {
    /**
     * Guard for staff management features - consolidated
     */
    staffManagement: (options?: {
        minimumLevel?: PermissionLevel;
        capability?: string;
    }) =>
        createFeatureGuard({
            featureCode: 'STAFF_MANAGEMENT',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL,
            capability: options?.capability,
            resourceLimits: [{
                resourceType: 'maxStaff'
            }]
        }),

    /**
     * Guard for staff payroll management - consolidated under PAYROLL_MANAGEMENT
     */
    staffPayroll: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'PAYROLL_MANAGEMENT',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL
        }),

    /**
     * Guard for member management features - consolidated
     */
    memberManagement: (options?: {
        minimumLevel?: PermissionLevel;
        capability?: string;
    }) =>
        createFeatureGuard({
            featureCode: 'MEMBER_MANAGEMENT',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL,
            capability: options?.capability,
            resourceLimits: [{
                resourceType: 'maxMembers'
            }]
        }),

    /**
     * Guard for attendance tracking - consolidated
     */
    attendanceTracking: (options?: {
        minimumLevel?: PermissionLevel;
        capability?: string;
    }) =>
        createFeatureGuard({
            featureCode: 'ATTENDANCE_TRACKING',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL,
            capability: options?.capability
        }),

    /**
     * Guard for payment processing - consolidated
     */
    paymentProcessing: (options?: {
        minimumLevel?: PermissionLevel;
        capability?: string;
    }) =>
        createFeatureGuard({
            featureCode: 'PAYMENT_PROCESSING',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL,
            capability: options?.capability
        }),

    /**
     * Guard for analytics - consolidated
     */
    analytics: (options?: {
        minimumLevel?: PermissionLevel;
        capability?: string;
    }) =>
        createFeatureGuard({
            featureCode: 'ANALYTICS',
            minimumLevel: options?.minimumLevel || PermissionLevel.READ,
            capability: options?.capability
        }),

    /**
     * Guard for multi-location management
     */
    multiLocations: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'MULTI_LOCATIONS',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL,
            resourceLimits: [{
                resourceType: 'maxLocations'
            }]
        }),

    /**
     * Guard for communication features - consolidated
     */
    emailNotifications: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'EMAIL_NOTIFICATIONS',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL
        }),

    multiChannelNotifications: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'MULTI_CHANNEL_NOTIFICATIONS',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL
        }),

    automatedCommunications: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'AUTOMATED_COMMUNICATIONS',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL
        }),

    /**
     * Guard for mobile app access
     */
    mobileAppAccess: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'MOBILE_APP_ACCESS',
            minimumLevel: options?.minimumLevel || PermissionLevel.READ
        }),

    /**
     * Guard for advanced automation
     */
    advancedAutomation: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'ADVANCED_AUTOMATION',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL
        }),

    /**
     * Guard for premium support
     */
    premiumSupport: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'PREMIUM_SUPPORT',
            minimumLevel: options?.minimumLevel || PermissionLevel.READ
        }),

    /**
     * Guard for gym creation
     */
    gymCreation: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'GYM_CREATION',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL
        }),

    /**
     * Guard for basic analytics
     */
    basicAnalytics: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'ANALYTICS',
            minimumLevel: options?.minimumLevel || PermissionLevel.READ,
            capability: 'basic'
        }),

    /**
     * Guard for advanced analytics
     */
    advancedAnalytics: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'ANALYTICS',
            minimumLevel: options?.minimumLevel || PermissionLevel.READ,
            capability: 'advanced'
        }),

    /**
     * Guard for member analytics
     */
    memberAnalytics: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'ANALYTICS',
            minimumLevel: options?.minimumLevel || PermissionLevel.READ,
            capability: 'member_analytics'
        }),

    /**
     * Guard for staff attendance
     */
    staffAttendance: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'ATTENDANCE_TRACKING',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL,
            capability: 'staff_attendance'
        }),

    /**
     * Guard for financial reports
     */
    financialReports: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'ANALYTICS',
            minimumLevel: options?.minimumLevel || PermissionLevel.READ,
            capability: 'financial_reports'
        }),

    /**
     * Guard for member measurements
     */
    memberMeasurements: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'MEMBER_MANAGEMENT',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL,
            capability: 'measurements'
        }),

    /**
     * Custom feature guard
     */
    custom: (featureCode: string, options?: {
        minimumLevel?: PermissionLevel;
        capability?: string;
        resourceLimits?: {
            resourceType: string;
            countGetter?: (ctx: Context, input: any) => Promise<number>;
        }[];
    }) =>
        createFeatureGuard({
            featureCode,
            minimumLevel: options?.minimumLevel || PermissionLevel.READ,
            capability: options?.capability,
            resourceLimits: options?.resourceLimits
        })
};

/**
 * Helper function to check feature access without throwing errors
 */
export async function checkFeatureAccess(
    ctx: Context,
    featureCode: string,
    minimumLevel: PermissionLevel = PermissionLevel.READ,
    capability?: string
) {
    if (!ctx.user) {
        return { hasAccess: false, reason: "Authentication required" };
    }

    // Check if user is superadmin - superadmins bypass all feature restrictions
    const user = await ctx.prisma.user.findUnique({
        where: { id: ctx.user.id },
        select: { platformRoles: true }
    });

    if (user?.platformRoles === "SUPERADMIN") {
        return {
            hasAccess: true,
            permissionLevel: PermissionLevel.FULL,
            availableCapabilities: await featureAccessService.getAvailableCapabilities(ctx.user.id, featureCode),
            tierInfo: { currentTier: 999, requiredTierForFullAccess: 1 }
        };
    }

    // Use consolidated feature access for better capability support
    const consolidatedResult = await featureAccessService.checkConsolidatedFeatureAccess(
        ctx.user.id,
        featureCode,
        capability
    );

    return {
        hasAccess: consolidatedResult.hasAccess,
        permissionLevel: consolidatedResult.permissionLevel,
        reason: consolidatedResult.reason,
        availableCapabilities: consolidatedResult.availableCapabilities,
        restrictedCapabilities: consolidatedResult.restrictedCapabilities,
        limitations: consolidatedResult.limitations,
        tierInfo: consolidatedResult.tierInfo,
        upgradeRequired: consolidatedResult.upgradeRequired
    };
}