// src/lib/auth.ts

import { auth, clerkClient } from "@clerk/nextjs/server";
import { prisma } from "@/db";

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
    console.error("Error fetching user from database:", error);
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
        console.error("User not found for ID:", userId);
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

/**
 * Checks if the user has any pending invitations and returns the invitation ID
 * to redirect to the invitation accept page
 */
export async function checkForPendingInvitations(clerkUserId: string): Promise<string | null> {
  try {
    const client = await clerkClient();
    const clerkUser = await client.users.getUser(clerkUserId);
    
    const primaryEmail =
      clerkUser.emailAddresses?.find(
        (e) => e.id === clerkUser.primaryEmailAddressId
      )?.emailAddress ?? clerkUser.emailAddresses?.[0]?.emailAddress;

    if (!primaryEmail) {
      return null;
    }

    // Check for pending member invitations
    const memberInvite = await prisma.memberInvite.findFirst({
      where: {
        email: primaryEmail,
        inviteStatus: "PENDING",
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
        inviteStatus: "PENDING",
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
