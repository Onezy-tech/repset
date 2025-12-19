// src/lib/auth.ts

import { prisma } from "@/db";
import { InviteStatus } from "@/lib/prisma/generated/client";
import { auth, clerkClient } from "@clerk/nextjs/server";

/**
 * Reads Clerk’s cookies on the server and returns a minimal “session” object,
 * or null if the user isn’t signed in.
 */
export async function getServerAuthSession() {
  const { userId, sessionId } = await auth();
  if (!userId || !sessionId) {
    return null;
  }

  return {
    user: { id: userId },
    sessionId,
  };
}

export async function getUserByClerkId(clerkId: string) {
  if (!clerkId) {
    return null;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { clerkId },
    });

    return user;
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching user from database:", error);
    return null;
  }
}

export async function getAdminProfileFromClerkId(userId: string) {
  if (!userId) {
    return null;
  }
  try {
    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
    });

    try {
      if (!user) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("User not found for ID:", userId);
        return null;
      }
      const adminProfile = await prisma.adminProfile.findUnique({
        where: { userId: user.id },
      });

      if (!adminProfile) {
        return null;
      }
      return adminProfile;
    } catch (error) {
      return null;
    }
  } catch (error) {
    return null;
  }
}

export async function getMemberProfileFromClerkId(userId: string) {
  if (!userId) {
    return null;
  }
  try {
    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
    });

    if (!user) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("User not found for ID:", userId);
      return null;
    }

    const memberProfile = await prisma.memberProfile.findUnique({
      where: { userId: user.id },
    });

    return memberProfile;
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching member profile:", error);
    return null;
  }
}

export async function getStaffProfileFromClerkId(userId: string) {
  if (!userId) {
    return null;
  }
  try {
    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
    });

    if (!user) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("User not found for ID:", userId);
      return null;
    }

    const staffProfile = await prisma.staffProfile.findUnique({
      where: { userId: user.id },
    });

    return staffProfile;
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching staff profile:", error);
    return null;
  }
}

/**
 * Checks if the user has any pending invitations and returns the invitation ID
 * to redirect to the invitation accept page
 */
export async function checkForPendingInvitations(
  clerkUserId: string
): Promise<string | null> {
  try {
    // First, try to get the user from our database to get their email
    const user = await prisma.user.findUnique({
      where: { clerkId: clerkUserId },
      select: { email: true },
    });

    let primaryEmail = user?.email;

    // If we don't have the email in our database, try to get it from Clerk
    if (!primaryEmail) {
      try {
        const client = await clerkClient();
        const clerkUser = await client.users.getUser(clerkUserId);

        primaryEmail =
          clerkUser.emailAddresses?.find(
            (e) => e.id === clerkUser.primaryEmailAddressId
          )?.emailAddress ?? clerkUser.emailAddresses?.[0]?.emailAddress;
      } catch (clerkError: any) {
        // Log Clerk API error but continue with database check
        console.error("Clerk API error (continuing with database check):", {
          message: clerkError?.message,
          status: clerkError?.status,
          clerkTraceId: clerkError?.clerkTraceId,
        });
      }
    }

    if (!primaryEmail) {
      return null;
    }

    // Check for pending member invitations
    const memberInvite = await prisma.memberInvite.findFirst({
      where: {
        email: primaryEmail,
        inviteStatus: InviteStatus.PENDING,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (memberInvite) {
      return memberInvite.id;
    }

    // Check for pending staff invitations
    const staffInvite = await prisma.staffInvite.findFirst({
      where: {
        email: primaryEmail,
        inviteStatus: InviteStatus.PENDING,
      },
      select: {
        id: true,
        email: true,
        inviteStatus: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (staffInvite) {
      return staffInvite.id;
    }

    return null;
  } catch (error) {
    console.error("Error checking for invitations:", error);
    return null;
  }
}

/**
 * Security function to verify user access to a specific gym and user combination
 * Used for protecting user-specific pages in gym contexts
 */
export async function verifyUserGymAccess(
  clerkUserId: string,
  gymId: string,
  targetUserId: string
): Promise<{
  isAuthorized: boolean;
  user?: any;
  userRole?: any;
  error?: string;
}> {
  try {
    // Get the current user from database
    const currentUser = await getUserByClerkId(clerkUserId);
    if (!currentUser) {
      return {
        isAuthorized: false,
        error: "User not found",
      };
    }

    // Verify the targetUserId matches the authenticated user
    if (currentUser.id !== targetUserId) {
      return {
        isAuthorized: false,
        error: "User ID mismatch",
      };
    }

    // Verify the user has access to this gym
    const userRole = await prisma.userRole.findFirst({
      where: {
        userId: targetUserId,
        gymId: gymId,
      },
      include: {
        gym: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
      },
    });

    // If user doesn't have a role in this gym, they shouldn't access it
    if (!userRole) {
      return {
        isAuthorized: false,
        error: "No access to this gym",
      };
    }

    // Verify the gym exists and is active or on trial
    if (!userRole.gym || (userRole.gym.status !== "ACTIVE" && userRole.gym.status !== "ON_TRIAL")) {
      return {
        isAuthorized: false,
        error: "Gym not accessible or not found",
      };
    }

    return {
      isAuthorized: true,
      user: currentUser,
      userRole: userRole,
    };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error verifying user gym access:", error);
    return {
      isAuthorized: false,
      error: "Internal server error",
    };
  }
}

/**
 * Get comprehensive user profile information including all roles and gym associations
 * This is useful for determining where to redirect a user
 */
export async function getUserProfilesAndRoles(clerkUserId: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { clerkId: clerkUserId },
      include: {
        adminProfile: {
          include: {
            createdGyms: {
              select: {
                id: true,
                name: true,
                status: true,
                createdAt: true,
              },
              orderBy: {
                createdAt: "desc",
              },
            },
            managedGyms: {
              select: {
                id: true,
                name: true,
                status: true,
                createdAt: true,
              },
              orderBy: {
                createdAt: "desc",
              },
            },
          },
        },
        memberProfile: {
          include: {
            gymSubscriptions: {
              where: {
                status: "ACTIVE",
              },
              include: {
                plan: {
                  include: {
                    gym: {
                      select: {
                        id: true,
                        name: true,
                        status: true,
                      },
                    },
                  },
                },
              },
              orderBy: {
                createdAt: "desc",
              },
            },
          },
        },
        staffProfile: {
          include: {
            roleAssignments: {
              include: {
                roleDefinition: {
                  include: {
                    gym: {
                      select: {
                        id: true,
                        name: true,
                        status: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        userRoles: {
          where: {
            gym: {
              status: { in: ["ACTIVE", "ON_TRIAL"] },
              deletedAt: null,
            },
          },
          include: {
            gym: {
              select: {
                id: true,
                name: true,
                status: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!user) {
      return null;
    }

    return user;
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching user profiles and roles:", error);
    return null;
  }
}
