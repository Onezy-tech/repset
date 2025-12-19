/**
 * Staff Role Management Service
 * Handles enum-based role management and assignments
 */

import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import { ServiceContext } from "@/types/service";
import {
    PermissionError,
    PermissionErrorCode,
    StaffErrorCode,
    StaffManagementError
} from "@/types/staff-errors";
import {
    STAFF_ROLE_DESCRIPTIONS,
    STAFF_ROLE_LABELS,
    StaffRoleType,
    StaffStatus
} from "@/types/staff-roles";

export interface RoleAssignmentData {
    staffId: string;
    roleType: StaffRoleType;
    department: string;
    assignedBy: string;
    effectiveDate?: Date;
}

export interface RoleInfo {
    type: StaffRoleType;
    label: string;
    description: string;
    isAssignable: boolean;
}

/**
 * Get all available staff roles with labels and descriptions
 */
export async function getAvailableStaffRoles(
    ctx: ServiceContext
): Promise<RoleInfo[]> {
    return withServiceErrorHandling(
        async () => {
            return Object.values(StaffRoleType).map(roleType => ({
                type: roleType,
                label: STAFF_ROLE_LABELS[roleType],
                description: STAFF_ROLE_DESCRIPTIONS[roleType],
                isAssignable: true // All staff roles are assignable (no admin roles)
            }));
        },
        {
            operationName: "getAvailableStaffRoles",
            userId: ctx.user.id
        }
    );
}

/**
 * Assign role to staff member
 */
export async function assignStaffRole(
    ctx: ServiceContext,
    gymId: string,
    data: RoleAssignmentData
): Promise<void> {
    return withServiceErrorHandling(
        async () => {
            // Validate role type is a staff role (not admin)
            if (!Object.values(StaffRoleType).includes(data.roleType)) {
                throw new StaffManagementError(
                    "Invalid role type for staff assignment",
                    StaffErrorCode.INVALID_ROLE_ASSIGNMENT,
                    { roleType: data.roleType }
                );
            }

            // Check if staff member exists and is active
            const staffProfile = await ctx.prisma.staffProfile.findUnique({
                where: { id: data.staffId },
                include: { user: true }
            });

            if (!staffProfile) {
                throw new StaffManagementError(
                    "Staff member not found",
                    StaffErrorCode.STAFF_NOT_FOUND,
                    { staffId: data.staffId }
                );
            }

            if (staffProfile.status === StaffStatus.TERMINATED) {
                throw new StaffManagementError(
                    "Cannot assign role to terminated staff",
                    StaffErrorCode.CANNOT_MODIFY_TERMINATED_STAFF,
                    { staffId: data.staffId, status: staffProfile.status }
                );
            }

            // Check if assigner has permission (must be admin)
            const assignerRole = await ctx.prisma.userRole.findFirst({
                where: {
                    userId: data.assignedBy,
                    gymId: gymId,
                    role: 'ADMIN'
                }
            });

            if (!assignerRole) {
                throw new PermissionError(
                    "Only gym admins can assign staff roles",
                    PermissionErrorCode.INSUFFICIENT_ROLE,
                    "ADMIN"
                );
            }

            // Update staff profile with new role
            await ctx.prisma.staffProfile.update({
                where: { id: data.staffId },
                data: {
                    roleType: data.roleType,
                    department: data.department,
                    updatedAt: new Date()
                }
            });

            // Log role assignment for audit trail
            await logRoleAssignment(ctx, {
                staffId: data.staffId,
                gymId,
                oldRole: staffProfile.roleType,
                newRole: data.roleType,
                assignedBy: data.assignedBy,
                effectiveDate: data.effectiveDate || new Date()
            });
        },
        {
            operationName: "assignStaffRole",
            userId: ctx.user.id
        }
    );
}

/**
 * Get staff role assignment history
 */
export async function getStaffRoleHistory(
    ctx: ServiceContext,
    staffId: string
): Promise<RoleAssignmentHistory[]> {
    return withServiceErrorHandling(
        async () => {
            // For now, return current role info
            // In a full implementation, you'd have a role_assignments_history table
            const staffProfile = await ctx.prisma.staffProfile.findUnique({
                where: { id: staffId },
                include: { user: true }
            });

            if (!staffProfile) {
                throw new StaffManagementError(
                    "Staff member not found",
                    StaffErrorCode.STAFF_NOT_FOUND,
                    { staffId }
                );
            }

            return [{
                id: `current-${staffId}`,
                staffId,
                roleType: staffProfile.roleType as StaffRoleType,
                roleLabel: STAFF_ROLE_LABELS[staffProfile.roleType as StaffRoleType],
                department: staffProfile.department || '',
                assignedBy: 'system', // Would be actual admin ID in full implementation
                assignedAt: staffProfile.createdAt,
                effectiveDate: staffProfile.startDate || staffProfile.createdAt,
                isActive: staffProfile.status === StaffStatus.ACTIVE
            }];
        },
        {
            operationName: "getStaffRoleHistory",
            userId: ctx.user.id
        }
    );
}

/**
 * Validate role assignment permissions
 */
export async function validateRoleAssignmentPermissions(
    ctx: ServiceContext,
    gymId: string,
    assignerId: string,
    targetRoleType: StaffRoleType
): Promise<boolean> {
    return withServiceErrorHandling(
        async () => {
            // Check if assigner is gym admin
            const assignerRole = await ctx.prisma.userRole.findFirst({
                where: {
                    userId: assignerId,
                    gymId: gymId,
                    role: 'ADMIN'
                }
            });

            if (!assignerRole) {
                return false;
            }

            // All staff roles can be assigned by admins
            // Admin roles cannot be assigned to staff (this is enforced elsewhere)
            return Object.values(StaffRoleType).includes(targetRoleType);
        },
        {
            operationName: "validateRoleAssignmentPermissions",
            userId: ctx.user.id
        }
    );
}

/**
 * Get staff members by role type
 */
export async function getStaffByRole(
    ctx: ServiceContext,
    gymId: string,
    roleType: StaffRoleType
): Promise<StaffRoleMember[]> {
    return withServiceErrorHandling(
        async () => {
            // Get gym data to identify the creator/owner
            const gym = await ctx.prisma.gym.findUnique({
                where: { id: gymId },
                select: { creatorId: true }
            });

            const gymCreatorId = gym?.creatorId;

            const staffProfiles = await ctx.prisma.staffProfile.findMany({
                where: {
                    roleType: roleType,
                    status: { not: StaffStatus.TERMINATED },
                    user: {
                        userRoles: {
                            some: {
                                gymId: gymId
                            }
                        },
                        // Exclude the gym creator from staff listings
                        ...(gymCreatorId && {
                            adminProfile: {
                                NOT: {
                                    id: gymCreatorId
                                }
                            }
                        })
                    }
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            imageUrl: true
                        }
                    }
                }
            });

            return staffProfiles.map(profile => ({
                id: profile.id,
                userId: profile.user.id,
                name: profile.user.name || '',
                email: profile.user.email,
                imageUrl: profile.user.imageUrl,
                employeeId: profile.employeeId || '',
                department: profile.department || '',
                status: profile.status as StaffStatus,
                startDate: profile.startDate || profile.createdAt,
                roleType: profile.roleType as StaffRoleType,
                roleLabel: STAFF_ROLE_LABELS[profile.roleType as StaffRoleType]
            }));
        },
        {
            operationName: "getStaffByRole",
            userId: ctx.user.id
        }
    );
}

/**
 * Get role distribution statistics
 */
export async function getRoleDistribution(
    ctx: ServiceContext,
    gymId: string
): Promise<RoleDistribution> {
    return withServiceErrorHandling(
        async () => {
            // Get gym data to identify the creator/owner
            const gym = await ctx.prisma.gym.findUnique({
                where: { id: gymId },
                select: { creatorId: true }
            });

            const gymCreatorId = gym?.creatorId;

            const staffProfiles = await ctx.prisma.staffProfile.findMany({
                where: {
                    status: { not: StaffStatus.TERMINATED },
                    user: {
                        userRoles: {
                            some: {
                                gymId: gymId
                            }
                        },
                        // Exclude the gym creator from role distribution
                        ...(gymCreatorId && {
                            adminProfile: {
                                NOT: {
                                    id: gymCreatorId
                                }
                            }
                        })
                    }
                }
            });

            const distribution: RoleDistribution = {
                total: staffProfiles.length,
                byRole: {} as Record<StaffRoleType, number>,
                byDepartment: {},
                activeRoles: []
            };

            // Initialize role counts
            Object.values(StaffRoleType).forEach(role => {
                distribution.byRole[role] = 0;
            });

            // Calculate distribution
            staffProfiles.forEach(profile => {
                const roleType = profile.roleType as StaffRoleType;

                if (roleType) {
                    distribution.byRole[roleType]++;
                }

                if (profile.department) {
                    distribution.byDepartment[profile.department] =
                        (distribution.byDepartment[profile.department] || 0) + 1;
                }
            });

            // Get active roles (roles with at least one staff member)
            distribution.activeRoles = Object.entries(distribution.byRole)
                .filter(([_, count]) => count > 0)
                .map(([role, count]) => ({
                    roleType: role as StaffRoleType,
                    label: STAFF_ROLE_LABELS[role as StaffRoleType],
                    count,
                    percentage: Math.round((count / distribution.total) * 100)
                }));

            return distribution;
        },
        {
            operationName: "getRoleDistribution",
            userId: ctx.user.id
        }
    );
}

/**
 * Log role assignment for audit trail
 */
async function logRoleAssignment(
    ctx: ServiceContext,
    data: {
        staffId: string;
        gymId: string;
        oldRole: string | null;
        newRole: StaffRoleType;
        assignedBy: string;
        effectiveDate: Date;
    }
): Promise<void> {
    // In a full implementation, this would write to an audit log table
    // For now, we'll just log to console or could use a logging service
    console.log('Role assignment:', {
        timestamp: new Date().toISOString(),
        staffId: data.staffId,
        gymId: data.gymId,
        roleChange: `${data.oldRole} -> ${data.newRole}`,
        assignedBy: data.assignedBy,
        effectiveDate: data.effectiveDate
    });
}

// Type definitions for service responses
export interface RoleAssignmentHistory {
    id: string;
    staffId: string;
    roleType: StaffRoleType;
    roleLabel: string;
    department: string;
    assignedBy: string;
    assignedAt: Date;
    effectiveDate: Date;
    isActive: boolean;
}

export interface StaffRoleMember {
    id: string;
    userId: string;
    name: string;
    email: string;
    imageUrl: string | null;
    employeeId: string;
    department: string;
    status: StaffStatus;
    startDate: Date;
    roleType: StaffRoleType;
    roleLabel: string;
}

export interface RoleDistribution {
    total: number;
    byRole: Record<StaffRoleType, number>;
    byDepartment: Record<string, number>;
    activeRoles: {
        roleType: StaffRoleType;
        label: string;
        count: number;
        percentage: number;
    }[];
}
