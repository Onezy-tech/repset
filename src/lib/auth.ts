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
