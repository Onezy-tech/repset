import { ServiceContext } from "@/server/types/serviceContext";
import { PermissionLevel, PrismaClient } from "@prisma/client";
import { TRPCError } from "@trpc/server";

export interface CreateFeatureDefinitionInput {
  code: string;
  name: string;
  description?: string;
  category: string;
  isCore?: boolean;
  requiredPlanTier?: number;
  metadata?: any;
}

export interface UpdateFeatureDefinitionInput {
  id: string;
  code?: string;
  name?: string;
  description?: string;
  category?: string;
  isCore?: boolean;
  requiredPlanTier?: number;
  metadata?: any;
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

export class FeatureManagementService {
  constructor(
    private prisma: PrismaClient,
    private userId: string
  ) { }

  /**
   * Create a new feature definition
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

    return this.prisma.featureDefinition.create({
      data: {
        code: input.code,
        name: input.name,
        description: input.description,
        category: input.category,
        isCore: input.isCore || false,
        requiredPlanTier: input.requiredPlanTier || 1,
        metadata: input.metadata || {}
      }
    });
  }

  /**
   * Update an existing feature definition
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
   * Assign a feature to a platform plan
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

    // Upsert the plan feature assignment
    return this.prisma.platformPlanFeature.upsert({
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
        limitations: input.limitations || {}
      },
      update: {
        isEnabled: input.isEnabled !== undefined ? input.isEnabled : true,
        permissionLevel: input.permissionLevel || PermissionLevel.FULL,
        limitations: input.limitations || {}
      },
      include: {
        feature: true,
        plan: true
      }
    });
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

    return this.prisma.platformPlanFeature.deleteMany({
      where: {
        planId,
        featureId
      }
    });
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
   * Initialize features for a new platform plan based on its tier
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

    // Get all features that are available for this plan tier
    const availableFeatures = await this.prisma.featureDefinition.findMany({
      where: {
        requiredPlanTier: {
          lte: plan.tier
        }
      }
    });

    // Create feature assignments for all available features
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

      // Apply feature limitations based on plan tier and metadata
      let limitations = {};
      if (feature.metadata && typeof feature.metadata === 'object') {
        const metadata = feature.metadata as any;
        if (metadata.limitations && metadata.limitations[plan.tier]) {
          limitations = metadata.limitations[plan.tier];
        }
      }

      return {
        planId: planId,
        featureId: feature.id,
        isEnabled: feature.isCore || plan.tier >= feature.requiredPlanTier,
        permissionLevel,
        limitations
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