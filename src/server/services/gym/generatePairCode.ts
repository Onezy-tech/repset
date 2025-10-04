import { TRPCError } from "@trpc/server";

/**
 * Generate a secure random pair code for gym bridge device pairing
 * Format: ABC1-DEF2-GHI3 (12 characters in 4-4-4 format)
 */
function generateSecurePairCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';

  for (let i = 0; i < 12; i++) {
    if (i > 0 && i % 4 === 0) code += '-';
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return code;
}

/**
 * Generate and store a pair code for a gym using the new PairCode table
 */
export async function generateGymPairCode(
  ctx: { prisma: any; user: { id: string } },
  gymId: string,
  expiryMinutes: number = 30
): Promise<{ pairCode: string; expiresAt: Date }> {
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

  console.log(`Generate permission check for user ${user.id} on gym ${gymId}:`);
  console.log(`- adminProfile:`, adminProfile);
  console.log(`- gym.creatorId:`, gym.creatorId);
  console.log(`- isCreator:`, isCreator);
  console.log(`- gym.userRoles:`, gym.userRoles);
  console.log(`- isAdmin:`, isAdmin);
  console.log(`- hasAccess:`, isCreator || isAdmin);

  if (!isCreator && !isAdmin) {
    console.log(`❌ Permission denied for user ${user.id} on gym ${gymId}`);
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Admin access required to generate pair codes"
    });
  }

  console.log(`✅ Permission granted for user ${user.id} on gym ${gymId}`);

  // Test database connection
  try {
    const testCount = await prisma.pairCode.count();
    console.log(`Database connection test - current pairCode count: ${testCount}`);
  } catch (dbError) {
    console.error(`❌ Database connection error:`, dbError);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Database connection failed"
    });
  }

  // Use a transaction to ensure atomicity
  const result = await prisma.$transaction(async (tx: any) => {
    // Expire any existing unused pair codes for this gym
    await tx.pairCode.updateMany({
      where: {
        gymId: gymId,
        used: false,
        expiresAt: { gt: new Date() }
      },
      data: {
        expiresAt: new Date() // Expire immediately
      }
    });

    // Generate a new secure pair code
    let pairCode: string;
    let attempts = 0;
    const maxAttempts = 10;

    do {
      pairCode = generateSecurePairCode();
      attempts++;

      // Check if this code already exists
      const existingCode = await tx.pairCode.findUnique({
        where: { code: pairCode }
      });

      if (!existingCode) {
        break;
      }

      if (attempts >= maxAttempts) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Unable to generate unique pair code"
        });
      }
    } while (true);

    // Calculate expiration time
    const expiresAt = new Date(Date.now() + (expiryMinutes * 60 * 1000));

    // Create new pair code record
    const pairCodeRecord = await tx.pairCode.create({
      data: {
        code: pairCode,
        gymId: gymId,
        expiresAt: expiresAt,
        createdBy: user.id
      }
    });

    console.log(`Generated pair code for gym ${gymId}: ${pairCode} (expires: ${expiresAt})`);
    console.log(`Created pair code record:`, pairCodeRecord);

    return { pairCode, expiresAt };
  });

  // Verify the record was created correctly (outside transaction)
  const verifyRecord = await prisma.pairCode.findFirst({
    where: {
      gymId: gymId,
      used: false,
      expiresAt: { gt: new Date() }
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
  console.log(`Verification query result:`, verifyRecord);

  return result;
}

/**
 * Get the current active pair code for a gym
 */
export async function getGymPairCode(
  ctx: { prisma: any; user: { id: string } },
  gymId: string
): Promise<{ pairCode: string; expiresAt: Date } | null> {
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

  console.log(`Permission check for user ${user.id} on gym ${gymId}:`);
  console.log(`- adminProfile:`, adminProfile);
  console.log(`- gym.creatorId:`, gym.creatorId);
  console.log(`- isCreator:`, isCreator);
  console.log(`- gym.userRoles:`, gym.userRoles);
  console.log(`- isAdmin:`, isAdmin);
  console.log(`- hasAccess:`, isCreator || isAdmin);

  if (!isCreator && !isAdmin) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Admin access required to view pair codes"
    });
  }

  // Find the most recent active pair code for this gym
  const activePairCode = await prisma.pairCode.findFirst({
    where: {
      gymId: gymId,
      used: false,
      expiresAt: { gt: new Date() }
    },
    orderBy: {
      createdAt: 'desc'
    }
  });

  console.log(`getGymPairCode for gym ${gymId}:`, activePairCode);

  if (!activePairCode) {
    console.log(`No active pair code found for gym ${gymId}`);
    return null;
  }

  const result = {
    pairCode: activePairCode.code,
    expiresAt: activePairCode.expiresAt
  };

  console.log(`Returning pair code data for gym ${gymId}:`, result);
  return result;
}

/**
 * Regenerate a pair code for a gym (invalidates the old one)
 */
export async function regenerateGymPairCode(
  ctx: { prisma: any; user: { id: string } },
  gymId: string
): Promise<{ pairCode: string; expiresAt: Date }> {
  // This is the same as generating a new pair code (which expires old ones)
  return await generateGymPairCode(ctx, gymId);
}

/**
 * Clear/expire all active pair codes for a gym (disables pairing)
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

  // Expire all active pair codes for this gym
  await prisma.pairCode.updateMany({
    where: {
      gymId: gymId,
      used: false,
      expiresAt: { gt: new Date() }
    },
    data: {
      expiresAt: new Date() // Expire immediately
    }
  });

  console.log(`Cleared all pair codes for gym ${gymId}`);
}