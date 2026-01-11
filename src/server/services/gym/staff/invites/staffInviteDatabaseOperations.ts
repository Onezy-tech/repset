/**
 * Staff Invitation Database Operations
 * Handles all database operations for staff invitations with comprehensive error handling,
 * transaction management, and rollback mechanisms
 */

import { prisma } from "@/db";
import { StaffRoleType } from "@/types/staff-roles";
import { generateUniqueTemporaryClerkId } from "../../../../../lib/clerk-id-utils";

interface DatabaseContext {
    prisma: typeof prisma;
    requestId?: string;
    userId?: string;
}

interface StaffInviteData {
    gymId: string;
    name: string;
    email: string;
    phone: string;
    roleType: StaffRoleType;
    department: string;
    startDate: Date;
    employmentDetails: any;
    invitedByAdminProfileId: string;
    employeeId: string;
}

interface DatabaseOperationResult {
    staffInvite: any;
    user: any;
    staffProfile: any;
}

/**
 * Enhanced error logging for database operations
 */
function logDatabaseError(
    operation: string,
    error: unknown,
    context: {
        requestId?: string;
        userId?: string;
        gymId?: string;
        email?: string;
    }
) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;

    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`[Staff Invite DB Error] ${operation}:`, {
        error: errorMessage,
        stack: errorStack,
        context,
        timestamp: new Date().toISOString(),
    });
}

/**
 * Helper function to safely get error message from unknown error
 */
function getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
        return error.message;
    }
    return String(error);
}

/**
 * Validate staff invitation data before database operations
 */
function validateStaffInviteData(data: StaffInviteData): void {
    const errors: string[] = [];

    if (!data.gymId) errors.push("Gym ID is required");
    if (!data.name || data.name.trim().length === 0) errors.push("Name is required");
    if (!data.email || !data.email.includes("@")) errors.push("Valid email is required");
    if (!data.phone) errors.push("Phone is required");
    if (!data.roleType) errors.push("Role type is required");
    if (!data.department) errors.push("Department is required");
    if (!data.startDate) errors.push("Start date is required");
    if (!data.employmentDetails) errors.push("Employment details are required");
    if (!data.invitedByAdminProfileId) errors.push("Admin profile ID is required");
    if (!data.employeeId) errors.push("Employee ID is required");

    // Validate employment details structure
    if (data.employmentDetails) {
        if (!data.employmentDetails.baseSalary || data.employmentDetails.baseSalary <= 0) {
            errors.push("Valid base salary is required");
        }
        if (!data.employmentDetails.workingHours) {
            errors.push("Working hours are required");
        }
        if (!data.employmentDetails.contractType) {
            errors.push("Contract type is required");
        }
    }

    if (errors.length > 0) {
        throw new Error(`Validation failed: ${errors.join(", ")}`);
    }
}

/**
 * Check for existing invitations and users
 */
async function checkExistingRecords(
    ctx: DatabaseContext,
    gymId: string,
    email: string
): Promise<void> {
    try {
        // Check for existing user with access to this gym
        const existingUser = await ctx.prisma.user.findUnique({
            where: { email },
            include: {
                userRoles: {
                    where: { gymId },
                },
            },
        });

        if (existingUser && existingUser.userRoles.length > 0) {
            throw new Error("User already has access to this gym");
        }

        // Check for existing invitation (any status)
        const existingInvite = await ctx.prisma.staffInvite.findFirst({
            where: {
                gymId,
                email,
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        if (existingInvite) {
            const status = existingInvite.status.toUpperCase();

            // Only throw error for active invitations
            // Expired/declined invitations should be handled by the caller
            if (status === "PENDING" || status === "SENT") {
                throw new Error("An active invitation already exists for this email");
            } else if (status === "ACCEPTED") {
                throw new Error("This user has already accepted an invitation");
            }
            // For EXPIRED, DECLINED, or REJECTED, we allow the caller to handle cleanup
        }
    } catch (error) {
        logDatabaseError("checkExistingRecords", error, {
            requestId: ctx.requestId,
            userId: ctx.userId,
            gymId,
            email,
        });
        throw error;
    }
}

/**
 * Create staff invitation record with comprehensive error handling
 */
async function createStaffInviteRecord(
    tx: any,
    data: StaffInviteData,
    context: { requestId?: string; userId?: string }
): Promise<any> {
    try {
        const staffInvite = await tx.staffInvite.create({
            data: {
                gymId: data.gymId,
                name: data.name,
                email: data.email,
                phone: data.phone,
                role: "STAFF",
                roleType: data.roleType,
                department: data.department,
                startDate: data.startDate,
                salary: data.employmentDetails.baseSalary,
                invitedByAdminProfileId: data.invitedByAdminProfileId,
                status: "PENDING",
                employmentDetails: data.employmentDetails,
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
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

        return staffInvite;
    } catch (error) {
        logDatabaseError("createStaffInviteRecord", error, {
            requestId: context.requestId,
            userId: context.userId,
            gymId: data.gymId,
            email: data.email,
        });
        throw new Error(`Failed to create staff invitation record: ${getErrorMessage(error)}`);
    }
}

/**
 * Create User record with temporary Clerk ID (mirroring member invitation pattern)
 */
async function createUserWithTempClerkId(
    tx: any,
    data: StaffInviteData,
    context: { requestId?: string; userId?: string }
): Promise<any> {
    try {
        // Check if user with email already exists
        let user = await tx.user.findUnique({
            where: { email: data.email }
        });

        if (!user) {
            // Get existing Clerk IDs to ensure uniqueness
            const existingUsers = await tx.user.findMany({
                select: { clerkId: true }
            });
            const existingClerkIds = new Set<string>(existingUsers.map((u: { clerkId: string }) => u.clerkId));

            // Generate unique temporary Clerk ID
            const tempClerkId = generateUniqueTemporaryClerkId(existingClerkIds);

            // Create User record with temporary Clerk ID
            user = await tx.user.create({
                data: {
                    clerkId: tempClerkId,
                    name: data.name,
                    email: data.email,
                    phone: data.phone,
                }
            });
        }

        return user;
    } catch (error) {
        logDatabaseError("createUserWithTempClerkId", error, {
            requestId: context.requestId,
            userId: context.userId,
            gymId: data.gymId,
            email: data.email,
        });
        throw new Error(`Failed to create user with temporary Clerk ID: ${getErrorMessage(error)}`);
    }
}

/**
 * Create or get existing staff profile linked to User (allowing multiple gym assignments)
 */
async function createStaffProfileRecord(
    tx: any,
    data: StaffInviteData,
    userId: string,
    staffInviteId: string,
    context: { requestId?: string; userId?: string }
): Promise<any> {
    try {
        // Check if user already has a staff profile
        let staffProfile = await tx.staffProfile.findUnique({
            where: { userId: userId }
        });

        if (staffProfile) {
            // Staff profile exists - check if they're already assigned to this gym
            const existingRoleAssignment = await tx.staffRoleAssignment.findFirst({
                where: {
                    staffProfileId: staffProfile.id,
                    roleDefinition: {
                        gymId: data.gymId
                    }
                }
            });

            if (existingRoleAssignment) {
                throw new Error("User is already a staff member of this gym.");
            }

            // Update the existing staff profile with new invitation details
            // This allows the same user to be staff at multiple gyms
            staffProfile = await tx.staffProfile.update({
                where: { id: staffProfile.id },
                data: {
                    // Keep existing data but update if needed
                    employeeId: data.employeeId,
                    // Don't override status if already ACTIVE
                    ...(staffProfile.status !== "ACTIVE" && { status: "PENDING" }),
                    staffInviteId: staffInviteId,
                },
            });
        } else {
            // Create new staff profile
            staffProfile = await tx.staffProfile.create({
                data: {
                    userId: userId,
                    employeeId: data.employeeId,
                    status: "PENDING",
                    roleType: data.roleType,
                    department: data.department,
                    startDate: data.startDate,
                    employmentDetails: data.employmentDetails,
                    staffInviteId: staffInviteId,
                },
            });
        }

        return staffProfile;
    } catch (error) {
        logDatabaseError("createStaffProfileRecord", error, {
            requestId: context.requestId,
            userId: context.userId,
            gymId: data.gymId,
            email: data.email,
        });
        throw new Error(`Failed to create staff profile record: ${getErrorMessage(error)}`);
    }
}

/**
 * Update staff invitation with User and profile references (mirroring member invitation pattern)
 */
async function linkStaffInviteToUserAndProfile(
    tx: any,
    staffInviteId: string,
    userId: string,
    staffProfileId: string,
    context: { requestId?: string; userId?: string }
): Promise<void> {
    try {
        await tx.staffInvite.update({
            where: { id: staffInviteId },
            data: {
                createdUserId: userId, // Link to the User with temporary Clerk ID
                createdStaffProfileId: staffProfileId,
            },
        });
    } catch (error) {
        logDatabaseError("linkStaffInviteToUserAndProfile", error, {
            requestId: context.requestId,
            userId: context.userId,
        });
        throw new Error(`Failed to link staff invitation to user and profile: ${getErrorMessage(error)}`);
    }
}

/**
 * Main database operation for creating staff invitation
 * Handles all database operations in a single transaction with comprehensive error handling
 */
export async function createStaffInvitationTransaction(
    ctx: DatabaseContext,
    data: StaffInviteData
): Promise<DatabaseOperationResult> {
    // Validate input data
    validateStaffInviteData(data);

    // Check for existing records
    await checkExistingRecords(ctx, data.gymId, data.email);

    // Execute transaction with comprehensive error handling
    const result = await ctx.prisma.$transaction(
        async (tx) => {
            try {
                // 1. Create staff invitation record
                const staffInvite = await createStaffInviteRecord(tx, data, {
                    requestId: ctx.requestId,
                    userId: ctx.userId,
                });

                // 2. Create User record with temporary Clerk ID (mirroring member invitation pattern)
                const user = await createUserWithTempClerkId(tx, data, {
                    requestId: ctx.requestId,
                    userId: ctx.userId,
                });

                // 3. Create staff profile linked to User
                const staffProfile = await createStaffProfileRecord(tx, data, user.id, staffInvite.id, {
                    requestId: ctx.requestId,
                    userId: ctx.userId,
                });

                // 4. Link staff invitation to User and profile
                await linkStaffInviteToUserAndProfile(tx, staffInvite.id, user.id, staffProfile.id, {
                    requestId: ctx.requestId,
                    userId: ctx.userId,
                });

                return {
                    staffInvite,
                    user,
                    staffProfile,
                };
            } catch (error) {
                logDatabaseError("createStaffInvitationTransaction", error, {
                    requestId: ctx.requestId,
                    userId: ctx.userId,
                    gymId: data.gymId,
                    email: data.email,
                });
                throw error; // Re-throw to trigger transaction rollback
            }
        },
        {
            maxWait: 5000, // Maximum time to wait for a transaction slot (5 seconds)
            timeout: 10000, // Maximum time the transaction can run (10 seconds)
        }
    );

    return result;
}

/**
 * Update staff invitation status with error handling and email tracking
 */
export async function updateStaffInvitationStatus(
    ctx: DatabaseContext,
    inviteId: string,
    status: string,
    additionalData?: any
): Promise<void> {
    try {
        const updateData: any = {
            status,
            updatedAt: new Date(),
            ...additionalData,
        };

        await ctx.prisma.staffInvite.update({
            where: { id: inviteId },
            data: updateData,
        });

        // Log status update for tracking
        console.log(`Staff invite status updated: ${status} at ${new Date().toISOString()}`, {
            inviteId,
            status,
            requestId: ctx.requestId,
            userId: ctx.userId,
        });
    } catch (error) {
        logDatabaseError("updateStaffInvitationStatus", error, {
            requestId: ctx.requestId,
            userId: ctx.userId,
        });
        throw new Error(`Failed to update staff invitation status: ${getErrorMessage(error)}`);
    }
}

/**
 * Update invitation status after email attempt (simplified approach matching member invites)
 */
export async function updateInvitationEmailStatus(
    ctx: DatabaseContext,
    inviteId: string,
    emailSent: boolean
): Promise<void> {
    try {
        // Simple status update - either SENT or keep as PENDING for retry
        const status = emailSent ? 'SENT' : 'PENDING';

        await ctx.prisma.staffInvite.update({
            where: { id: inviteId },
            data: {
                status,
                updatedAt: new Date(),
            },
        });

        console.log(`Staff invite email status updated at ${new Date().toISOString()}`);
    } catch (error) {
        logDatabaseError("updateInvitationEmailStatus", error, {
            requestId: ctx.requestId,
            userId: ctx.userId,
        });
        // Don't throw error for status updates to avoid breaking the main flow
        console.error('Failed to update invitation email status:', error);
    }
}

/**
 * Get basic invitation statistics for a gym (simplified approach matching member invites)
 */
export async function getInvitationStats(
    ctx: DatabaseContext,
    gymId: string,
    dateRange?: { from: Date; to: Date }
): Promise<{
    totalInvitations: number;
    sentInvitations: number;
    pendingInvitations: number;
    acceptedInvitations: number;
    expiredInvitations: number;
}> {
    try {
        const whereClause: any = { gymId };

        if (dateRange) {
            whereClause.createdAt = {
                gte: dateRange.from,
                lte: dateRange.to,
            };
        }

        const invitations = await ctx.prisma.staffInvite.findMany({
            where: whereClause,
            select: {
                id: true,
                status: true,
                expiresAt: true,
            },
        });

        const totalInvitations = invitations.length;
        const sentInvitations = invitations.filter(inv => inv.status === 'SENT').length;
        const pendingInvitations = invitations.filter(inv => inv.status === 'PENDING').length;
        const acceptedInvitations = invitations.filter(inv => inv.status === 'ACCEPTED').length;

        // Check for expired invitations
        const now = new Date();
        const expiredInvitations = invitations.filter(inv =>
            inv.expiresAt && inv.expiresAt < now && inv.status === 'PENDING'
        ).length;

        return {
            totalInvitations,
            sentInvitations,
            pendingInvitations,
            acceptedInvitations,
            expiredInvitations,
        };
    } catch (error) {
        logDatabaseError("getInvitationStats", error, {
            requestId: ctx.requestId,
            userId: ctx.userId,
            gymId,
        });
        throw new Error(`Failed to get invitation statistics: ${getErrorMessage(error)}`);
    }
}

/**
 * Cleanup failed invitation attempts (including User records with temporary Clerk IDs)
 */
export async function cleanupFailedInvitation(
    ctx: DatabaseContext,
    inviteId: string
): Promise<void> {
    try {
        await ctx.prisma.$transaction(async (tx) => {
            // Find the invitation with related User and StaffProfile
            const invite = await tx.staffInvite.findUnique({
                where: { id: inviteId },
                include: {
                    createdUser: true,
                    createdStaffProfile: true,
                },
            });

            if (invite) {
                // Delete staff profile if it exists
                if (invite.createdStaffProfile) {
                    await tx.staffProfile.delete({
                        where: { id: invite.createdStaffProfile.id },
                    });
                }

                // Delete User record if it has a temporary Clerk ID (mirroring member invitation cleanup)
                if (invite.createdUser && invite.createdUser.clerkId.startsWith('temp_')) {
                    await tx.user.delete({
                        where: { id: invite.createdUser.id },
                    });
                }

                // Delete the invitation
                await tx.staffInvite.delete({
                    where: { id: inviteId },
                });
            }
        });
    } catch (error) {
        logDatabaseError("cleanupFailedInvitation", error, {
            requestId: ctx.requestId,
            userId: ctx.userId,
        });
        // Don't throw error for cleanup operations
    }
}

/**
 * Check data consistency for staff invitations
 */
export async function validateStaffInvitationConsistency(
    ctx: DatabaseContext,
    gymId: string
): Promise<{
    orphanedInvites: any[];
    orphanedProfiles: any[];
    inconsistentStates: any[];
}> {
    try {
        // Find orphaned invitations (no corresponding staff profile)
        const orphanedInvites = await ctx.prisma.staffInvite.findMany({
            where: {
                gymId,
                createdStaffProfileId: null,
                status: "PENDING",
            },
        });

        // Find orphaned staff profiles - profiles that reference a non-existent staff invite
        // We'll do this by finding all staff invites first, then finding profiles that don't match
        const allStaffInviteIds = await ctx.prisma.staffInvite.findMany({
            select: { id: true },
        });
        const validInviteIds = new Set(allStaffInviteIds.map(invite => invite.id));

        const allStaffProfiles = await ctx.prisma.staffProfile.findMany({
            where: {
                status: {
                    not: "ACTIVE",
                },
            },
        });

        // Filter to find orphaned profiles (profiles with staffInviteId that doesn't exist)
        const orphanedProfiles = allStaffProfiles.filter(
            (profile: any) => profile.staffInviteId && !validInviteIds.has(profile.staffInviteId)
        );

        // Find inconsistent states (invitation accepted but profile still pending)
        const acceptedInvites = await ctx.prisma.staffInvite.findMany({
            where: {
                gymId,
                status: "ACCEPTED",
            },
        });

        const inconsistentStates = [];
        for (const invite of acceptedInvites) {
            // Find pending profiles for this invite using a workaround for the relation issue
            const allProfiles = await ctx.prisma.staffProfile.findMany({
                where: {
                    status: "PENDING",
                },
            });

            // Filter profiles that match this invite ID
            const pendingProfiles = allProfiles.filter(
                (profile: any) => profile.staffInviteId === invite.id
            );

            if (pendingProfiles.length > 0) {
                inconsistentStates.push({
                    ...invite,
                    staffProfiles: pendingProfiles,
                });
            }
        }

        return {
            orphanedInvites,
            orphanedProfiles,
            inconsistentStates,
        };
    } catch (error) {
        logDatabaseError("validateStaffInvitationConsistency", error, {
            requestId: ctx.requestId,
            userId: ctx.userId,
            gymId,
        });
        throw new Error(`Failed to validate data consistency: ${getErrorMessage(error)}`);
    }
}
