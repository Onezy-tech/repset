import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { formatWorkingHoursForStorage } from "@/lib/working-hours-utils";
import { createGymInput, createMinimalGymInput } from "@/server/api/routers/gym/gymSchema";
import { GymStatus } from "@prisma/client";
import { randomBytes } from "crypto";
import { getEmailNotificationService } from "../email/emailNotificationService";
import { getSubscriptionGymAuditLogger } from "../monitoring/subscriptionGymAuditLogger";
import { getDistributedLockService } from "../platform/distributedLockService";
import { ErrorType, getErrorHandlingService } from "../platform/errorHandlingService";
import {
  createSubscriptionValidationService,
  type GymCreationPermission
} from "../platform/subscriptionValidationService";

/**
 * Interface for enhanced gym creation result with subscription context
 */
export interface EnhancedGymCreationResult {
  gym: any; // Gym object from Prisma
  requiresPayment: boolean;
  redirectTo: '/subscription' | '/gym/pending' | string;
  message: string;
  subscriptionContext: GymCreationPermission;
}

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
): Promise<EnhancedGymCreationResult> {
  const { prisma, user } = ctx;
  const startTime = Date.now();
  const errorHandlingService = getErrorHandlingService();
  const lockService = getDistributedLockService();

  console.log(`[createMinimalGym] Starting gym creation for user ${user?.id}`);

  if (!user) throw new TRPCError({ code: "UNAUTHORIZED", message: "User not authenticated" });

  try {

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

    // Use distributed lock to prevent concurrent gym creation by the same user
    const lockKey = `gym_creation:${user.id}`;

    return await lockService.executeWithLock(
      lockKey,
      async () => {
        return await errorHandlingService.executeWithRetry(
          async () => {
            return await performMinimalGymCreation(ctx, input, startTime, slug);
          },
          {
            errorType: ErrorType.DATABASE_TRANSACTION_FAILED,
            userId: user.id,
            operation: 'createMinimalGym',
            retryable: true,
            metadata: { gymName: input.name }
          },
          {
            maxAttempts: 3,
            baseDelayMs: 1000,
            retryableErrors: [
              ErrorType.DATABASE_TRANSACTION_FAILED,
              ErrorType.CONCURRENT_CREATION_CONFLICT,
              ErrorType.SUBSCRIPTION_SERVICE_UNAVAILABLE
            ]
          }
        );
      },
      {
        ttlMs: 30000, // 30 second lock TTL
        maxRetries: 5
      }
    );

  } catch (error) {
    console.error(`[createMinimalGym] Gym creation failed after ${Date.now() - startTime}ms:`, error);

    // Log gym creation failure
    try {
      const auditLogger = getSubscriptionGymAuditLogger(prisma);
      await auditLogger.logGymCreationFailure({
        userId: user.id,
        adminProfileId: user.id, // Use user.id as fallback if adminProfile not available
        result: 'FAILURE',
        details: {
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
          duration: Date.now() - startTime,
          metadata: {
            gymName: input.name,
            creationMethod: 'minimal',
            errorType: error instanceof TRPCError ? error.code : 'UNKNOWN'
          }
        }
      });
    } catch (auditError) {
      console.error('Failed to log gym creation failure audit:', auditError);
    }

    // Re-throw the original error
    throw error;
  }
}

/**
 * Core minimal gym creation logic with enhanced error handling
 */
async function performMinimalGymCreation(
  ctx: { prisma: any; user: { id: string } },
  input: z.infer<typeof createMinimalGymInput>,
  startTime: number,
  slug: string
): Promise<EnhancedGymCreationResult> {
  const { prisma, user } = ctx;
  const errorHandlingService = getErrorHandlingService();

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

    // 2) Validate gym creation permission using subscription validation service with error handling
    console.log(`[createMinimalGym] Validating subscription permissions for admin ${adminProfile.id}`);

    let gymCreationPermission: GymCreationPermission;
    try {
      const subscriptionValidationService = createSubscriptionValidationService(tx);
      gymCreationPermission = await subscriptionValidationService.validateGymCreation(adminProfile.id);
    } catch (validationError) {
      console.error(`[createMinimalGym] Subscription validation failed, applying fallback`, {
        adminProfileId: adminProfile.id,
        error: validationError instanceof Error ? validationError.message : 'Unknown error'
      });

      // Apply fallback logic for subscription service unavailability
      const fallbackResult = await errorHandlingService.handleSubscriptionServiceUnavailable({
        adminProfileId: adminProfile.id,
        userId: user.id,
        operation: 'createMinimalGym',
        originalError: validationError instanceof Error ? validationError : new Error('Unknown error'),
        metadata: { gymName: input.name }
      });

      if (fallbackResult.success) {
        // Use fallback permission that allows creation with pending approval
        gymCreationPermission = {
          canCreate: true,
          reason: fallbackResult.message,
          suggestedAction: 'trial',
          currentGymCount: 0,
          gymLimit: 0,
          hasActivePlan: false,
          planType: undefined
        };
      } else {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Subscription validation failed and fallback unsuccessful",
        });
      }
    }

    // 3) Check if gym creation is allowed
    if (!gymCreationPermission.canCreate) {
      console.log(`[createMinimalGym] Gym creation denied: ${gymCreationPermission.reason}`);

      // Throw appropriate error based on the reason
      if (gymCreationPermission.suggestedAction === 'upgrade') {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: `Plan limit exceeded. ${gymCreationPermission.reason}. Please upgrade your plan to create more gyms.`,
        });
      } else if (gymCreationPermission.suggestedAction === 'payment') {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: `Subscription payment required. ${gymCreationPermission.reason}. Please complete your payment to create gyms.`,
        });
      } else {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: gymCreationPermission.reason || "Gym creation not allowed",
        });
      }
    }

    // 4) Determine gym status based on subscription context
    let gymStatus: GymStatus;
    if (!gymCreationPermission.hasActivePlan) {
      // No plan - gym goes to pending approval
      gymStatus = GymStatus.PENDING_APPROVAL;
      console.log(`[createMinimalGym] No active plan - setting gym status to PENDING_APPROVAL`);
    } else if (gymCreationPermission.planType === 'trial') {
      // Trial plan - gym gets trial status
      gymStatus = GymStatus.ON_TRIAL;
      console.log(`[createMinimalGym] Trial plan detected - setting gym status to ON_TRIAL`);
    } else if (gymCreationPermission.planType === 'active') {
      // Active paid plan - gym is immediately active
      gymStatus = GymStatus.ACTIVE;
      console.log(`[createMinimalGym] Active plan detected - setting gym status to ACTIVE`);
    } else {
      // Fallback to pending approval
      gymStatus = GymStatus.PENDING_APPROVAL;
      console.log(`[createMinimalGym] Unknown plan type - defaulting to PENDING_APPROVAL`);
    }

    // 5) create the Gym with minimal data and appropriate status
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
      status: gymStatus,
      creatorId: adminProfile.id,
      pairCode,
    };

    const newGym = await tx.gym.create({
      data: gymCreateData,
    });

    console.log(`[createMinimalGym] Created gym ${newGym.id} with status ${gymStatus}`);

    // 6) assign ADMIN role
    await tx.userRole.create({
      data: { userId: user.id, gymId: newGym.id, role: "ADMIN" },
    });

    // 7) Update user's platform role to ADMIN (gym owner/subscriber)
    await tx.user.update({
      where: { id: user.id },
      data: { platformRoles: "ADMIN" },
    });

    // 8) Create admin profile for the user (upsert to handle existing)
    await tx.adminProfile.upsert({
      where: { userId: user.id },
      create: { userId: user.id },
      update: {}, // If already exists, don't change anything
    });

    // Store audit context for logging after transaction commits
    const auditContext = {
      userId: user.id,
      adminProfileId: adminProfile.id,
      gymId: newGym.id,
      subscriptionId: gymCreationPermission.hasActivePlan ?
        (gymCreationPermission as any).subscriptionId : undefined,
      planId: gymCreationPermission.hasActivePlan ?
        (gymCreationPermission as any).planId : undefined,
      result: 'SUCCESS' as const,
      details: {
        planName: gymCreationPermission.planName || 'No Plan',
        ...(gymCreationPermission.planType && { planType: gymCreationPermission.planType }),
        currentGymCount: gymCreationPermission.currentGymCount,
        gymLimit: gymCreationPermission.gymLimit,
        gymStatus: gymStatus,
        duration: Date.now() - startTime,
        metadata: {
          gymName: input.name,
          gymSlug: newGym.slug,
          creationMethod: 'minimal'
        }
      }
    };

    return { gym: newGym, subscriptionContext: gymCreationPermission, auditContext };
  }, {
    timeout: 25000, // 25 second timeout for database transaction
  });

  console.log(`[createMinimalGym] Database transaction completed after ${Date.now() - startTime}ms`);

  // 9) Log successful gym creation with subscription context (after transaction commits)
  // Note: Audit logging is done after transaction to avoid foreign key constraint issues
  // The SecurityAuditLog has a foreign key to Gym, so the gym must be committed first
  try {
    const auditLogger = getSubscriptionGymAuditLogger(prisma);
    await auditLogger.logGymCreationSuccess(result.auditContext);
  } catch (auditError) {
    console.error('Failed to log gym creation success audit:', auditError);
    // Don't fail gym creation if audit logging fails
  }

  // 10) Send gym registration notification to admin (async, don't wait)
  setImmediate(async () => {
    try {
      const emailService = getEmailNotificationService();
      await emailService.sendGymRegistrationNotification(result.gym.id);
    } catch (error) {
      console.error("Failed to send gym registration notification:", error);
      // Don't fail gym creation if email fails
    }
  });

  // Final verification outside transaction
  const finalVerification = await prisma.gym.findUnique({
    where: { id: result.gym.id },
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

  // 10) Determine redirect path and message based on gym status and subscription context
  let redirectTo: string;
  let message: string;
  let requiresPayment: boolean;

  if (result.gym.status === GymStatus.PENDING_APPROVAL) {
    redirectTo = '/gym/pending';
    message = 'Gym registered successfully! Please select a plan to activate your gym.';
    requiresPayment = true;
  } else if (result.gym.status === GymStatus.ON_TRIAL) {
    redirectTo = `/gym/${result.gym.slug}`;
    message = `Gym created successfully on trial! You have access until your trial expires.`;
    requiresPayment = false;
  } else if (result.gym.status === GymStatus.ACTIVE) {
    redirectTo = `/gym/${result.gym.slug}`;
    message = 'Gym created successfully and is now active!';
    requiresPayment = false;
  } else {
    redirectTo = '/subscription';
    message = 'Gym created but requires subscription activation.';
    requiresPayment = true;
  }

  console.log(`[createMinimalGym] Gym creation completed successfully after ${Date.now() - startTime}ms`);

  return {
    gym: result.gym,
    requiresPayment,
    redirectTo,
    message,
    subscriptionContext: result.subscriptionContext
  };

}

export async function createGym(
  ctx: { prisma: any; user: { id: string } },
  input: z.infer<typeof createGymInput>
): Promise<EnhancedGymCreationResult> {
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

    // 2) Validate gym creation permission using subscription validation service
    const subscriptionValidationService = createSubscriptionValidationService(tx);
    const gymCreationPermission = await subscriptionValidationService.validateGymCreation(adminProfile.id);

    // 3) Check if gym creation is allowed
    if (!gymCreationPermission.canCreate) {
      // Throw appropriate error based on the reason
      if (gymCreationPermission.suggestedAction === 'upgrade') {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: `Plan limit exceeded. ${gymCreationPermission.reason}. Please upgrade your plan to create more gyms.`,
        });
      } else if (gymCreationPermission.suggestedAction === 'payment') {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: `Subscription payment required. ${gymCreationPermission.reason}. Please complete your payment to create gyms.`,
        });
      } else {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: gymCreationPermission.reason || "Gym creation not allowed",
        });
      }
    }

    // 4) Determine gym status based on subscription context
    let gymStatus: GymStatus;
    if (!gymCreationPermission.hasActivePlan) {
      gymStatus = GymStatus.PENDING_APPROVAL;
    } else if (gymCreationPermission.planType === 'trial') {
      gymStatus = GymStatus.ON_TRIAL;
    } else if (gymCreationPermission.planType === 'active') {
      gymStatus = GymStatus.ACTIVE;
    } else {
      gymStatus = GymStatus.PENDING_APPROVAL;
    }

    // 5) create the Gym with working hours and amenities as JSON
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
      status: gymStatus,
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

    return { gym: newGym, subscriptionContext: gymCreationPermission };
  }, {
    timeout: 25000, // 25 second timeout for database transaction
  });

  // 9) Send gym registration notification to admin (async, don't wait)
  setImmediate(async () => {
    try {
      const emailService = getEmailNotificationService();
      await emailService.sendGymRegistrationNotification(result.gym.id);
    } catch (error) {
      console.error("Failed to send gym registration notification:", error);
      // Don't fail gym creation if email fails
    }
  });

  // Final verification outside transaction
  const finalVerification = await prisma.gym.findUnique({
    where: { id: result.gym.id },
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

  // 10) Determine redirect path and message based on gym status and subscription context
  let redirectTo: string;
  let message: string;
  let requiresPayment: boolean;

  if (result.gym.status === GymStatus.PENDING_APPROVAL) {
    redirectTo = '/gym/pending';
    message = 'Gym registered successfully! Please select a plan to activate your gym.';
    requiresPayment = true;
  } else if (result.gym.status === GymStatus.ON_TRIAL) {
    redirectTo = `/gym/${result.gym.slug}`;
    message = `Gym created successfully on trial! You have access until your trial expires.`;
    requiresPayment = false;
  } else if (result.gym.status === GymStatus.ACTIVE) {
    redirectTo = `/gym/${result.gym.slug}`;
    message = 'Gym created successfully and is now active!';
    requiresPayment = false;
  } else {
    redirectTo = '/subscription';
    message = 'Gym created but requires subscription activation.';
    requiresPayment = true;
  }

  return {
    gym: result.gym,
    requiresPayment,
    redirectTo,
    message,
    subscriptionContext: result.subscriptionContext
  };
}
