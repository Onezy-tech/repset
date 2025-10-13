import { ServiceContext } from "@/server/types/serviceContext";
import { PermissionLevel, PrismaClient } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { socketService } from "../../../../lib/socket/socketService";

export interface CreateFeatureDefinitionInput {
  code: string;
  name: string;
  description?: string;
  category: string;
  isCore?: boolean;
  requiredPlanTier?: number;
  metadata?: any; // Use any for Prisma JSON compatibility
}

// Enhanced metadata structure for consolidated features
export interface ConsolidatedFeatureMetadata {
  tierLimitations: Record<string, TierLimitation>; // Use string keys for JSON compatibility
  capabilities: Record<string, CapabilityDefinition>;
  config?: FeatureConfig;
}

export interface TierLimitation {
  maxMembers?: number;
  maxStaff?: number;
  maxLocations?: number;
  features: string[];
  restrictions: string[];
}

export interface CapabilityDefinition {
  requiredTier: number;
  description: string;
  dependsOn?: string[];
  isDefault?: boolean;
}



export interface FeatureConfig {
  supportsMultiTenant?: boolean;
  defaultPermissionLevel?: string;
  category?: string;
  requiresIntegration?: boolean;
}

export interface UpdateFeatureDefinitionInput {
  id: string;
  code?: string;
  name?: string;
  description?: string;
  category?: string;
  isCore?: boolean;
  requiredPlanTier?: number;
  metadata?: any; // Use any for Prisma JSON compatibility
}

export interface AssignFeatureToPlanInput {
  planId: string;
  featureId: string;
  isEnabled?: boolean;
  permissionLevel?: PermissionLevel;
  limitations?: any;
}

export interface BulkAssignFeaturesToPlanInput {
  planId: string;
  features: {
    featureId: string;
    isEnabled: boolean;
    permissionLevel: PermissionLevel;
    limitations?: any;
  }[];
}

export interface MoveFeatureBetweenPlansInput {
  featureId: string;
  fromPlanId: string;
  toPlanId: string;
  permissionLevel?: PermissionLevel;
  limitations?: any;
}

export interface BulkMoveFeaturesToPlanInput {
  featureIds: string[];
  fromPlanId: string;
  toPlanId: string;
  permissionLevel?: PermissionLevel;
  limitations?: any;
}

export interface FeatureAssignmentValidation {
  isValid: boolean;
  canAssign: boolean;
  reason?: string;
  tierCompatible: boolean;
  isCoreFeature: boolean;
  currentlyAssigned: boolean;
  requiredTier: number;
  planTier: number;
  validationMessages: string[];
}

export class FeatureManagementService {
  constructor(
    private prisma: PrismaClient,
    private userId: string
  ) { }

  /**
   * Create a new consolidated feature definition
   */
  async createFeatureDefinition(input: CreateFeatureDefinitionInput) {
    // Validate user is superadmin
    await this.validateSuperAdminAccess();

    // Check if feature code already exists
    const existingFeature = await this.prisma.featureDefinition.findUnique({
      where: { code: input.code }
    });

    if (existingFeature) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "Feature with this code already exists"
      });
    }

    // Validate consolidated feature metadata structure
    if (input.metadata) {
      this.validateConsolidatedMetadata(input.metadata);
    }

    // Create default consolidated metadata if not provided
    const defaultMetadata = input.metadata || {
      tierLimitations: {
        "1": {
          features: ["basic_functionality"],
          restrictions: []
        }
      },
      capabilities: {
        "basic_functionality": {
          requiredTier: 1,
          description: "Basic feature functionality",
          isDefault: true
        }
      },
      config: {
        supportsMultiTenant: true,
        defaultPermissionLevel: "FULL",
        category: input.category,
        requiresIntegration: false
      }
    };

    return this.prisma.featureDefinition.create({
      data: {
        code: input.code,
        name: input.name,
        description: input.description,
        category: input.category,
        isCore: input.isCore || false,
        requiredPlanTier: input.requiredPlanTier || 1,
        metadata: defaultMetadata
      }
    });
  }

  /**
   * Update an existing consolidated feature definition
   */
  async updateFeatureDefinition(input: UpdateFeatureDefinitionInput) {
    await this.validateSuperAdminAccess();

    const { id, ...updateData } = input;

    // If updating code, check for conflicts
    if (updateData.code) {
      const existingFeature = await this.prisma.featureDefinition.findFirst({
        where: {
          code: updateData.code,
          id: { not: id }
        }
      });

      if (existingFeature) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Feature with this code already exists"
        });
      }
    }

    // Validate consolidated metadata if provided
    if (updateData.metadata) {
      this.validateConsolidatedMetadata(updateData.metadata);
    }

    return this.prisma.featureDefinition.update({
      where: { id },
      data: updateData
    });
  }

  /**
   * Delete a feature definition
   */
  async deleteFeatureDefinition(featureId: string) {
    await this.validateSuperAdminAccess();

    const feature = await this.prisma.featureDefinition.findUnique({
      where: { id: featureId }
    });

    if (!feature) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Feature definition not found"
      });
    }

    if (feature.isCore) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Cannot delete core features"
      });
    }

    return this.prisma.featureDefinition.delete({
      where: { id: featureId }
    });
  }

  /**
   * Get all feature definitions
   */
  async getAllFeatureDefinitions() {
    return this.prisma.featureDefinition.findMany({
      orderBy: [
        { category: 'asc' },
        { requiredPlanTier: 'asc' },
        { name: 'asc' }
      ],
      include: {
        platformPlanFeatures: {
          include: {
            plan: {
              select: {
                id: true,
                name: true,
                tier: true
              }
            }
          }
        }
      }
    });
  }

  /**
   * Get features by category
   */
  async getFeaturesByCategory(category: string) {
    return this.prisma.featureDefinition.findMany({
      where: { category },
      orderBy: [
        { requiredPlanTier: 'asc' },
        { name: 'asc' }
      ]
    });
  }

  /**
   * Assign a consolidated feature to a platform plan with tier-based limitations
   */
  async assignFeatureToPlan(input: AssignFeatureToPlanInput) {
    await this.validateSuperAdminAccess();

    // Verify plan exists
    const plan = await this.prisma.platformPlan.findUnique({
      where: { id: input.planId }
    });

    if (!plan) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Platform plan not found"
      });
    }

    // Verify feature exists
    const feature = await this.prisma.featureDefinition.findUnique({
      where: { id: input.featureId }
    });

    if (!feature) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Feature definition not found"
      });
    }

    // Check if plan tier meets feature requirements
    if (plan.tier < feature.requiredPlanTier) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `Feature requires plan tier ${feature.requiredPlanTier} or higher, but plan is tier ${plan.tier}`
      });
    }

    // Generate tier-based limitations from feature metadata
    const tierBasedLimitations = this.generateTierBasedLimitations(feature, plan.tier);

    // Merge with any custom limitations provided
    const finalLimitations = {
      ...tierBasedLimitations,
      ...(input.limitations || {})
    };

    // Upsert the plan feature assignment
    const result = await this.prisma.platformPlanFeature.upsert({
      where: {
        planId_featureId: {
          planId: input.planId,
          featureId: input.featureId
        }
      },
      create: {
        planId: input.planId,
        featureId: input.featureId,
        isEnabled: input.isEnabled !== undefined ? input.isEnabled : true,
        permissionLevel: input.permissionLevel || PermissionLevel.FULL,
        limitations: finalLimitations
      },
      update: {
        isEnabled: input.isEnabled !== undefined ? input.isEnabled : true,
        permissionLevel: input.permissionLevel || PermissionLevel.FULL,
        limitations: finalLimitations
      },
      include: {
        feature: true,
        plan: true
      }
    });

    // Broadcast real-time update
    socketService.broadcastFeatureUpdate({
      id: `update_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      type: 'feature_assigned',
      timestamp: new Date(),
      userId: this.userId,
      userName: 'Super Admin', // You might want to get actual user name
      data: {
        featureId: input.featureId,
        planId: input.planId,
        operation: 'consolidated_feature_assignment'
      }
    });

    return result;
  }

  /**
   * Bulk assign features to a plan
   */
  async bulkAssignFeaturesToPlan(input: BulkAssignFeaturesToPlanInput) {
    await this.validateSuperAdminAccess();

    return this.prisma.$transaction(async (tx) => {
      // Verify plan exists
      const plan = await tx.platformPlan.findUnique({
        where: { id: input.planId }
      });

      if (!plan) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Platform plan not found"
        });
      }

      const results = [];

      for (const featureAssignment of input.features) {
        // Verify feature exists and meets tier requirements
        const feature = await tx.featureDefinition.findUnique({
          where: { id: featureAssignment.featureId }
        });

        if (!feature) {
          continue; // Skip non-existent features
        }

        if (plan.tier < feature.requiredPlanTier) {
          continue; // Skip features that require higher tier
        }

        // Upsert the assignment
        const result = await tx.platformPlanFeature.upsert({
          where: {
            planId_featureId: {
              planId: input.planId,
              featureId: featureAssignment.featureId
            }
          },
          create: {
            planId: input.planId,
            featureId: featureAssignment.featureId,
            isEnabled: featureAssignment.isEnabled,
            permissionLevel: featureAssignment.permissionLevel,
            limitations: featureAssignment.limitations || {}
          },
          update: {
            isEnabled: featureAssignment.isEnabled,
            permissionLevel: featureAssignment.permissionLevel,
            limitations: featureAssignment.limitations || {}
          },
          include: {
            feature: true
          }
        });

        results.push(result);
      }

      // Broadcast real-time update for bulk operation
      socketService.broadcastFeatureUpdate({
        id: `update_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        type: 'bulk_operation',
        timestamp: new Date(),
        userId: this.userId,
        userName: 'Super Admin',
        data: {
          featureIds: results.map(r => r.featureId),
          planId: input.planId,
          operation: 'bulk_assignment',
        }
      });

      return results;
    });
  }

  /**
   * Remove a feature from a platform plan
   */
  async removeFeatureFromPlan(planId: string, featureId: string) {
    await this.validateSuperAdminAccess();

    // Check if the feature is core - core features cannot be removed
    const feature = await this.prisma.featureDefinition.findUnique({
      where: { id: featureId }
    });

    if (feature?.isCore) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Cannot remove core features from plans"
      });
    }

    const result = await this.prisma.platformPlanFeature.deleteMany({
      where: {
        planId,
        featureId
      }
    });

    // Broadcast real-time update
    socketService.broadcastFeatureUpdate({
      id: `update_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      type: 'feature_removed',
      timestamp: new Date(),
      userId: this.userId,
      userName: 'Super Admin',
      data: {
        featureId,
        planId,
        operation: 'feature_removal',
      }
    });

    return result;
  }

  /**
   * Get all features for a specific platform plan
   */
  async getPlanFeatures(planId: string) {
    return this.prisma.platformPlanFeature.findMany({
      where: { planId },
      include: {
        feature: true
      },
      orderBy: {
        feature: {
          category: 'asc'
        }
      }
    });
  }

  /**
   * Get plan features grouped by category
   */
  async getPlanFeaturesGrouped(planId: string) {
    const planFeatures = await this.getPlanFeatures(planId);
    const grouped: Record<string, any[]> = {};

    planFeatures.forEach(pf => {
      if (pf.feature && pf.feature.category) {
        const category = pf.feature.category;
        if (!grouped[category]) {
          grouped[category] = [];
        }
        grouped[category]!.push(pf);
      }
    });

    return grouped;
  }

  /**
   * Initialize consolidated features for a new platform plan based on its tier
   */
  async initializePlanFeatures(planId: string) {
    await this.validateSuperAdminAccess();

    const plan = await this.prisma.platformPlan.findUnique({
      where: { id: planId }
    });

    if (!plan) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Platform plan not found"
      });
    }

    // Get all consolidated features that are available for this plan tier
    const availableFeatures = await this.prisma.featureDefinition.findMany({
      where: {
        requiredPlanTier: {
          lte: plan.tier
        }
      }
    });

    // Create feature assignments for all available consolidated features
    const featureAssignments = availableFeatures.map(feature => {
      // Determine permission level based on feature type and plan tier
      let permissionLevel: PermissionLevel;

      if (feature.isCore) {
        // Core features always get FULL permission regardless of tier
        permissionLevel = PermissionLevel.FULL;
      } else if (plan.tier >= feature.requiredPlanTier) {
        // Features that meet tier requirements get FULL permission
        permissionLevel = PermissionLevel.FULL;
      } else {
        // Features above plan tier get READ-only access (for preview/upgrade prompts)
        permissionLevel = PermissionLevel.READ;
      }

      // Generate tier-based limitations from consolidated feature metadata
      const tierBasedLimitations = this.generateTierBasedLimitations(feature, plan.tier);

      return {
        planId: planId,
        featureId: feature.id,
        isEnabled: feature.isCore || plan.tier >= feature.requiredPlanTier,
        permissionLevel,
        limitations: tierBasedLimitations
      };
    });

    await this.prisma.platformPlanFeature.createMany({
      data: featureAssignments,
      skipDuplicates: true
    });

    return this.getPlanFeatures(planId);
  }

  /**
   * Get feature usage analytics
   */
  async getFeatureUsageAnalytics(input: { timeRange?: string; category?: string }) {
    await this.validateSuperAdminAccess();

    const whereClause: any = {};
    if (input.category) {
      whereClause.category = input.category;
    }

    // Get all features with their plan assignments and subscription counts
    const features = await this.prisma.featureDefinition.findMany({
      where: whereClause,
      include: {
        platformPlanFeatures: {
          include: {
            plan: {
              include: {
                subscriptions: {
                  where: {
                    status: 'ACTIVE'
                  }
                }
              }
            }
          }
        }
      }
    });

    const analytics = features.map(feature => {
      const totalPlans = feature.platformPlanFeatures.length;
      const activePlans = feature.platformPlanFeatures.filter(pf => pf.isEnabled).length;

      const totalSubscriptions = feature.platformPlanFeatures.reduce(
        (sum, pf) => sum + pf.plan.subscriptions.length, 0
      );

      const activeSubscriptions = feature.platformPlanFeatures
        .filter(pf => pf.isEnabled)
        .reduce((sum, pf) => sum + pf.plan.subscriptions.length, 0);

      const usagePercentage = totalSubscriptions > 0 ? (activeSubscriptions / totalSubscriptions) * 100 : 0;

      const revenueImpact = feature.platformPlanFeatures
        .filter(pf => pf.isEnabled)
        .reduce((sum, pf) => {
          const planRevenue = pf.plan.subscriptions.length * pf.plan.price.toNumber();
          return sum + planRevenue;
        }, 0);

      // Calculate tier usage
      const tier1Usage = feature.platformPlanFeatures
        .filter(pf => pf.plan.tier === 1 && pf.isEnabled)
        .reduce((sum, pf) => sum + pf.plan.subscriptions.length, 0);

      const tier2Usage = feature.platformPlanFeatures
        .filter(pf => pf.plan.tier === 2 && pf.isEnabled)
        .reduce((sum, pf) => sum + pf.plan.subscriptions.length, 0);

      const tier3Usage = feature.platformPlanFeatures
        .filter(pf => pf.plan.tier === 3 && pf.isEnabled)
        .reduce((sum, pf) => sum + pf.plan.subscriptions.length, 0);

      return {
        featureId: feature.id,
        featureCode: feature.code,
        featureName: feature.name,
        category: feature.category,
        totalPlans,
        activePlans,
        totalSubscriptions,
        activeSubscriptions,
        usagePercentage,
        revenueImpact,
        tier1Usage,
        tier2Usage,
        tier3Usage
      };
    });

    // Sort by usage percentage descending
    return analytics.sort((a, b) => b.usagePercentage - a.usagePercentage);
  }

  /**
   * Get plan feature statistics
   */
  async getPlanFeatureStatistics() {
    await this.validateSuperAdminAccess();

    const plans = await this.prisma.platformPlan.findMany({
      include: {
        platformPlanFeatures: {
          include: {
            feature: true
          }
        },
        subscriptions: {
          where: {
            status: 'ACTIVE'
          }
        }
      }
    });

    return plans.map(plan => {
      const totalFeatures = plan.platformPlanFeatures.length;
      const coreFeatures = plan.platformPlanFeatures.filter(pf => pf.feature.isCore).length;
      const advancedFeatures = plan.platformPlanFeatures.filter(pf => !pf.feature.isCore).length;
      const subscriptions = plan.subscriptions.length;
      const revenue = subscriptions * plan.price.toNumber();

      return {
        planId: plan.id,
        planName: plan.name,
        tier: plan.tier,
        totalFeatures,
        coreFeatures,
        advancedFeatures,
        subscriptions,
        revenue
      };
    });
  }

  /**
   * Move a feature from one plan to another atomically
   */
  async moveFeatureBetweenPlans(input: MoveFeatureBetweenPlansInput) {
    await this.validateSuperAdminAccess();

    return this.prisma.$transaction(async (tx) => {
      // Validate both plans exist
      const [fromPlan, toPlan] = await Promise.all([
        tx.platformPlan.findUnique({ where: { id: input.fromPlanId } }),
        tx.platformPlan.findUnique({ where: { id: input.toPlanId } })
      ]);

      if (!fromPlan) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Source plan not found"
        });
      }

      if (!toPlan) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Target plan not found"
        });
      }

      // Validate feature exists
      const feature = await tx.featureDefinition.findUnique({
        where: { id: input.featureId }
      });

      if (!feature) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Feature not found"
        });
      }

      // Check if feature is core - core features cannot be moved
      if (feature.isCore) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Cannot move core features between plans"
        });
      }

      // Check tier compatibility for target plan
      if (toPlan.tier < feature.requiredPlanTier) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Feature requires plan tier ${feature.requiredPlanTier} or higher, but target plan is tier ${toPlan.tier}`
        });
      }

      // Check if feature is currently assigned to source plan
      const existingAssignment = await tx.platformPlanFeature.findUnique({
        where: {
          planId_featureId: {
            planId: input.fromPlanId,
            featureId: input.featureId
          }
        }
      });

      if (!existingAssignment) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Feature is not assigned to the source plan"
        });
      }

      // Remove from source plan
      await tx.platformPlanFeature.delete({
        where: {
          planId_featureId: {
            planId: input.fromPlanId,
            featureId: input.featureId
          }
        }
      });

      // Add to target plan (upsert in case it already exists)
      const newAssignment = await tx.platformPlanFeature.upsert({
        where: {
          planId_featureId: {
            planId: input.toPlanId,
            featureId: input.featureId
          }
        },
        create: {
          planId: input.toPlanId,
          featureId: input.featureId,
          isEnabled: true,
          permissionLevel: input.permissionLevel || existingAssignment.permissionLevel,
          limitations: input.limitations || existingAssignment.limitations
        },
        update: {
          isEnabled: true,
          permissionLevel: input.permissionLevel || existingAssignment.permissionLevel,
          limitations: input.limitations || existingAssignment.limitations
        },
        include: {
          feature: true,
          plan: true
        }
      });

      // Broadcast real-time update
      socketService.broadcastFeatureUpdate({
        id: `update_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        type: 'feature_moved',
        timestamp: new Date(),
        userId: this.userId,
        userName: 'Super Admin',
        data: {
          featureId: input.featureId,
          fromPlanId: input.fromPlanId,
          toPlanId: input.toPlanId,
          operation: 'feature_move',
        }
      });

      return {
        moved: newAssignment,
        fromPlan: fromPlan.name,
        toPlan: toPlan.name,
        feature: feature.name
      };
    });
  }

  /**
   * Bulk move features from one plan to another
   */
  async bulkMoveFeaturesToPlan(input: BulkMoveFeaturesToPlanInput) {
    await this.validateSuperAdminAccess();

    return this.prisma.$transaction(async (tx) => {
      // Validate both plans exist
      const [fromPlan, toPlan] = await Promise.all([
        tx.platformPlan.findUnique({ where: { id: input.fromPlanId } }),
        tx.platformPlan.findUnique({ where: { id: input.toPlanId } })
      ]);

      if (!fromPlan) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Source plan not found"
        });
      }

      if (!toPlan) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Target plan not found"
        });
      }

      const moved: any[] = [];
      const failed: any[] = [];

      for (const featureId of input.featureIds) {
        try {
          // Validate feature exists
          const feature = await tx.featureDefinition.findUnique({
            where: { id: featureId }
          });

          if (!feature) {
            failed.push({
              featureId,
              reason: "Feature not found"
            });
            continue;
          }

          // Skip core features
          if (feature.isCore) {
            failed.push({
              featureId,
              featureName: feature.name,
              reason: "Cannot move core features"
            });
            continue;
          }

          // Check tier compatibility
          if (toPlan.tier < feature.requiredPlanTier) {
            failed.push({
              featureId,
              featureName: feature.name,
              reason: `Requires tier ${feature.requiredPlanTier}, target plan is tier ${toPlan.tier}`
            });
            continue;
          }

          // Check if feature is assigned to source plan
          const existingAssignment = await tx.platformPlanFeature.findUnique({
            where: {
              planId_featureId: {
                planId: input.fromPlanId,
                featureId: featureId
              }
            }
          });

          if (!existingAssignment) {
            failed.push({
              featureId,
              featureName: feature.name,
              reason: "Not assigned to source plan"
            });
            continue;
          }

          // Remove from source plan
          await tx.platformPlanFeature.delete({
            where: {
              planId_featureId: {
                planId: input.fromPlanId,
                featureId: featureId
              }
            }
          });

          // Add to target plan
          const newAssignment = await tx.platformPlanFeature.upsert({
            where: {
              planId_featureId: {
                planId: input.toPlanId,
                featureId: featureId
              }
            },
            create: {
              planId: input.toPlanId,
              featureId: featureId,
              isEnabled: true,
              permissionLevel: input.permissionLevel || existingAssignment.permissionLevel,
              limitations: input.limitations || existingAssignment.limitations
            },
            update: {
              isEnabled: true,
              permissionLevel: input.permissionLevel || existingAssignment.permissionLevel,
              limitations: input.limitations || existingAssignment.limitations
            },
            include: {
              feature: true
            }
          });

          moved.push({
            featureId,
            featureName: feature.name,
            assignment: newAssignment
          });

        } catch (error) {
          failed.push({
            featureId,
            reason: error instanceof Error ? error.message : "Unknown error"
          });
        }
      }

      return {
        moved,
        failed,
        summary: {
          totalRequested: input.featureIds.length,
          successful: moved.length,
          failed: failed.length,
          fromPlan: fromPlan.name,
          toPlan: toPlan.name
        }
      };
    });
  }

  /**
   * Validate if a feature can be assigned to a plan
   */
  async validateFeatureAssignment(featureId: string, planId: string): Promise<FeatureAssignmentValidation> {
    await this.validateSuperAdminAccess();

    // Get feature and plan details
    const [feature, plan, existingAssignment] = await Promise.all([
      this.prisma.featureDefinition.findUnique({ where: { id: featureId } }),
      this.prisma.platformPlan.findUnique({ where: { id: planId } }),
      this.prisma.platformPlanFeature.findUnique({
        where: {
          planId_featureId: {
            planId,
            featureId
          }
        }
      })
    ]);

    const validationMessages: string[] = [];
    let isValid = true;
    let canAssign = true;
    let reason = "";

    // Check if feature exists
    if (!feature) {
      isValid = false;
      canAssign = false;
      reason = "Feature not found";
      validationMessages.push("The specified feature does not exist");
    }

    // Check if plan exists
    if (!plan) {
      isValid = false;
      canAssign = false;
      reason = "Plan not found";
      validationMessages.push("The specified plan does not exist");
    }

    if (!feature || !plan) {
      return {
        isValid,
        canAssign,
        reason,
        tierCompatible: false,
        isCoreFeature: false,
        currentlyAssigned: false,
        requiredTier: 0,
        planTier: 0,
        validationMessages
      };
    }

    const tierCompatible = plan.tier >= feature.requiredPlanTier;
    const isCoreFeature = feature.isCore;
    const currentlyAssigned = !!existingAssignment;

    // Check tier compatibility
    if (!tierCompatible) {
      canAssign = false;
      reason = `Feature requires plan tier ${feature.requiredPlanTier} or higher, but plan is tier ${plan.tier}`;
      validationMessages.push(`This feature requires a minimum plan tier of ${feature.requiredPlanTier}`);
      validationMessages.push(`The target plan "${plan.name}" is tier ${plan.tier}`);
    }

    // Check if already assigned
    if (currentlyAssigned) {
      validationMessages.push(`Feature is already assigned to plan "${plan.name}"`);
      if (existingAssignment.isEnabled) {
        validationMessages.push("Feature is currently enabled on this plan");
      } else {
        validationMessages.push("Feature is assigned but currently disabled on this plan");
      }
    }

    // Core feature information
    if (isCoreFeature) {
      validationMessages.push("This is a core feature and cannot be removed from plans");
    }

    // Success case
    if (tierCompatible && !currentlyAssigned) {
      validationMessages.push(`Feature can be assigned to plan "${plan.name}"`);
      validationMessages.push(`Plan tier ${plan.tier} meets the minimum requirement of ${feature.requiredPlanTier}`);
    }

    return {
      isValid,
      canAssign: canAssign && !currentlyAssigned,
      reason,
      tierCompatible,
      isCoreFeature,
      currentlyAssigned,
      requiredTier: feature.requiredPlanTier,
      planTier: plan.tier,
      validationMessages
    };
  }

  /**
   * Get upgrade opportunities based on feature usage patterns
   */
  async getUpgradeOpportunities() {
    await this.validateSuperAdminAccess();

    // Get active subscriptions with their admin profile, gym and plan details
    const subscriptions = await this.prisma.platformSubscription.findMany({
      where: {
        status: 'ACTIVE'
      },
      include: {
        adminProfile: {
          include: {
            createdGyms: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        plan: {
          include: {
            platformPlanFeatures: {
              include: {
                feature: true
              }
            }
          }
        }
      }
    });

    const opportunities = [];

    for (const subscription of subscriptions) {
      const gyms = subscription.adminProfile.createdGyms;
      const currentPlan = subscription.plan;

      // Skip if already on highest tier or no gyms
      if (currentPlan.tier >= 3 || gyms.length === 0) continue;

      // Use the first gym (primary gym) for analysis
      const gym = gyms[0];

      let suggestedTier = currentPlan.tier;
      let reason = '';
      let potentialRevenue = 0;

      // Check if they have multiple gyms but are on a lower tier
      if (gyms.length > 1 && currentPlan.tier === 1) {
        suggestedTier = Math.max(suggestedTier, 2);
        reason = reason || `Admin manages ${gyms.length} gyms, would benefit from multi-gym features`;
      }

      // Suggest tier 2 for basic plans (simple upgrade opportunity)
      if (currentPlan.tier === 1) {
        suggestedTier = 2;
        reason = reason || `Consider upgrading to access advanced analytics and staff management features`;
      }

      // If upgrade is suggested, calculate potential revenue
      if (suggestedTier > currentPlan.tier) {
        // Find a plan with the suggested tier
        const targetPlan = await this.prisma.platformPlan.findFirst({
          where: { tier: suggestedTier, status: 'ACTIVE' }
        });

        if (targetPlan && gym) {
          potentialRevenue = targetPlan.price.toNumber() - currentPlan.price.toNumber();

          opportunities.push({
            gymId: gym.id,
            gymName: gym.name,
            currentTier: currentPlan.tier,
            suggestedTier,
            reason,
            potentialRevenue,
            currentPlanId: currentPlan.id,
            suggestedPlanId: targetPlan.id
          });
        }
      }
    }

    // Sort by potential revenue descending
    return opportunities.sort((a, b) => b.potentialRevenue - a.potentialRevenue);
  }

  /**
   * Validate consolidated feature metadata structure
   */
  private validateConsolidatedMetadata(metadata: any) {
    if (!metadata.tierLimitations || typeof metadata.tierLimitations !== 'object') {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Consolidated features must have tierLimitations in metadata"
      });
    }

    if (!metadata.capabilities || typeof metadata.capabilities !== 'object') {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Consolidated features must have capabilities in metadata"
      });
    }

    // Validate that each tier limitation has required fields
    for (const [tier, limitation] of Object.entries(metadata.tierLimitations)) {
      const limitationObj = limitation as any;
      if (!limitationObj.features || !Array.isArray(limitationObj.features)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Tier ${tier} must have features array in tierLimitations`
        });
      }

      if (!limitationObj.restrictions || !Array.isArray(limitationObj.restrictions)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Tier ${tier} must have restrictions array in tierLimitations`
        });
      }
    }

    // Validate that each capability has required fields
    for (const [capabilityName, capability] of Object.entries(metadata.capabilities)) {
      const capabilityObj = capability as any;
      if (typeof capabilityObj.requiredTier !== 'number') {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Capability ${capabilityName} must have requiredTier number`
        });
      }

      if (!capabilityObj.description || typeof capabilityObj.description !== 'string') {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Capability ${capabilityName} must have description string`
        });
      }
    }
  }

  /**
   * Generate tier-based limitations from consolidated feature metadata
   */
  private generateTierBasedLimitations(feature: any, planTier: number): any {
    if (!feature.metadata || !feature.metadata.tierLimitations) {
      return {};
    }

    const metadata = feature.metadata;
    const tierLimitation = metadata.tierLimitations?.[planTier.toString()];

    if (!tierLimitation) {
      // If no specific tier limitation, use the highest available tier that's <= planTier
      const availableTiers = Object.keys(metadata.tierLimitations)
        .map(Number)
        .filter(tier => tier <= planTier)
        .sort((a, b) => b - a);

      if (availableTiers.length > 0) {
        const fallbackTier = availableTiers[0];
        return {
          tier: planTier,
          appliedTierConfig: fallbackTier,
          ...(fallbackTier !== undefined ? metadata.tierLimitations[fallbackTier.toString()] || {} : {}),
          availableCapabilities: this.getAvailableCapabilitiesForTier(metadata.capabilities, planTier)
        };
      }

      return {};
    }

    return {
      tier: planTier,
      appliedTierConfig: planTier,
      ...tierLimitation,
      availableCapabilities: this.getAvailableCapabilitiesForTier(metadata.capabilities, planTier)
    };
  }

  /**
   * Get available capabilities for a specific tier
   */
  private getAvailableCapabilitiesForTier(capabilities: Record<string, CapabilityDefinition>, tier: number): string[] {
    return Object.entries(capabilities)
      .filter(([_, capability]) => capability.requiredTier <= tier)
      .map(([capabilityName, _]) => capabilityName);
  }

  /**
   * Check if a capability is available for a specific tier
   */
  private isCapabilityAvailableForTier(capabilities: Record<string, CapabilityDefinition>, capabilityName: string, tier: number): boolean {
    const capability = capabilities[capabilityName];
    return capability ? capability.requiredTier <= tier : false;
  }

  /**
   * Get consolidated feature by code (helper method for migration)
   */
  async getConsolidatedFeatureByCode(code: string) {
    return this.prisma.featureDefinition.findUnique({
      where: { code },
      include: {
        platformPlanFeatures: {
          include: {
            plan: true
          }
        }
      }
    });
  }



  /**
   * Validate that the current user is a superadmin
   */
  private async validateSuperAdminAccess() {
    const user = await this.prisma.user.findUnique({
      where: { id: this.userId },
      select: { platformRoles: true }
    });

    if (!user || user.platformRoles !== "SUPERADMIN") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Superadmin access required"
      });
    }
  }
}

/**
 * Factory function to create feature management service
 */
export function createFeatureManagementService(ctx: ServiceContext) {
  return new FeatureManagementService(ctx.prisma, ctx.user.id);
}