import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { formatWorkingHoursForStorage } from "@/lib/working-hours-utils";
import { createGymInput, createMinimalGymInput } from "@/server/api/routers/gym/gymSchema";
import { GymStatus } from "@prisma/client";
import { randomBytes } from "crypto";
import { getEmailNotificationService } from "../email/emailNotificationService";

/**
 * Generate a secure random pair code for gym bridge device pairing
 */
function generateSecurePairCode(): string {
  // Generate a secure random code with 12 characters (6 bytes = 12 hex chars)
  const randomCode = randomBytes(6).toString('hex').toUpperCase();

  // Format as XXX-XXX-XXX for better readability
  return `${randomCode.slice(0, 4)}-${randomCode.slice(4, 8)}-${randomCode.slice(8, 12)}`;
}

export async function createMinimalGym(
  ctx: { prisma: any; user: { id: string } },
  input: z.infer<typeof createMinimalGymInput>
) {
  const { prisma, user } = ctx;
  const startTime = Date.now();

  console.log(`[createMinimalGym] Starting gym creation for user ${user?.id}`);

  if (!user) throw new TRPCError({ code: "UNAUTHORIZED", message: "User not authenticated" });

  // Validate required fields for minimal gym creation
  if (!input.name?.trim()) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Gym name is required" });
  }

  if (!input.address?.trim()) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Address is required" });
  }

  if (!input.phone?.trim()) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Phone number is required" });
  }

  if (!input.email?.trim()) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Email is required" });
  }

  if (typeof input.latitude !== 'number' || typeof input.longitude !== 'number') {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Location coordinates are required" });
  }

  // generate unique slug
  const baseSlug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  let slug = baseSlug;
  let counter = 1;

  // Ensure slug uniqueness
  while (await prisma.gym.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  console.log(`[createMinimalGym] Starting database transaction after ${Date.now() - startTime}ms`);

  const result = await prisma.$transaction(async (tx: any) => {

    // 1) ensure adminProfile
    let adminProfile = await tx.adminProfile.findUnique({
      where: { userId: user.id },
    });

    if (!adminProfile) {
      adminProfile = await tx.adminProfile.create({
        data: { userId: user.id },
      });
    }

    // 2) Check if user has any active subscription (optional check - gym can be created without subscription)
    // The gym limit will be enforced after payment during the approval process
    const existingSubscription = await tx.platformSubscription.findUnique({
      where: { adminProfileId: adminProfile.id },
      include: { plan: true },
    });

    // 3) create the Gym with minimal data and default values for optional fields
    // Generate initial pair code for the gym
    const pairCode = generateSecurePairCode();

    const gymCreateData = {
      name: input.name,
      address: input.address,
      phone: input.phone,
      email: input.email,
      latitude: input.latitude,
      longitude: input.longitude,
      timezone: input.timezone || "Asia/Kolkata",
      slug,
      // Set default values for optional fields
      description: null,
      logoUrl: null,
      coverImageUrl: null,
      workingHours: null,
      amenitiesJson: null,
      website: null,
      status: GymStatus.PENDING_APPROVAL,
      creatorId: adminProfile.id,
      pairCode,
    };

    const newGym = await tx.gym.create({
      data: gymCreateData,
    });

    // 4) assign ADMIN role
    await tx.userRole.create({
      data: { userId: user.id, gymId: newGym.id, role: "ADMIN" },
    });

    // 5) Update user's platform role to ADMIN (gym owner/subscriber)
    await tx.user.update({
      where: { id: user.id },
      data: { platformRoles: "ADMIN" },
    });

    // 6) Create admin profile for the user
    await tx.adminProfile.upsert({
      where: { userId: user.id },
      create: { userId: user.id },
      update: {}, // If already exists, don't change anything
    });

    return newGym;
  }, {
    timeout: 25000, // 25 second timeout for database transaction
  });

  console.log(`[createMinimalGym] Database transaction completed after ${Date.now() - startTime}ms`);

  // 7) Send gym registration notification to admin (async, don't wait)
  setImmediate(async () => {
    try {
      const emailService = getEmailNotificationService();
      await emailService.sendGymRegistrationNotification(result.id);
    } catch (error) {
      console.error("Failed to send gym registration notification:", error);
      // Don't fail gym creation if email fails
    }
  });

  // Final verification outside transaction
  const finalVerification = await prisma.gym.findUnique({
    where: { id: result.id },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      createdAt: true,
      creatorId: true
    }
  });

  if (!finalVerification) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Gym creation failed - not found in database"
    });
  }

  console.log(`[createMinimalGym] Gym creation completed successfully after ${Date.now() - startTime}ms`);
  return result;
}

export async function createGym(
  ctx: { prisma: any; user: { id: string } },
  input: z.infer<typeof createGymInput>
) {
  const { prisma, user } = ctx;

  if (!user) throw new TRPCError({ code: "UNAUTHORIZED", message: "User not authenticated" });

  // Validate required fields
  if (!input.name?.trim()) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Gym name is required" });
  }

  if (!input.address?.trim()) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Address is required" });
  }

  // generate unique slug
  const baseSlug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  let slug = baseSlug;
  let counter = 1;

  // Ensure slug uniqueness
  while (await prisma.gym.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }



  // strip out relational fields so they aren't spread into tx.gym.create
  const { amenities, images, workingHours, logoUrl, coverImageUrl, galleryImages, ...gymData } = input;

  const result = await prisma.$transaction(async (tx: any) => {

    // 1) ensure adminProfile
    let adminProfile = await tx.adminProfile.findUnique({
      where: { userId: user.id },
    });

    if (!adminProfile) {
      adminProfile = await tx.adminProfile.create({
        data: { userId: user.id },
      });
    }

    // 2) Check if user has any active subscription (optional check - gym can be created without subscription)
    // The gym limit will be enforced after payment during the approval process
    const existingSubscription = await tx.platformSubscription.findUnique({
      where: { adminProfileId: adminProfile.id },
      include: { plan: true },
    });

    // 3) create the Gym with working hours and amenities as JSON
    const workingHoursJson = workingHours?.length
      ? formatWorkingHoursForStorage(workingHours)
      : null;

    const amenitiesJson = amenities?.length
      ? amenities
      : null;

    // Generate initial pair code for the gym
    const pairCode = generateSecurePairCode();

    const gymCreateData = {
      ...gymData,
      slug,
      workingHours: workingHoursJson,
      amenitiesJson: amenitiesJson,
      logoUrl: logoUrl || null,
      coverImageUrl: coverImageUrl || null,
      status: GymStatus.PENDING_APPROVAL,
      creatorId: adminProfile.id,
      pairCode,
    };
    const newGym = await tx.gym.create({
      data: gymCreateData,
    });

    // 4) create images rows - handle both new format and legacy format
    const imagesToCreate = [];

    // Handle gallery images from new format
    if (galleryImages?.length) {
      imagesToCreate.push(...galleryImages.map(img => ({
        gymId: newGym.id,
        url: img.url,
        caption: img.caption || '',
        order: img.order ?? 0,
        imageType: 'GALLERY' as const,
      })));
    }

    // Handle legacy images format for backward compatibility
    if (images?.length) {
      imagesToCreate.push(...images.map(img => ({
        gymId: newGym.id,
        url: img.url,
        caption: img.caption || '',
        order: img.order ?? 0,
        imageType: 'GALLERY' as const,
      })));
    }

    // Create all images
    if (imagesToCreate.length > 0) {
      for (const img of imagesToCreate) {
        await tx.gymImage.create({
          data: img,
        });
      }
    }

    // 6) assign ADMIN role
    await tx.userRole.create({
      data: { userId: user.id, gymId: newGym.id, role: "ADMIN" },
    });

    // 7) Update user's platform role to ADMIN (gym owner/subscriber)
    await tx.user.update({
      where: { id: user.id },
      data: { platformRoles: "ADMIN" },
    });

    // 8) Create admin profile for the user
    await tx.adminProfile.upsert({
      where: { userId: user.id },
      create: { userId: user.id },
      update: {}, // If already exists, don't change anything
    });

    // 9) Send gym registration notification to admin (async, don't wait)
    setImmediate(async () => {
      try {
        const emailService = getEmailNotificationService();
        await emailService.sendGymRegistrationNotification(newGym.id);
      } catch (error) {
        console.error("Failed to send gym registration notification:", error);
        // Don't fail gym creation if email fails
      }
    });

    return newGym;
  }, {
    timeout: 25000, // 25 second timeout for database transaction
  });

  // Final verification outside transaction
  const finalVerification = await prisma.gym.findUnique({
    where: { id: result.id },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      createdAt: true,
      creatorId: true
    }
  });

  if (!finalVerification) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Gym creation failed - not found in database"
    });
  }


  return result;
}
