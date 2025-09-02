import { TRPCError } from "@trpc/server";
import { randomBytes } from "crypto";

/**
 * Generate a secure random pair code for gym bridge device pairing
 */
function generateSecurePairCode(): string {
  // Generate a secure random code with 12 characters (6 bytes = 12 hex chars)
  const randomCode = randomBytes(6).toString('hex').toUpperCase();
  
  // Format as XXX-XXX-XXX for better readability
  return `${randomCode.slice(0, 4)}-${randomCode.slice(4, 8)}-${randomCode.slice(8, 12)}`;
}

/**
 * Generate and store a pair code for a gym
 */
export async function generateGymPairCode(
  ctx: { prisma: any; user: { id: string } },
  gymId: string
): Promise<string> {
  const { prisma, user } = ctx;

  if (!user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "User not authenticated" });
  }

  // Check if gym exists and user has admin access
  const gym = await prisma.gym.findUnique({
    where: { id: gymId, deletedAt: null },
    include: {
      creator: true,
      userRoles: {
        where: { userId: user.id, role: "ADMIN" }
      }
    }
  });

  if (!gym) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Gym not found" });
  }

  // Check if user has admin access to this gym
  const adminProfile = await prisma.adminProfile.findUnique({
    where: { userId: user.id }
  });

  const isCreator = gym.creatorId === adminProfile?.id;
  const isAdmin = gym.userRoles.length > 0;

  if (!isCreator && !isAdmin) {
    throw new TRPCError({ 
      code: "FORBIDDEN", 
      message: "Admin access required to generate pair codes" 
    });
  }

  // Generate a new secure pair code
  let pairCode: string;
  let attempts = 0;
  const maxAttempts = 10;

  do {
    pairCode = generateSecurePairCode();
    attempts++;
    
    // Check if this code already exists (very unlikely but safety check)
    const existingGym = await prisma.gym.findFirst({
      where: { pairCode }
    });

    if (!existingGym) {
      break;
    }

    if (attempts >= maxAttempts) {
      throw new TRPCError({ 
        code: "INTERNAL_SERVER_ERROR", 
        message: "Unable to generate unique pair code" 
      });
    }
  } while (true);

  // Update the gym with the new pair code
  const updatedGym = await prisma.gym.update({
    where: { id: gymId },
    data: { pairCode }
  });

  console.log(`Generated pair code for gym ${gymId}: ${pairCode}`);

  return pairCode;
}

/**
 * Get the current pair code for a gym
 */
export async function getGymPairCode(
  ctx: { prisma: any; user: { id: string } },
  gymId: string
): Promise<string | null> {
  const { prisma, user } = ctx;

  if (!user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "User not authenticated" });
  }

  // Check if gym exists and user has admin access
  const gym = await prisma.gym.findUnique({
    where: { id: gymId, deletedAt: null },
    include: {
      creator: true,
      userRoles: {
        where: { userId: user.id, role: "ADMIN" }
      }
    }
  });

  if (!gym) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Gym not found" });
  }

  // Check if user has admin access to this gym
  const adminProfile = await prisma.adminProfile.findUnique({
    where: { userId: user.id }
  });

  const isCreator = gym.creatorId === adminProfile?.id;
  const isAdmin = gym.userRoles.length > 0;

  if (!isCreator && !isAdmin) {
    throw new TRPCError({ 
      code: "FORBIDDEN", 
      message: "Admin access required to view pair codes" 
    });
  }

  return gym.pairCode;
}

/**
 * Regenerate a pair code for a gym (invalidates the old one)
 */
export async function regenerateGymPairCode(
  ctx: { prisma: any; user: { id: string } },
  gymId: string
): Promise<string> {
  // This is the same as generating a new pair code
  return await generateGymPairCode(ctx, gymId);
}

/**
 * Clear/remove the pair code for a gym (disables pairing)
 */
export async function clearGymPairCode(
  ctx: { prisma: any; user: { id: string } },
  gymId: string
): Promise<void> {
  const { prisma, user } = ctx;

  if (!user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "User not authenticated" });
  }

  // Check if gym exists and user has admin access
  const gym = await prisma.gym.findUnique({
    where: { id: gymId, deletedAt: null },
    include: {
      creator: true,
      userRoles: {
        where: { userId: user.id, role: "ADMIN" }
      }
    }
  });

  if (!gym) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Gym not found" });
  }

  // Check if user has admin access to this gym
  const adminProfile = await prisma.adminProfile.findUnique({
    where: { userId: user.id }
  });

  const isCreator = gym.creatorId === adminProfile?.id;
  const isAdmin = gym.userRoles.length > 0;

  if (!isCreator && !isAdmin) {
    throw new TRPCError({ 
      code: "FORBIDDEN", 
      message: "Admin access required to clear pair codes" 
    });
  }

  // Clear the pair code
  await prisma.gym.update({
    where: { id: gymId },
    data: { pairCode: null }
  });

  console.log(`Cleared pair code for gym ${gymId}`);
}
