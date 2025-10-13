/**
 * User Permissions Router
 * 
 * Provides endpoints for user permission and subscription data
 */

import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, router } from "../../trpc";

export const userPermissionsRouter = router({
    /**
     * Get user's subscription information
     */
    getSubscription: protectedProcedure
        .query(async ({ ctx }) => {
            try {
                // For now, return mock data - replace with actual subscription logic
                return {
                    hasActiveSubscription: true,
                    subscription: {
                        id: "sub_mock",
                        status: "active",
                        planId: "plan_basic",
                        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
                    },
                    planName: "Basic Plan",
                    planTier: 1,
                };
            } catch (error) {
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to fetch subscription data",
                });
            }
        }),

    /**
     * Get user's permissions
     */
    getPermissions: protectedProcedure
        .query(async ({ ctx }) => {
            try {
                // For now, return mock data based on user role - replace with actual permission logic
                const isAdmin = ctx.user.platformRoles === "ADMIN" || ctx.user.platformRoles === "SUPERADMIN";

                return {
                    canManageMembers: true,
                    canManageStaff: isAdmin,
                    canViewAnalytics: true,
                    canManageFinances: isAdmin,
                    canManageMultipleGyms: isAdmin,
                };
            } catch (error) {
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to fetch permissions data",
                });
            }
        }),

    /**
     * Check access to a specific feature
     */
    checkFeatureAccess: protectedProcedure
        .input(z.object({
            featureName: z.string(),
            gymId: z.string().optional(),
        }))
        .query(async ({ ctx, input }) => {
            try {
                // For now, return mock data - replace with actual feature access logic
                const hasAccess = true; // Allow access to prevent breaking existing functionality

                return {
                    hasAccess,
                    reason: hasAccess ? "Access granted" : "Feature not available in current plan",
                };
            } catch (error) {
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to check feature access",
                });
            }
        }),

    /**
     * Check multiple permissions at once
     */
    checkBulkPermissions: protectedProcedure
        .input(z.object({
            permissions: z.array(z.string()),
            gymId: z.string().optional(),
        }))
        .query(async ({ ctx, input }) => {
            try {
                // For now, return mock data - replace with actual bulk permission logic
                const permissions: Record<string, boolean> = {};

                for (const permission of input.permissions) {
                    permissions[permission] = true; // Allow all permissions for now
                }

                return permissions;
            } catch (error) {
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to check bulk permissions",
                });
            }
        }),
});