import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { GymStatus } from "@prisma/client";
import { createGymInput } from "@/server/api/routers/gym/gymSchema";
import { getEmailNotificationService } from "../email/emailNotificationService";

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

    // 2) create the Gym without working hours, amenities, and images
    const newGym = await tx.gym.create({
      data: {
        ...gymData,
        slug,
        status: GymStatus.PENDING_APPROVAL,
        creatorId: adminProfile.id,
      },
    });

    // 3) create working hours records
    if (workingHours?.length) {
      await tx.workingHour.createMany({
        data: workingHours.map((wh) => ({
          gymId: newGym.id,
          day: wh.day,
          openTime: wh.open, // Map 'open' to 'openTime'
          closeTime: wh.close, // Map 'close' to 'closeTime'
          isOpen: wh.isOpen,
        })),
      });
    }

    // 4) create amenities rows
    if (amenities?.length) {
      await tx.gymAmenity.createMany({
        data: amenities.map((name: string) => ({
          gymId: newGym.id,
          name,
        })),
      });
    }

    // 5) create images rows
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
