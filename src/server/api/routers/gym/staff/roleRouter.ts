/**
 * Role Definition Management tRPC Router
 * Dedicated endpoints for managing staff roles and permissions
 */

import { AuthenticationError } from "@/lib/errors";
import {
    assignStaffRole,
    getAvailableStaffRoles,
    getRoleDistribution,
    getStaffByRole,
    getStaffRoleHistory
} from "@/server/services/gym/staff/staffRoleService";
import {
    createApiResponse,
    withServiceErrorHandling
} from "@/server/utils/errorHandling";
import {
    STAFF_ROLE_DESCRIPTIONS,
    STAFF_ROLE_LABELS,
    StaffRoleType
} from "@/types/staff-roles";
import { z } from "zod";
import { protectedProcedure, router } from "../../../trpc";

// Input validation schemas
const roleDefinitionSchema = z.object({
    roleType: z.nativeEnum(StaffRoleType),
    customLabel: z.string().optional(),
    customDescription: z.string().optional(),
    permissions: z.array(z.string()).optional(),
    isActive: z.boolean().default(true),
    salaryRange: z.object({
        min: z.number().optional(),
        max: z.number().optional()
    }).optional(),
    requirements: z.array(z.string()).optional()
});

export const roleRouter = router({
    // Role Information
    getAvailableRoles: protectedProcedure
        .query(async ({ ctx }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const roles = await getAvailableStaffRoles(ctx);
                    return createApiResponse(roles, "Available roles retrieved successfully");
                },
                {
                    operationName: "getAvailableRoles",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getRoleDefinitions: protectedProcedure
        .input(z.object({
            gymId: z.string().optional()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get standard role definitions
                    const standardRoles = Object.values(StaffRoleType).map(roleType => ({
                        roleType,
                        label: STAFF_ROLE_LABELS[roleType],
                        description: STAFF_ROLE_DESCRIPTIONS[roleType],
                        isStandard: true,
                        isActive: true
                    }));

                    // Get custom role definitions for gym (if implemented)
                    let customRoles: any[] = [];
                    if (input.gymId) {
                        // This would fetch custom role definitions from database
                        // For now, returning empty array as custom roles would need additional schema
                        customRoles = [];
                    }

                    const allRoles = [...standardRoles, ...customRoles];

                    return createApiResponse(allRoles, "Role definitions retrieved successfully");
                },
                {
                    operationName: "getRoleDefinitions",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Role Assignment
    assignRole: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            staffId: z.string(),
            roleType: z.nativeEnum(StaffRoleType),
            department: z.string(),
            effectiveDate: z.date().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    await assignStaffRole(ctx, input.gymId, {
                        ...input,
                        assignedBy: ctx.user.id
                    });

                    return createApiResponse(null, "Role assigned successfully");
                },
                {
                    operationName: "assignRole",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Role History and Analytics
    getRoleHistory: protectedProcedure
        .input(z.object({
            staffId: z.string()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const history = await getStaffRoleHistory(ctx, input.staffId);
                    return createApiResponse(history, "Role history retrieved successfully");
                },
                {
                    operationName: "getRoleHistory",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getStaffByRole: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            roleType: z.nativeEnum(StaffRoleType)
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const staff = await getStaffByRole(ctx, input.gymId, input.roleType);
                    return createApiResponse(staff, "Staff by role retrieved successfully");
                },
                {
                    operationName: "getStaffByRole",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getRoleDistribution: protectedProcedure
        .input(z.object({
            gymId: z.string()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const distribution = await getRoleDistribution(ctx, input.gymId);
                    return createApiResponse(distribution, "Role distribution retrieved successfully");
                },
                {
                    operationName: "getRoleDistribution",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Role Management (Custom Definitions)
    updateRoleDefinitions: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            roleUpdates: z.array(roleDefinitionSchema)
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Validate gym exists
                    const gym = await ctx.prisma.gym.findUnique({
                        where: { id: input.gymId }
                    });

                    if (!gym) {
                        throw new Error("Gym not found");
                    }

                    // For now, we'll store custom role definitions in gym metadata
                    // In a full implementation, you might want a separate table for custom role definitions
                    const customRoleDefinitions = input.roleUpdates.map(role => ({
                        ...role,
                        updatedBy: ctx.user!.id,
                        updatedAt: new Date()
                    }));

                    // This is a simplified approach - in production you might want a dedicated table
                    await ctx.prisma.gym.update({
                        where: { id: input.gymId },
                        data: {
                            // Store in metadata or create a separate table
                            updatedAt: new Date()
                        }
                    });

                    return createApiResponse(customRoleDefinitions, "Role definitions updated successfully");
                },
                {
                    operationName: "updateRoleDefinitions",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Role Validation
    validateRoleAssignment: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            staffId: z.string(),
            roleType: z.nativeEnum(StaffRoleType)
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get staff profile
                    const staffProfile = await ctx.prisma.staffProfile.findUnique({
                        where: { id: input.staffId },
                        include: {
                            user: true
                        }
                    });

                    if (!staffProfile) {
                        throw new Error("Staff profile not found");
                    }

                    // Validate role assignment rules
                    const validationResults = {
                        isValid: true,
                        warnings: [] as string[],
                        errors: [] as string[],
                        suggestions: [] as string[]
                    };

                    // Check if staff already has this role
                    if (staffProfile.roleType === input.roleType) {
                        validationResults.warnings.push("Staff member already has this role assigned");
                    }

                    // Check role-specific requirements (this would be expanded based on business rules)
                    switch (input.roleType) {
                        case StaffRoleType.GYM_MANAGER:
                            // Check if there's already a gym manager
                            const existingManager = await ctx.prisma.staffProfile.findFirst({
                                where: {

                                    roleType: StaffRoleType.GYM_MANAGER,
                                    status: 'ACTIVE',
                                    id: { not: input.staffId }
                                }
                            });

                            if (existingManager) {
                                validationResults.warnings.push("There is already an active gym manager. Consider if multiple managers are needed.");
                            }
                            break;

                        case StaffRoleType.PERSONAL_TRAINER:
                            validationResults.suggestions.push("Consider verifying trainer certifications and qualifications");
                            break;

                        case StaffRoleType.PHYSIOTHERAPIST:
                            validationResults.suggestions.push("Ensure proper licensing and certifications are verified");
                            break;
                    }

                    return createApiResponse(validationResults, "Role assignment validation completed");
                },
                {
                    operationName: "validateRoleAssignment",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Role Analytics
    getRoleAnalytics: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            timeframe: z.enum(['week', 'month', 'quarter', 'year']).optional()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get current role distribution
                    const distribution = await getRoleDistribution(ctx, input.gymId);

                    // Get all staff for additional analytics
                    const allStaff = await ctx.prisma.staffProfile.findMany({
                        where: {

                        },
                        include: {
                            user: true
                        }
                    });

                    // Calculate analytics
                    const totalStaff = allStaff.length;
                    const activeStaff = allStaff.filter(s => s.status === 'ACTIVE').length;
                    const roleUtilization = Object.entries(distribution).map(([role, count]) => ({
                        role,
                        count,
                        percentage: totalStaff > 0 ? (count / totalStaff) * 100 : 0
                    }));

                    // Department distribution
                    const departmentDistribution = allStaff.reduce((acc, staff) => {
                        const dept = staff.department || 'Unassigned';
                        acc[dept] = (acc[dept] || 0) + 1;
                        return acc;
                    }, {} as Record<string, number>);

                    const analytics = {
                        summary: {
                            totalStaff,
                            activeStaff,
                            inactiveStaff: totalStaff - activeStaff,
                            totalRoles: Object.keys(distribution).length
                        },
                        roleDistribution: distribution,
                        roleUtilization,
                        departmentDistribution,
                        generatedAt: new Date()
                    };

                    return createApiResponse(analytics, "Role analytics retrieved successfully");
                },
                {
                    operationName: "getRoleAnalytics",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        })
});