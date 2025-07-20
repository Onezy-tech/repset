import { prisma } from "@/db";

/**
 * Create a new user in the database based on Clerk authentication data
 */
export async function createUserFromClerk({
  clerkId,
  email,
  name,
  username,
  imageUrl,
}: {
  clerkId: string;
  email: string;
  name?: string | null;
  username?: string | null;
  imageUrl?: string | null;
}) {
  try {
    const user = await prisma.user.create({
      data: {
        clerkId,
        email,
        name: name || null,
        username: username || null,
        imageUrl: imageUrl || null,
      },
    });
    
    return { success: true, user };
  } catch (error) {
    console.error("Error creating user:", error);
    return { success: false, error };
  }
}

/**
 * Find a user by their Clerk ID
 */
export async function getUserByClerkId(clerkId: string) {
  return prisma.user.findUnique({
    where: { clerkId },
  });
}

/**
 * Find a user by their email address
 */
export async function getUserByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email },
  });
}
