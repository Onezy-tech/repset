import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { GymStatus } from "@prisma/client";
import { createGymInput } from "@/server/api/routers/gym/gymSchema";
import { getEmailNotificationService } from "../email/emailNotificationService";
import { formatWorkingHoursForStorage } from "@/lib/working-hours-utils";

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

  // strip out relational fields so they aren't spread into tx.gym.create
  const { amenities, images, workingHours, ...gymData } = input;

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

    // 2) create the Gym with working hours and amenities as JSON
    const workingHoursJson = workingHours?.length 
      ? formatWorkingHoursForStorage(workingHours)
      : null;

    const amenitiesJson = amenities?.length 
      ? amenities
      : null;

    const newGym = await tx.gym.create({
      data: {
        ...gymData,
        slug,
        workingHours: workingHoursJson,
        amenitiesJson: amenitiesJson,
        status: GymStatus.PENDING_APPROVAL,
        creatorId: adminProfile.id,
      },
    });

    // 4) create images rows
    if (images?.length) {
      // Create images one by one instead of using createMany
      for (const img of images) {
        await tx.gymImage.create({
          data: {
            gymId: newGym.id,
            url: img.url,
            caption: img.caption,
            order: img.order ?? 0,
          },
        });
      }
    }

    // 6) assign ADMIN role
    await tx.userRole.create({
      data: { userId: user.id, gymId: newGym.id, role: "ADMIN" },
    });

    // 7) Update user's platform role to ADMIN
    await tx.user.update({
      where: { id: user.id },
      data: { platformRoles: "ADMIN" },
    });

    // 8) Send gym registration notification to admin
    try {
      const emailService = getEmailNotificationService();
      await emailService.sendGymRegistrationNotification(newGym.id);
      console.log("Gym registration notification sent");
    } catch (error) {
      console.error("Failed to send gym registration notification:", error);
      // Don't fail gym creation if email fails
    }

    return newGym;
  });
}
