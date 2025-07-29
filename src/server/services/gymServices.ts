// src/server/services/gymService.ts
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  createGymInput,
  GymPlanInput,
  paginationInput,
  updateGymInput,
} from "../api/routers/gym/gymSchema";
import { GymStatus } from "@/types/types";

/**
 * Create a new gym (+adminProfile, amenities, images, role) in one transaction.
 */
export async function createGym(
  ctx: { prisma: any; user: { id: string } },
  input: z.infer<typeof createGymInput>
) {
  const { prisma, user } = ctx;
  if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });

  // generate unique slug
  const slug =
    input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") +
    "-" +
    Date.now();

  if (await prisma.gym.findUnique({ where: { slug } })) {
    throw new TRPCError({ code: "CONFLICT", message: "Duplicate slug" });
  }

  // strip out relational fields so they aren’t spread into tx.gym.create
  const { amenities, images, ...gymData } = input;

  return prisma.$transaction(async (tx: any) => {
    // 1) ensure adminProfile
    let adminProfile = await tx.adminProfile.findUnique({
      where: { userId: user.id },
    });
    if (!adminProfile) {
      adminProfile = await tx.adminProfile.create({
        data: { userId: user.id },
      });
    }

    // 2) create the Gym without amenities/images
    const newGym = await tx.gym.create({
      data: {
        ...gymData,
        slug,
        workingHours: input.workingHours || [],
        status: GymStatus.PENDING_APPROVAL,
        creatorId: adminProfile.id,
      },
    });

    // 3) create amenities rows
    if (amenities?.length) {
      await tx.gymAmenity.createMany({
        data: amenities.map((name: string) => ({
          gymId: newGym.id,
          name,
        })),
      });
    }

    // 4) create images rows
    if (images?.length) {
      await tx.gymImage.createMany({
        data: images.map((img) => ({
          gymId: newGym.id,
          url: img.url,
          caption: img.caption,
          order: img.order ?? 0,
        })),
      });
    }

    // 5) assign ADMIN role
    await tx.userRole.create({
      data: { userId: user.id, gymId: newGym.id, role: "ADMIN" },
    });

    return newGym;
  });
}

/**
 * Paginated fetch
 */
export async function findGyms(
  ctx: { prisma: any },
  input: z.infer<typeof paginationInput>
) {
  const { prisma } = ctx;
  const { page, limit, search, status, sortBy, sortOrder } = input;
  const skip = (page - 1) * limit;

  const where: any = { deletedAt: null };
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { address: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.gym.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
    }),
    prisma.gym.count({ where }),
  ]);

  return { data, total };
}

/**
 * Get by ID (404 if missing)
 */
export async function findGymById(ctx: { prisma: any }, id: string) {
  const gym = await ctx.prisma.gym.findUnique({
    where: { id, deletedAt: null },
    include: {
      creator: true,
      admins: true,
      amenities: true,
      images: { orderBy: { order: "asc" } },
      GymPlan: { orderBy: { price: "asc" } },
      classes: {
        where: { startTime: { gte: new Date() } },
        take: 5,
        orderBy: { startTime: "asc" },
      },
      _count: { select: { userRoles: true, classes: true, routines: true } },
      userRoles: {
        where: { role: { in: ["MEMBER"] } },
        include: { user: true },
      },
    },
  });
  if (!gym)
    throw new TRPCError({ code: "NOT_FOUND", message: "Gym not found" });
  return gym;
}

/**
 * Get by slug (404 if missing)
 */
export async function findGymBySlug(ctx: { prisma: any }, slug: string) {
  const gym = await ctx.prisma.gym.findUnique({
    where: { slug, deletedAt: null },
    include: {
      creator: true,
      amenities: true,
      images: { orderBy: { order: "asc" } },
      GymPlan: { orderBy: { price: "asc" } },
    },
  });
  if (!gym)
    throw new TRPCError({ code: "NOT_FOUND", message: "Gym not found" });
  return gym;
}

/**
 * Update (permission-checked)
 */
export async function updateGym(
  ctx: { prisma: any; user: { id: string } },
  input: z.infer<typeof updateGymInput>
) {
  const { prisma, user } = ctx;
  const { id, ...updateData } = input;
  const gym = await prisma.gym.findUnique({
    where: { id },
    include: { creator: true, admins: true },
  });
  if (!gym)
    throw new TRPCError({ code: "NOT_FOUND", message: "Gym not found" });

  const adminProfile = await prisma.adminProfile.findUnique({
    where: { userId: user.id },
  });
  const isCreator = gym.creatorId === adminProfile?.id;
  const isAdmin = gym.admins.some((a: any) => a.userId === user.id);
  if (!isCreator && !isAdmin) throw new TRPCError({ code: "FORBIDDEN" });

  // handle slug-change
  let slugUpdate = {};
  if (updateData.name && updateData.name !== gym.name) {
    const newSlug = updateData.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    if (
      await prisma.gym.findFirst({ where: { slug: newSlug, id: { not: id } } })
    ) {
      throw new TRPCError({ code: "CONFLICT" });
    }
    slugUpdate = { slug: newSlug };
  }

  return prisma.gym.update({
    where: { id },
    data: { ...updateData, ...slugUpdate },
  });
}

/**
 * Soft delete (permission-checked)
 */
export async function deleteGym(
  ctx: { prisma: any; user: { id: string } },
  id: string
) {
  const { prisma, user } = ctx;
  const gym = await prisma.gym.findUnique({
    where: { id },
    include: { creator: true, admins: true },
  });
  if (!gym) throw new TRPCError({ code: "NOT_FOUND" });

  const adminProfile = await prisma.adminProfile.findUnique({
    where: { userId: user.id },
  });
  const isCreator = gym.creatorId === adminProfile?.id;
  const isAdmin = gym.admins.some((a: any) => a.userId === user.id);
  if (!isCreator && !isAdmin) throw new TRPCError({ code: "FORBIDDEN" });

  await prisma.gym.update({
    where: { id },
    data: {
      deletedAt: new Date(),
      deletedByAdminId: adminProfile?.id,
      status: GymStatus.CLOSED,
    },
  });
}

/**
 * Gyms for current admin
 */
export async function findMyGyms(ctx: { prisma: any; user: { id: string } }) {
  const { prisma, user } = ctx;
  if (!user?.id) throw new TRPCError({ code: "UNAUTHORIZED" });

  const adminProfile = await prisma.adminProfile.findUnique({
    where: { userId: user.id },
  });
  if (!adminProfile) return [];

  return prisma.gym.findMany({
    where: {
      OR: [
        { creatorId: adminProfile.id },
        { admins: { some: { id: adminProfile.id } } },
      ],
      deletedAt: null,
    },
    include: {
      amenities: true,
      images: { orderBy: { order: "asc" } },
      GymPlan: true,
      _count: { select: { userRoles: true, classes: true } },
      userRoles: {
        where: { role: { in: ["MEMBER"] } },
        include: { user: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * All amenities
 */
export async function findAmenities(ctx: { prisma: any }) {
  return ctx.prisma.gymAmenity.findMany();
}

//  create Plans

export async function createGymPlan(
  ctx: { prisma: any; user: { id: string } },
  input: z.infer<typeof GymPlanInput>
) {
  const { prisma, user } = ctx;
  if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });

  // 1) ensure the gym exists and isn’t soft-deleted
  const gym = await prisma.gym.findFirst({
    where: { id: input.gymId, deletedAt: null },
  });
  if (!gym) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Gym not found" });
  }

  // 2) (Optional) enforce that the user is an admin of this gym
  const role = await prisma.userRole.findUnique({
    where: { userId_gymId: { userId: user.id, gymId: gym.id } },
  });
  if (role?.role !== "ADMIN") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Not an admin" });
  }

  // 3) create the plan — only the real fields
  const plan = await prisma.gymPlan.create({
    data: {
      gymId: gym.id,
      name: input.name,
      description: input.description,
      price: input.price,
      durationDays: input.durationDays,
    },
  });

  return plan;
}

export async function updateGymPlan(
  ctx: { prisma: any; user: { id: string } },
  input: z.infer<typeof GymPlanInput>
) {
  const { prisma, user } = ctx;
  if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });

  // 1) ensure the plan exists
  const plan = await prisma.gymPlan.findUnique({
    where: { id: input.id },
    include: { gym: true },
  });
  if (!plan) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Plan not found" });
  }

  // 2) (Optional) enforce that the user is an admin of this gym
  const role = await prisma.userRole.findUnique({
    where: { userId_gymId: { userId: user.id, gymId: plan.gymId } },
  });
  if (role?.role !== "ADMIN") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Not an admin" });
  }

  // 3) update the plan
  return prisma.gymPlan.update({
    where: { id: input.id },
    data: {
      name: input.name,
      description: input.description,
      price: input.price,
      durationDays: input.durationDays,
    },
  });
}

export async function deleteGymPlan(
  ctx: { prisma: any; user: { id: string } },
  id: string
) {
  const { prisma, user } = ctx;
  if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });

  // 1) ensure the plan exists
  const plan = await prisma.gymPlan.findUnique({
    where: { id },
    include: { gym: true },
  });
  if (!plan) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Plan not found" });
  }

  // 2) (Optional) enforce that the user is an admin of this gym
  const role = await prisma.userRole.findUnique({
    where: { userId_gymId: { userId: user.id, gymId: plan.gymId } },
  });
  if (role?.role !== "ADMIN") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Not an admin" });
  }

  // 3) delete the plan
  return prisma.gymPlan.delete({ where: { id } });
}

export async function findGymPlans(ctx: { prisma: any }, gymId: string) {
  const plans = await ctx.prisma.gymPlan.findMany({
    where: { gymId },
    orderBy: { price: "asc" },
  });
  return plans;
}

export async function findGymPlanById(ctx: { prisma: any }, id: string) {
  const plan = await ctx.prisma.gymPlan.findUnique({
    where: { id },
    include: { gym: true },
  });
  if (!plan) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Plan not found" });
  }
  return plan;
}
