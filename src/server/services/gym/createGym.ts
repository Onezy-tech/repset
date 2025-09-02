import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { GymStatus } from "@prisma/client";
import { createGymInput } from "@/server/api/routers/gym/gymSchema";
import { getEmailNotificationService } from "../email/emailNotificationService";
import { formatWorkingHoursForStorage } from "@/lib/working-hours-utils";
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

    // 2) Check if user has any active subscription (optional check - gym can be created without subscription)
    // The gym limit will be enforced after payment during the approval process
    const existingSubscription = await tx.platformSubscription.findUnique({
      where: { adminProfileId: adminProfile.id },
      include: { plan: true },
    });

    // Log subscription status for debugging
    console.log("Admin subscription status:", {
      adminProfileId: adminProfile.id,
      hasSubscription: !!existingSubscription,
      subscriptionStatus: existingSubscription?.status,
      planName: existingSubscription?.plan?.name,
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

    const newGym = await tx.gym.create({
      data: {
        ...gymData,
        slug,
        workingHours: workingHoursJson,
        amenitiesJson: amenitiesJson,
        logoUrl: logoUrl || null,
        coverImageUrl: coverImageUrl || null,
        status: GymStatus.PENDING_APPROVAL,
        creatorId: adminProfile.id,
        pairCode,
      },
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
