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
        console.error("Admin profile not found for user ID:", user.id);
        return null;
      }
      return adminProfile;
    } catch (error) {
      console.error("Error fetching admin profile:", error);
      return null;
    }
  } catch (error) {
    console.error("Error fetching admin profile:", error);
    return null;
  }
}
