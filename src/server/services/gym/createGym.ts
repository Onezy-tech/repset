import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { GymStatus } from "@/types/types";
import { createGymInput } from "@/server/api/routers/gym/gymSchema";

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
