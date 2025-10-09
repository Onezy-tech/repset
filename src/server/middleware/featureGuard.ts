import { PermissionLevel } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { FeatureAccessError, FeatureLimitExceededError, featureAccessService } from "../services/features/featureAccessService";
import { Context } from "../trpc";

// Note: PermissionLevel.WRITE doesn't exist in Prisma schema
// Available levels are: NONE, READ, LIMITED, FULL

export interface FeatureGuardOptions {
    featureCode: string;
    minimumLevel?: PermissionLevel;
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
            // Check basic feature access
            await featureAccessService.requireFeatureAccess(
                ctx.user.id,
                options.featureCode,
                options.minimumLevel || PermissionLevel.READ
            );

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
                            gymId
                        );
                    }

                    await featureAccessService.requireResourceLimit(
                        ctx.user.id,
                        options.featureCode,
                        limit.resourceType,
                        currentCount
                    );
                }
            }

            return next();
        } catch (error) {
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
     * Guard for staff management features
     */
    staffManagement: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'ADVANCED_STAFF_MANAGEMENT',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL,
            resourceLimits: [{
                resourceType: 'maxStaff'
            }]
        }),

    /**
     * Guard for staff attendance tracking
     */
    staffAttendance: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'STAFF_ATTENDANCE_TRACKING',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL
        }),

    /**
     * Guard for staff payroll management
     */
    staffPayroll: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'STAFF_PAYROLL_MANAGEMENT',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL
        }),

    /**
     * Guard for member management features
     */
    memberManagement: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'ADVANCED_MEMBER_MANAGEMENT',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL,
            resourceLimits: [{
                resourceType: 'maxMembers'
            }]
        }),

    /**
     * Guard for member analytics
     */
    memberAnalytics: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'MEMBER_ANALYTICS',
            minimumLevel: options?.minimumLevel || PermissionLevel.READ
        }),

    /**
     * Guard for member measurement tracking
     */
    memberMeasurements: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'MEMBER_MEASUREMENT_TRACKING',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL
        }),

    /**
     * Guard for basic analytics
     */
    basicAnalytics: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'BASIC_ANALYTICS',
            minimumLevel: options?.minimumLevel || PermissionLevel.READ
        }),

    /**
     * Guard for advanced analytics
     */
    advancedAnalytics: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'ADVANCED_ANALYTICS',
            minimumLevel: options?.minimumLevel || PermissionLevel.READ
        }),

    /**
     * Guard for financial reports
     */
    financialReports: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'FINANCIAL_REPORTS',
            minimumLevel: options?.minimumLevel || PermissionLevel.READ
        }),

    /**
     * Guard for attendance analytics
     */
    attendanceAnalytics: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'ATTENDANCE_ANALYTICS',
            minimumLevel: options?.minimumLevel || PermissionLevel.READ
        }),

    /**
     * Guard for gym creation (checks gym limits)
     */
    gymCreation: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'BASIC_GYM_MANAGEMENT',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL,
            resourceLimits: [{
                resourceType: 'maxGyms'
            }]
        }),

    /**
     * Guard for API access
     */
    apiAccess: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'API_ACCESS',
            minimumLevel: options?.minimumLevel || PermissionLevel.READ,
            resourceLimits: [{
                resourceType: 'apiCallsPerMonth'
            }]
        }),

    /**
     * Guard for communication features
     */
    emailNotifications: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'EMAIL_NOTIFICATIONS',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL
        }),

    smsNotifications: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'SMS_NOTIFICATIONS',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL
        }),

    whatsappIntegration: (options?: { minimumLevel?: PermissionLevel }) =>
        createFeatureGuard({
            featureCode: 'WHATSAPP_INTEGRATION',
            minimumLevel: options?.minimumLevel || PermissionLevel.FULL
        }),

    /**
     * Custom feature guard
     */
    custom: (featureCode: string, options?: {
        minimumLevel?: PermissionLevel;
        resourceLimits?: {
            resourceType: string;
            countGetter?: (ctx: Context, input: any) => Promise<number>;
        }[];
    }) =>
        createFeatureGuard({
            featureCode,
            minimumLevel: options?.minimumLevel || PermissionLevel.READ,
            resourceLimits: options?.resourceLimits
        })
};

/**
 * Helper function to check feature access without throwing errors
 */
export async function checkFeatureAccess(
    ctx: Context,
    featureCode: string,
    minimumLevel: PermissionLevel = PermissionLevel.READ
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
        return { hasAccess: true, permissionLevel: PermissionLevel.FULL };
    }

    return await featureAccessService.checkFeatureAccess(
        ctx.user.id,
        featureCode,
        minimumLevel
    );
}