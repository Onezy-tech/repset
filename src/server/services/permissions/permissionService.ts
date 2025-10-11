import { PermissionLevel, PrismaClient } from "@prisma/client";
import { TRPCError } from "@trpc/server";

export interface AdminPermissionInfo {
  adminId: string;
  subscription?: {
    id: string;
    planId: string;
    plan: {
      id: string;
      name: string;
      tier: number;
      // Normalized features from platformPlanFeatures relation
      features: {
        featureId: string;
        feature: {
          code: string;
          name: string;
          category: string;
        };
        isEnabled: boolean;
        permissionLevel: PermissionLevel;
        limitations: any;
      }[];
    };
    status: string;
    trialStatus: string;
  };
}

export interface FeaturePermission {
  hasAccess: boolean;
  permissionLevel: PermissionLevel;
  limitations: any;
  reason?: string;
}

export class PermissionService {
  constructor(
    private prisma: PrismaClient
  ) { }

  /**
   * Check if subscription provides access to features
   * Access is granted if:
   * - Subscription status is ACTIVE, OR
   * - Trial status is ACTIVE or EXPIRING_SOON
   */
  private isSubscriptionAccessible(subscription: { status: string; trialStatus: string }): boolean {
    // Active subscription always has access
    if (subscription.status === 'ACTIVE') {
      return true;
    }

    // Trial users have access if trial is active or expiring soon
    if (subscription.trialStatus === 'ACTIVE' || subscription.trialStatus === 'EXPIRING_SOON') {
      return true;
    }

    return false;
  }

  /**
   * Check if an admin has access to a specific feature
   */
  async checkFeatureAccess(
    adminId: string,
    featureCode: string
  ): Promise<FeaturePermission> {
    try {
      // Get admin's subscription and plan details
      const adminInfo = await this.getAdminPermissionInfo(adminId);

      if (!adminInfo.subscription) {
        return {
          hasAccess: false,
          permissionLevel: PermissionLevel.NONE,
          limitations: {},
          reason: "No active subscription found"
        };
      }

      // Check if subscription is active or on trial
      if (!this.isSubscriptionAccessible(adminInfo.subscription)) {
        return {
          hasAccess: false,
          permissionLevel: PermissionLevel.NONE,
          limitations: {},
          reason: `Subscription status is ${adminInfo.subscription.status}`
        };
      }

      // Find the feature in the plan
      const planFeature = adminInfo.subscription.plan.features.find(
        f => f.feature.code === featureCode
      );

      if (!planFeature) {
        // Check if it's a core feature that should be available
        const feature = await this.prisma.featureDefinition.findUnique({
          where: { code: featureCode }
        });

        if (feature?.isCore) {
          return {
            hasAccess: true,
            permissionLevel: PermissionLevel.FULL,
            limitations: {},
            reason: "Core feature - always available"
          };
        }

        return {
          hasAccess: false,
          permissionLevel: PermissionLevel.NONE,
          limitations: {},
          reason: "Feature not included in current plan"
        };
      }

      // Check if feature is enabled
      if (!planFeature.isEnabled) {
        return {
          hasAccess: false,
          permissionLevel: PermissionLevel.NONE,
          limitations: planFeature.limitations,
          reason: "Feature is disabled for this plan"
        };
      }

      return {
        hasAccess: true,
        permissionLevel: planFeature.permissionLevel,
        limitations: planFeature.limitations,
        reason: "Access granted"
      };

    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error checking feature access:", error);
      return {
        hasAccess: false,
        permissionLevel: PermissionLevel.NONE,
        limitations: {},
        reason: "Error checking permissions"
      };
    }
  }

  /**
   * Check multiple features at once
   */
  async checkMultipleFeatures(
    adminId: string,
    featureCodes: string[]
  ): Promise<Record<string, FeaturePermission>> {
    const results: Record<string, FeaturePermission> = {};

    for (const featureCode of featureCodes) {
      results[featureCode] = await this.checkFeatureAccess(adminId, featureCode);
    }

    return results;
  }

  /**
   * Require feature access (throws error if not accessible)
   */
  async requireFeatureAccess(
    adminId: string,
    featureCode: string,
    minimumLevel: PermissionLevel = PermissionLevel.READ
  ): Promise<FeaturePermission> {
    const permission = await this.checkFeatureAccess(adminId, featureCode);

    if (!permission.hasAccess) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: `Access denied to feature '${featureCode}': ${permission.reason}`
      });
    }

    // Check permission level hierarchy
    const levelHierarchy = {
      [PermissionLevel.NONE]: 0,
      [PermissionLevel.READ]: 1,
      [PermissionLevel.LIMITED]: 2,
      [PermissionLevel.FULL]: 3
    };

    if (levelHierarchy[permission.permissionLevel] < levelHierarchy[minimumLevel]) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: `Insufficient permission level for feature '${featureCode}'. Required: ${minimumLevel}, Current: ${permission.permissionLevel}`
      });
    }

    return permission;
  }

  /**
   * Get admin's complete permission information
   */
  async getAdminPermissionInfo(adminId: string): Promise<AdminPermissionInfo> {
    const admin = await this.prisma.adminProfile.findUnique({
      where: { id: adminId },
      include: {
        platformSubscription: {
          include: {
            plan: {
              include: {
                platformPlanFeatures: {
                  include: {
                    feature: true
                  },
                  where: {
                    isEnabled: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!admin) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Admin profile not found"
      });
    }

    const result: AdminPermissionInfo = {
      adminId: adminId
    };

    if (admin.platformSubscription) {
      result.subscription = {
        id: admin.platformSubscription.id,
        planId: admin.platformSubscription.planId,
        plan: {
          id: admin.platformSubscription.plan.id,
          name: admin.platformSubscription.plan.name,
          tier: admin.platformSubscription.plan.tier,
          features: admin.platformSubscription.plan.platformPlanFeatures.map(ppf => ({
            featureId: ppf.featureId,
            feature: {
              code: ppf.feature.code,
              name: ppf.feature.name,
              category: ppf.feature.category
            },
            isEnabled: ppf.isEnabled,
            permissionLevel: ppf.permissionLevel,
            limitations: ppf.limitations
          }))
        },
        status: admin.platformSubscription.status,
        trialStatus: admin.platformSubscription.trialStatus
      };
    }

    return result;
  }

  /**
   * Get all available features for an admin
   */
  async getAdminFeatures(adminId: string) {
    const adminInfo = await this.getAdminPermissionInfo(adminId);

    if (!adminInfo.subscription) {
      // Return only core features if no subscription
      const coreFeatures = await this.prisma.featureDefinition.findMany({
        where: { isCore: true },
        orderBy: [
          { category: 'asc' },
          { name: 'asc' }
        ]
      });

      return coreFeatures.map(feature => ({
        ...feature,
        hasAccess: true,
        permissionLevel: PermissionLevel.FULL,
        limitations: {}
      }));
    }

    // Get features from subscription plan
    return adminInfo.subscription.plan.features.map(pf => ({
      ...pf.feature,
      hasAccess: pf.isEnabled,
      permissionLevel: pf.permissionLevel,
      limitations: pf.limitations
    }));
  }

  /**
   * Get features grouped by category for an admin
   */
  async getAdminFeaturesGrouped(adminId: string) {
    const features = await this.getAdminFeatures(adminId);
    const grouped: Record<string, any[]> = {};

    features.forEach(feature => {
      if (!grouped[feature.category]) {
        grouped[feature.category] = [];
      }
      grouped[feature.category]?.push(feature);
    });

    return grouped;
  }

  /**
   * Check if admin can create additional resources based on limitations
   */
  async checkResourceLimit(
    adminId: string,
    featureCode: string,
    resourceType: string,
    currentCount: number
  ): Promise<{ canCreate: boolean; limit?: number; remaining?: number }> {
    const permission = await this.checkFeatureAccess(adminId, featureCode);

    if (!permission.hasAccess) {
      return { canCreate: false };
    }

    const limitations = permission.limitations || {};
    const limit = limitations[resourceType];

    if (limit === undefined) {
      // No limit specified
      return { canCreate: true };
    }

    if (limit === -1) {
      // Unlimited
      return { canCreate: true, limit: -1 };
    }

    const canCreate = currentCount < limit;
    const remaining = Math.max(0, limit - currentCount);

    return {
      canCreate,
      limit,
      remaining
    };
  }

  /**
   * Validate admin subscription is active (including trial users)
   */
  async validateActiveSubscription(adminId: string): Promise<boolean> {
    const adminInfo = await this.getAdminPermissionInfo(adminId);

    return !!(
      adminInfo.subscription &&
      this.isSubscriptionAccessible(adminInfo.subscription)
    );
  }
}

/**
 * Factory function to create permission service
 */
export function createPermissionService(prisma: PrismaClient) {
  return new PermissionService(prisma);
}