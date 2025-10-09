import { prisma } from "@/db";

/**
 * Create a new user in the database based on Clerk authentication data
 */
export async function createUserFromClerk({
  clerkId,
  email,
  name,
  imageUrl,
}: {
  clerkId: string;
  email: string;
  name?: string | null;
  imageUrl?: string | null;
}) {
  try {
    const user = await prisma.user.create({
      data: {
        clerkId,
        email,
        name: name || null,
        imageUrl: imageUrl || null,
      },
    });

    return { success: true, user };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error creating user:", error);
    return { success: false, error };
  }
}

