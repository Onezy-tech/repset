import { router, adminProcedure } from "@/server/api/trpc";
import { createPermissionService } from "@/server/services/permissions/permissionService";
import { PermissionLevel } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

// Input validation schemas
const checkFeatureAccessSchema = z.object({
  featureCode: z.string().min(1),
});

const checkMultipleFeaturesSchema = z.object({
  featureCodes: z.array(z.string().min(1)).min(1).max(50),
});

const requireFeatureAccessSchema = z.object({
  featureCode: z.string().min(1),
  minimumLevel: z.nativeEnum(PermissionLevel).default(PermissionLevel.READ),
});

const checkResourceLimitSchema = z.object({
  featureCode: z.string().min(1),
  resourceType: z.string().min(1),
  currentCount: z.number().int().min(0),
});

/**
 * Permission Check Router
 * 
 * Provides permission checking functionality for gym admins:
 * - Check access to specific features based on subscription plan
 * - Validate feature permissions and permission levels
 * - Check resource limits and quotas
 * - Get admin's available features and subscription info
 */
export const permissionCheckRouter = router({
  /**
   * Check if admin has access to a specific feature
   * Admin only - checks based on their platform subscription
   */
  checkFeatureAccess: adminProcedure
    .input(checkFeatureAccessSchema)
    .query(async ({ ctx, input }) => {
      try {
        if (!ctx.adminProfile?.id) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Admin profile required"
          });
        }

        const service = createPermissionService(ctx.prisma);
        const permission = await service.checkFeatureAccess(ctx.adminProfile.id, input.featureCode);

        return {
          success: true,
          data: permission,
          message: permission.hasAccess ? "Feature access granted" : "Feature access denied"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to check feature access",
          cause: error
        });
      }
    }),

  /**
   * Check access to multiple features at once
   * Admin only - efficient batch permission checking
   */
  checkMultipleFeatures: adminProcedure
    .input(checkMultipleFeaturesSchema)
    .query(async ({ ctx, input }) => {
      try {
        if (!ctx.adminProfile?.id) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Admin profile required"
          });
        }

        const service = createPermissionService(ctx.prisma);
        const permissions = await service.checkMultipleFeatures(ctx.adminProfile.id, input.featureCodes);

        return {
          success: true,
          data: permissions,
          message: `Checked access to ${input.featureCodes.length} features`
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to check multiple features",
          cause: error
        });
      }
    }),

  /**
   * Require feature access (throws error if not accessible)
   * Admin only - for protecting sensitive operations
   */
  requireFeatureAccess: adminProcedure
    .input(requireFeatureAccessSchema)
    .query(async ({ ctx, input }) => {
      try {
        if (!ctx.adminProfile?.id) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Admin profile required"
          });
        }

        const service = createPermissionService(ctx.prisma);
        const permission = await service.requireFeatureAccess(
          ctx.adminProfile.id, 
          input.featureCode, 
          input.minimumLevel
        );

        return {
          success: true,
          data: permission,
          message: "Feature access validated"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to validate feature access",
          cause: error
        });
      }
    }),

  /**
   * Get admin's complete permission information
   * Admin only - returns subscription details and available features
   */
  getMyPermissions: adminProcedure
    .query(async ({ ctx }) => {
      try {
        if (!ctx.adminProfile?.id) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Admin profile required"
          });
        }

        const service = createPermissionService(ctx.prisma);
        const permissionInfo = await service.getAdminPermissionInfo(ctx.adminProfile.id);

        return {
          success: true,
          data: permissionInfo,
          message: "Permission information retrieved successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to retrieve permission information",
          cause: error
        });
      }
    }),

  /**
   * Get all available features for admin
   * Admin only - returns features based on subscription plan
   */
  getMyFeatures: adminProcedure
    .query(async ({ ctx }) => {
      try {
        if (!ctx.adminProfile?.id) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Admin profile required"
          });
        }

        const service = createPermissionService(ctx.prisma);
        const features = await service.getAdminFeatures(ctx.adminProfile.id);

        return {
          success: true,
          data: features,
          message: "Available features retrieved successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to retrieve available features",
          cause: error
        });
      }
    }),

  /**
   * Get features grouped by category
   * Admin only - organized view of available features
   */
  getMyFeaturesGrouped: adminProcedure
    .query(async ({ ctx }) => {
      try {
        if (!ctx.adminProfile?.id) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Admin profile required"
          });
        }

        const service = createPermissionService(ctx.prisma);
        const groupedFeatures = await service.getAdminFeaturesGrouped(ctx.adminProfile.id);

        return {
          success: true,
          data: groupedFeatures,
          message: "Grouped features retrieved successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to retrieve grouped features",
          cause: error
        });
      }
    }),

  /**
   * Check resource limit for a specific feature
   * Admin only - validates if admin can create more resources
   */
  checkResourceLimit: adminProcedure
    .input(checkResourceLimitSchema)
    .query(async ({ ctx, input }) => {
      try {
        if (!ctx.adminProfile?.id) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Admin profile required"
          });
        }

        const service = createPermissionService(ctx.prisma);
        const limitInfo = await service.checkResourceLimit(
          ctx.adminProfile.id,
          input.featureCode,
          input.resourceType,
          input.currentCount
        );

        return {
          success: true,
          data: limitInfo,
          message: limitInfo.canCreate ? "Resource creation allowed" : "Resource limit reached"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to check resource limit",
          cause: error
        });
      }
    }),

  /**
   * Validate that admin has an active subscription
   * Admin only - checks subscription status
   */
  validateActiveSubscription: adminProcedure
    .query(async ({ ctx }) => {
      try {
        if (!ctx.adminProfile?.id) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Admin profile required"
          });
        }

        const service = createPermissionService(ctx.prisma);
        const isActive = await service.validateActiveSubscription(ctx.adminProfile.id);

        return {
          success: true,
          data: { isActive },
          message: isActive ? "Subscription is active" : "No active subscription found"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to validate subscription status",
          cause: error
        });
      }
    }),
});