import { prisma } from "@/db";
import { PermissionLevel } from "@prisma/client";
import { TRPCError } from "@trpc/server";

export interface FeatureAccessResult {
    hasAccess: boolean;
    permissionLevel?: PermissionLevel;
    limitations?: any;
    reason?: string;
    upgradeRequired?: {
        currentPlan: string;
        requiredPlan: string;
        upgradeUrl: string;
    };
}

export interface LimitCheckResult {
    withinLimit: boolean;
    current: number;
    limit: number;
    resourceType: string;
}

export class FeatureAccessError extends TRPCError {
    constructor(
        public featureCode: string,
        public reason: string,
        public upgradeRequired?: {
            currentPlan: string;
            requiredPlan: string;
            upgradeUrl: string;
        }
    ) {
        super({
            code: "FORBIDDEN",
            message: `Access denied to feature '${featureCode}': ${reason}`,
        });
    }
}

export class FeatureLimitExceededError extends TRPCError {
    constructor(
        public featureCode: string,
        public resourceType: string,
        public limit: number,
        public current: number
    ) {
        super({
            code: "FORBIDDEN",
            message: `Feature limit exceeded for '${featureCode}': ${current}/${limit} ${resourceType}`,
        });
    }
}

// Basic features that are always available and auto-create admin profiles
const BASIC_FEATURES = [
    'BASIC_GYM_MANAGEMENT',
    'BASIC_MEMBER_MANAGEMENT',
    'BASIC_STAFF_MANAGEMENT',
    'BASIC_PAYMENT_TRACKING',
    'BASIC_ANALYTICS'
];

export class FeatureAccessService {
    /**
     * Check if an admin has access to a specific feature
     * 
     * Superadmins (users with platformRoles === "SUPERADMIN") automatically 
     * have full access to all features without any limitations.
     * 
     * For regular admins, this is a simplified implementation that can be enhanced later
     */
    async checkFeatureAccess(
        adminId: string,
        featureCode: string,
        minimumLevel: PermissionLevel = PermissionLevel.READ
    ): Promise<FeatureAccessResult> {
        try {
            // Check if user is superadmin - superadmins have access to all features
            const user = await prisma.user.findUnique({
                where: { id: adminId },
                select: { platformRoles: true }
            });

            if (user?.platformRoles === "SUPERADMIN") {
                return {
                    hasAccess: true,
                    permissionLevel: PermissionLevel.FULL,
                    limitations: {} // No limitations for superadmins
                };
            }

            // Get or create admin profile
            let adminProfile = await prisma.adminProfile.findUnique({
                where: { userId: adminId }
            });

            if (!adminProfile) {
                // Auto-create admin profile for basic features
                if (BASIC_FEATURES.includes(featureCode)) {
                    adminProfile = await prisma.adminProfile.create({
                        data: { userId: adminId }
                    });
                } else {
                    return {
                        hasAccess: false,
                        reason: "Admin profile not found"
                    };
                }
            }

            // For now, allow access to basic features and require upgrade for advanced ones
            // This can be enhanced when the subscription system is fully integrated

            const professionalFeatures = [
                'ADVANCED_STAFF_MANAGEMENT',
                'STAFF_ATTENDANCE_TRACKING',
                'ADVANCED_MEMBER_MANAGEMENT',
                'MEMBER_ANALYTICS',
                'EMAIL_NOTIFICATIONS'
            ];

            const enterpriseFeatures = [
                'STAFF_PAYROLL_MANAGEMENT',
                'MEMBER_MEASUREMENT_TRACKING',
                'ADVANCED_ANALYTICS',
                'FINANCIAL_REPORTS',
                'ATTENDANCE_ANALYTICS',
                'API_ACCESS',
                'CUSTOM_BRANDING'
            ];

            // Check if it's a basic feature (always allowed)
            if (BASIC_FEATURES.includes(featureCode)) {
                return {
                    hasAccess: true,
                    permissionLevel: PermissionLevel.FULL,
                    limitations: {}
                };
            }

            // For demo purposes, allow professional features but show upgrade for enterprise
            if (professionalFeatures.includes(featureCode)) {
                return {
                    hasAccess: true,
                    permissionLevel: PermissionLevel.FULL,
                    limitations: {
                        maxMembers: 100,
                        maxStaff: 10,
                        maxGyms: 3
                    }
                };
            }

            // Enterprise features require upgrade
            if (enterpriseFeatures.includes(featureCode)) {
                const featureName = this.getFeatureDisplayName(featureCode);
                return {
                    hasAccess: false,
                    reason: `${featureName} requires an Enterprise plan`,
                    upgradeRequired: {
                        currentPlan: 'Professional',
                        requiredPlan: 'Enterprise',
                        upgradeUrl: this.generateUpgradeUrl(featureCode, 'Professional', 'Enterprise')
                    }
                };
            }

            // Unknown feature - deny access
            return {
                hasAccess: false,
                reason: "Feature not recognized"
            };

        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error checking feature access:', error);
            return {
                hasAccess: false,
                reason: "Error checking feature access"
            };
        }
    }

    /**
     * Require feature access - throws error if access is denied
     */
    async requireFeatureAccess(
        adminId: string,
        featureCode: string,
        minimumLevel: PermissionLevel = PermissionLevel.READ
    ): Promise<void> {
        const result = await this.checkFeatureAccess(adminId, featureCode, minimumLevel);

        if (!result.hasAccess) {
            throw new FeatureAccessError(featureCode, result.reason || "Access denied", result.upgradeRequired);
        }
    }

    /**
     * Check if current usage is within feature limits
     */
    async checkResourceLimit(
        adminId: string,
        featureCode: string,
        resourceType: string,
        currentCount: number
    ): Promise<LimitCheckResult> {
        const accessResult = await this.checkFeatureAccess(adminId, featureCode);

        if (!accessResult.hasAccess || !accessResult.limitations) {
            return {
                withinLimit: false,
                current: currentCount,
                limit: 0,
                resourceType
            };
        }

        const limitations = accessResult.limitations as any;
        const limit = limitations[resourceType];

        if (limit === undefined || limit === null) {
            // No limit defined - unlimited
            return {
                withinLimit: true,
                current: currentCount,
                limit: -1, // -1 indicates unlimited
                resourceType
            };
        }

        return {
            withinLimit: currentCount < limit,
            current: currentCount,
            limit: limit,
            resourceType
        };
    }

    /**
     * Require resource limit check - throws error if limit exceeded
     */
    async requireResourceLimit(
        adminId: string,
        featureCode: string,
        resourceType: string,
        currentCount: number
    ): Promise<void> {
        const result = await this.checkResourceLimit(adminId, featureCode, resourceType, currentCount);

        if (!result.withinLimit && result.limit !== -1) {
            throw new FeatureLimitExceededError(featureCode, resourceType, result.limit, result.current);
        }
    }

    /**
     * Get current resource count for limitation checking
     */
    async getCurrentResourceCount(
        adminId: string,
        resourceType: string,
        gymId?: string
    ): Promise<number> {
        try {
            switch (resourceType) {
                case 'maxMembers':
                    if (!gymId) return 0;
                    return await prisma.memberProfile.count({
                        where: {
                            gymSubscriptions: {
                                some: {
                                    plan: {
                                        gymId: gymId
                                    }
                                }
                            }
                        }
                    });

                case 'maxStaff':
                    if (!gymId) return 0;
                    return await prisma.userRole.count({
                        where: {
                            gymId,
                            role: { in: ['STAFF', 'ADMIN'] }
                        }
                    });

                case 'maxGyms':
                    const adminProfile = await prisma.adminProfile.findUnique({
                        where: { userId: adminId }
                    });
                    if (!adminProfile) return 0;

                    return await prisma.gym.count({
                        where: {
                            creatorId: adminProfile.id
                        }
                    });

                case 'apiCallsPerMonth':
                    // This would require API usage tracking - placeholder for now
                    return 0;

                default:
                    return 0;
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error getting resource count:', error);
            return 0;
        }
    }

    /**
     * Get user-friendly feature name
     */
    private getFeatureDisplayName(featureCode: string): string {
        const displayNames: Record<string, string> = {
            'ADVANCED_STAFF_MANAGEMENT': 'Advanced Staff Management',
            'STAFF_ATTENDANCE_TRACKING': 'Staff Attendance Tracking',
            'STAFF_PAYROLL_MANAGEMENT': 'Staff Payroll Management',
            'ADVANCED_MEMBER_MANAGEMENT': 'Advanced Member Management',
            'MEMBER_ANALYTICS': 'Member Analytics',
            'MEMBER_MEASUREMENT_TRACKING': 'Member Measurement Tracking',
            'BASIC_ANALYTICS': 'Basic Analytics',
            'ADVANCED_ANALYTICS': 'Advanced Analytics',
            'FINANCIAL_REPORTS': 'Financial Reports',
            'ATTENDANCE_ANALYTICS': 'Attendance Analytics',
            'EMAIL_NOTIFICATIONS': 'Email Notifications',
            'SMS_NOTIFICATIONS': 'SMS Notifications',
            'WHATSAPP_INTEGRATION': 'WhatsApp Integration',
            'API_ACCESS': 'API Access',
            'CUSTOM_BRANDING': 'Custom Branding',
        };

        return displayNames[featureCode] || featureCode;
    }

    /**
     * Generate upgrade URL for better user experience
     */
    private generateUpgradeUrl(featureCode: string, currentPlan: string, requiredPlan: string): string {
        const baseUrl = '/admin/subscription/upgrade';
        const params = new URLSearchParams({
            feature: featureCode,
            from: currentPlan,
            to: requiredPlan.toLowerCase(),
        });

        return `${baseUrl}?${params.toString()}`;
    }
}

// Singleton instance
export const featureAccessService = new FeatureAccessService();