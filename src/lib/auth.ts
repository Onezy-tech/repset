import { clerkClient } from "@clerk/nextjs/server";
import { prisma } from "@/db";

/**
 * Get user by Clerk ID
 * 
 * This function fetches the user record from our database
 * using the Clerk user ID.
 */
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
