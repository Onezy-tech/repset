import { router, superAdminProcedure } from "@/server/api/trpc";
import { createFeatureManagementService } from "@/server/services/superAdmin/features/featureManagementService";
import { PermissionLevel } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

// Input validation schemas
// Enhanced validation schemas for consolidated features
const tierLimitationSchema = z.object({
  maxMembers: z.number().optional(),
  maxStaff: z.number().optional(),
  maxLocations: z.number().optional(),
  features: z.array(z.string()),
  restrictions: z.array(z.string())
});

const capabilityDefinitionSchema = z.object({
  requiredTier: z.number().int().min(1).max(10),
  description: z.string().min(1),
  dependsOn: z.array(z.string()).optional(),
  isDefault: z.boolean().optional()
});

const consolidatedFeatureMetadataSchema = z.object({
  tierLimitations: z.record(z.string(), tierLimitationSchema),
  capabilities: z.record(z.string(), capabilityDefinitionSchema),
  config: z.object({
    supportsMultiTenant: z.boolean().optional(),
    defaultPermissionLevel: z.string().optional(),
    category: z.string().optional(),
    requiresIntegration: z.boolean().optional()
  }).optional()
});

const createFeatureDefinitionSchema = z.object({
  code: z.string().min(1).max(100).regex(/^[A-Z][A-Z0-9_]*$/, "Code must be uppercase with underscores"),
  name: z.string().min(1).max(200),
  description: z.string().optional(),
  category: z.string().min(1).max(100),
  isCore: z.boolean().default(false),
  requiredPlanTier: z.number().int().min(1).max(10).default(1),
  metadata: consolidatedFeatureMetadataSchema.optional()
});

const updateFeatureDefinitionSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1).max(100).regex(/^[A-Z][A-Z0-9_]*$/, "Code must be uppercase with underscores").optional(),
  name: z.string().min(1).max(200).optional(),
  description: z.string().optional(),
  category: z.string().min(1).max(100).optional(),
  isCore: z.boolean().optional(),
  requiredPlanTier: z.number().int().min(1).max(10).optional(),
  metadata: consolidatedFeatureMetadataSchema.optional()
});

const assignFeatureToPlanSchema = z.object({
  planId: z.string().min(1),
  featureId: z.string().min(1),
  isEnabled: z.boolean().default(true),
  permissionLevel: z.nativeEnum(PermissionLevel).default(PermissionLevel.FULL),
  limitations: z.any().optional()
});

const bulkAssignFeaturesToPlanSchema = z.object({
  planId: z.string().min(1),
  features: z.array(z.object({
    featureId: z.string().min(1),
    isEnabled: z.boolean(),
    permissionLevel: z.nativeEnum(PermissionLevel),
    limitations: z.any().optional()
  }))
});

const removeFeatureFromPlanSchema = z.object({
  planId: z.string().min(1),
  featureId: z.string().min(1)
});

const moveFeatureBetweenPlansSchema = z.object({
  featureId: z.string().min(1),
  fromPlanId: z.string().min(1),
  toPlanId: z.string().min(1),
  permissionLevel: z.nativeEnum(PermissionLevel).optional(),
  limitations: z.any().optional()
});

const bulkMoveFeaturesToPlanSchema = z.object({
  featureIds: z.array(z.string().min(1)),
  fromPlanId: z.string().min(1),
  toPlanId: z.string().min(1),
  permissionLevel: z.nativeEnum(PermissionLevel).optional(),
  limitations: z.any().optional()
});

const validateFeatureAssignmentSchema = z.object({
  featureId: z.string().min(1),
  planId: z.string().min(1)
});

/**
 * Helper function to transform tRPC context to ServiceContext
 */
function createServiceContext(ctx: any) {
  if (!ctx.user?.id) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "User authentication required"
    });
  }

  return {
    prisma: ctx.prisma,
    user: {
      id: ctx.user.id,
      clerkId: ctx.user.clerkId,
    },
    requestId: ctx.requestId,
  };
}

/**
 * Feature Management Router
 * 
 * Provides comprehensive feature management functionality for superadmins:
 * - Create, update, and delete feature definitions
 * - Assign features to platform plans with permissions and limitations
 * - Bulk feature assignment operations
 * - View and manage plan feature configurations
 */
export const featureManagementRouter = router({
  /**
   * Create a new feature definition
   * Superadmin only - defines new features that can be assigned to plans
   */
  createFeatureDefinition: superAdminProcedure
    .input(createFeatureDefinitionSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        const feature = await service.createFeatureDefinition(input);

        return {
          success: true,
          data: feature,
          message: "Feature definition created successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create feature definition",
          cause: error
        });
      }
    }),

  /**
   * Update an existing feature definition
   * Superadmin only - modifies feature properties and requirements
   */
  updateFeatureDefinition: superAdminProcedure
    .input(updateFeatureDefinitionSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        const feature = await service.updateFeatureDefinition(input);

        return {
          success: true,
          data: feature,
          message: "Feature definition updated successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update feature definition",
          cause: error
        });
      }
    }),

  /**
   * Delete a feature definition
   * Superadmin only - removes feature (cannot delete core features)
   */
  deleteFeatureDefinition: superAdminProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        await service.deleteFeatureDefinition(input.id);

        return {
          success: true,
          message: "Feature definition deleted successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to delete feature definition",
          cause: error
        });
      }
    }),

  /**
   * Get all feature definitions
   * Superadmin only - returns all available features with plan assignments
   */
  getAllFeatureDefinitions: superAdminProcedure
    .query(async ({ ctx }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        const features = await service.getAllFeatureDefinitions();

        return {
          success: true,
          data: features,
          message: "Feature definitions retrieved successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to retrieve feature definitions",
          cause: error
        });
      }
    }),

  /**
   * Get features by category
   * Superadmin only - returns features filtered by category
   */
  getFeaturesByCategory: superAdminProcedure
    .input(z.object({ category: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        const features = await service.getFeaturesByCategory(input.category);

        return {
          success: true,
          data: features,
          message: `Features in category '${input.category}' retrieved successfully`
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to retrieve features by category",
          cause: error
        });
      }
    }),

  /**
   * Assign a feature to a platform plan
   * Superadmin only - adds feature to plan with specific permissions and limitations
   */
  assignFeatureToPlan: superAdminProcedure
    .input(assignFeatureToPlanSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        const assignment = await service.assignFeatureToPlan(input);

        return {
          success: true,
          data: assignment,
          message: "Feature assigned to plan successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to assign feature to plan",
          cause: error
        });
      }
    }),

  /**
   * Bulk assign features to a platform plan
   * Superadmin only - assigns multiple features to a plan in one operation
   */
  bulkAssignFeaturesToPlan: superAdminProcedure
    .input(bulkAssignFeaturesToPlanSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        const assignments = await service.bulkAssignFeaturesToPlan(input);

        return {
          success: true,
          data: assignments,
          message: `${assignments.length} features assigned to plan successfully`
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to bulk assign features to plan",
          cause: error
        });
      }
    }),

  /**
   * Remove a feature from a platform plan
   * Superadmin only - removes feature assignment from plan (cannot remove core features)
   */
  removeFeatureFromPlan: superAdminProcedure
    .input(removeFeatureFromPlanSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        await service.removeFeatureFromPlan(input.planId, input.featureId);

        return {
          success: true,
          message: "Feature removed from plan successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to remove feature from plan",
          cause: error
        });
      }
    }),

  /**
   * Get all features for a specific platform plan
   * Superadmin only - returns features assigned to a plan with their configurations
   */
  getPlanFeatures: superAdminProcedure
    .input(z.object({ planId: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        const features = await service.getPlanFeatures(input.planId);

        return {
          success: true,
          data: features,
          message: "Plan features retrieved successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to retrieve plan features",
          cause: error
        });
      }
    }),

  /**
   * Get plan features grouped by category
   * Superadmin only - returns plan features organized by category
   */
  getPlanFeaturesGrouped: superAdminProcedure
    .input(z.object({ planId: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        const groupedFeatures = await service.getPlanFeaturesGrouped(input.planId);

        return {
          success: true,
          data: groupedFeatures,
          message: "Grouped plan features retrieved successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to retrieve grouped plan features",
          cause: error
        });
      }
    }),

  /**
   * Initialize features for a platform plan based on its tier
   * Superadmin only - auto-assigns appropriate features when creating a new plan
   */
  initializePlanFeatures: superAdminProcedure
    .input(z.object({ planId: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        const features = await service.initializePlanFeatures(input.planId);

        return {
          success: true,
          data: features,
          message: "Plan features initialized successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to initialize plan features",
          cause: error
        });
      }
    }),

  /**
   * Get feature usage analytics
   * Superadmin only - returns analytics on feature adoption and usage patterns
   */
  getFeatureUsageAnalytics: superAdminProcedure
    .input(z.object({
      timeRange: z.string().optional(),
      category: z.string().optional()
    }))
    .query(async ({ ctx, input }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        const analytics = await service.getFeatureUsageAnalytics(input);

        return {
          success: true,
          data: analytics,
          message: "Feature usage analytics retrieved successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to retrieve feature usage analytics",
          cause: error
        });
      }
    }),

  /**
   * Get plan feature statistics
   * Superadmin only - returns statistics about feature distribution across plans
   */
  getPlanFeatureStatistics: superAdminProcedure
    .query(async ({ ctx }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        const statistics = await service.getPlanFeatureStatistics();

        return {
          success: true,
          data: statistics,
          message: "Plan feature statistics retrieved successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to retrieve plan feature statistics",
          cause: error
        });
      }
    }),

  /**
   * Get upgrade opportunities
   * Superadmin only - identifies potential upgrade opportunities based on feature usage
   */
  getUpgradeOpportunities: superAdminProcedure
    .query(async ({ ctx }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        const opportunities = await service.getUpgradeOpportunities();

        return {
          success: true,
          data: opportunities,
          message: "Upgrade opportunities retrieved successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to retrieve upgrade opportunities",
          cause: error
        });
      }
    }),

  /**
   * Move a feature from one plan to another
   * Superadmin only - atomically moves feature assignment between plans
   */
  moveFeatureBetweenPlans: superAdminProcedure
    .input(moveFeatureBetweenPlansSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        const result = await service.moveFeatureBetweenPlans(input);

        return {
          success: true,
          data: result,
          message: "Feature moved between plans successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to move feature between plans",
          cause: error
        });
      }
    }),

  /**
   * Bulk move features from one plan to another
   * Superadmin only - moves multiple features between plans in a single transaction
   */
  bulkMoveFeaturesToPlan: superAdminProcedure
    .input(bulkMoveFeaturesToPlanSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        const result = await service.bulkMoveFeaturesToPlan(input);

        return {
          success: true,
          data: result,
          message: `${result.moved.length} features moved successfully, ${result.failed.length} failed`
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to bulk move features between plans",
          cause: error
        });
      }
    }),

  /**
   * Validate feature assignment to a plan
   * Superadmin only - checks if a feature can be assigned to a plan and returns validation details
   */
  validateFeatureAssignment: superAdminProcedure
    .input(validateFeatureAssignmentSchema)
    .query(async ({ ctx, input }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        const validation = await service.validateFeatureAssignment(input.featureId, input.planId);

        return {
          success: true,
          data: validation,
          message: "Feature assignment validation completed"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to validate feature assignment",
          cause: error
        });
      }
    }),

  /**
   * Get consolidated feature by code
   * Superadmin only - retrieves a consolidated feature with its metadata and plan assignments
   */
  getConsolidatedFeatureByCode: superAdminProcedure
    .input(z.object({ code: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      try {
        const service = createFeatureManagementService(createServiceContext(ctx));
        const feature = await service.getConsolidatedFeatureByCode(input.code);

        if (!feature) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Consolidated feature not found"
          });
        }

        return {
          success: true,
          data: feature,
          message: "Consolidated feature retrieved successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to retrieve consolidated feature",
          cause: error
        });
      }
    }),
});