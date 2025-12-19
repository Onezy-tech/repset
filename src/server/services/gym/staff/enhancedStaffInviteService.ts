/**
 * Enhanced Staff Invite Service
 * Handles creation of staff invitations with comprehensive employment details
 */

import { StaffRoleType } from "@/types/staff-roles";
import {  InviteStatus, PrismaClient  } from "@/lib/prisma/generated/client";
import { randomUUID } from "node:crypto";

interface ServiceContext {
    prisma: PrismaClient;
    user: { id: string };
}

interface EnhancedStaffInviteInput {
    gymId: string;
    name: string;
    email: string;
    phone: string;
    roleType: StaffRoleType;
    department: string;
    startDate: Date;
    employmentDetails: any; // Will be validated by schema
    invitedByAdminProfileId: string;
    message?: string;
}

export async function createEnhancedStaffInvite(
    ctx: ServiceContext,
    input: EnhancedStaffInviteInput
) {
    const { prisma } = ctx;

    // Get the admin profile for the current user (who is making the request)
    const adminProfile = await prisma.adminProfile.findFirst({
        where: {
            userId: ctx.user.id,
        },
    });

    if (!adminProfile) {
        throw new Error("Admin profile not found");
    }

    // Check if admin has permission to invite to this gym
    const gymAccess = await prisma.gym.findFirst({
        where: {
            id: input.gymId,
            OR: [
                { creatorId: adminProfile.id },
                { admins: { some: { id: adminProfile.id } } },
            ],
        },
    });

    if (!gymAccess) {
        throw new Error("You don't have permission to invite staff to this gym");
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
        where: { email: input.email },
    });

    if (existingUser) {
        // Check if already a staff member through role assignments
        const existingStaff = await prisma.staffRoleAssignment.findFirst({
            where: {
                staffProfile: {
                    userId: existingUser.id,
                },
                roleDefinition: {
                    gymId: input.gymId,
                },
            },
        });

        if (existingStaff) {
            throw new Error("User is already a staff member of this gym");
        }
    }

    // Check for existing pending invitation
    const existingInvite = await prisma.staffInvite.findFirst({
        where: {
            email: input.email,
            gymId: input.gymId,
            inviteStatus: InviteStatus.PENDING,
        },
    });

    if (existingInvite) {
        throw new Error("A pending invitation already exists for this email");
    }

    // Create the enhanced staff invitation
    const staffInvite = await prisma.staffInvite.create({
        data: {
            id: randomUUID(),
            gymId: input.gymId,
            name: input.name,
            email: input.email,
            phone: input.phone,
            role: "STAFF", // Always STAFF for enhanced invites
            startDate: input.startDate,
            salary: input.employmentDetails.baseSalary,
            invitedByAdminProfileId: adminProfile.id,
            inviteStatus: InviteStatus.PENDING,

            // Store enhanced employment details as JSON (temporarily disabled until Prisma regeneration)
            // enhancedEmploymentDetails: JSON.stringify({
            //     roleType: input.roleType,
            //     department: input.department,
            //     employmentDetails: input.employmentDetails,
            // }),


        },
        include: {
            gym: {
                select: {
                    name: true,
                },
            },
            invitedByAdminProfile: {
                include: {
                    user: {
                        select: {
                            name: true,
                            email: true,
                        },
                    },
                },
            },
        },
    });

    // TODO: Send email notification with enhanced invitation details
    // This would include employment details summary in the email

    return staffInvite;
}

export async function getEnhancedStaffInvites(
    ctx: ServiceContext,
    gymId: string
) {
    const { prisma } = ctx;

    // Get the admin profile for the current user
    const adminProfile = await prisma.adminProfile.findFirst({
        where: {
            userId: ctx.user.id,
        },
    });

    if (!adminProfile) {
        throw new Error("Admin profile not found");
    }

    // Check if admin has permission to access this gym
    const gymAccess = await prisma.gym.findFirst({
        where: {
            id: gymId,
            OR: [
                { creatorId: adminProfile.id },
                { admins: { some: { id: adminProfile.id } } },
            ],
        },
    });

    if (!gymAccess) {
        throw new Error("You don't have permission to access this gym");
    }

    const invites = await prisma.staffInvite.findMany({
        where: {
            gymId,
        },
        include: {
            gym: {
                select: {
                    name: true,
                },
            },
            invitedByAdminProfile: {
                include: {
                    user: {
                        select: {
                            name: true,
                            email: true,
                        },
                    },
                },
            },
        },
        orderBy: {
            createdAt: "desc",
        },
    });

    // Parse enhanced employment details for invites that have them
    return invites.map((invite) => ({
        ...invite,
        enhancedEmploymentDetails: (invite as any).enhancedEmploymentDetails
            ? JSON.parse((invite as any).enhancedEmploymentDetails as string)
            : null,
    }));
}
