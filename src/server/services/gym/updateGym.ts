import { formatWorkingHoursForStorage } from "@/lib/working-hours-utils";
import { updateGymInput } from "@/server/api/routers/gym/gymSchema";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { deleteFileByUrl } from "../uploadthing/fileCleanup";

export async function updateGym(
  ctx: { prisma: any; user: { id: string } },
  input: z.infer<typeof updateGymInput>
) {
  const { prisma, user } = ctx;
  const { id, ...updateData } = input;

  try {
    const gym = await prisma.gym.findUnique({
      where: { id },
      include: { creator: true, admins: true },
    });

    if (!gym) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Gym not found" });
    }

    const adminProfile = await prisma.adminProfile.findUnique({
      where: { userId: user.id },
    });

    const isCreator = gym.creatorId === adminProfile?.id;
    const isAdmin = gym.admins.some((a: any) => a.userId === user.id);

    if (!isCreator && !isAdmin) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "You don't have permission to update this gym"
      });
    }

    // Handle slug change with better conflict resolution
    let slugUpdate = {};
    if (updateData.name && updateData.name.trim() !== gym.name) {
      const baseName = updateData.name.trim();
      const newSlug = baseName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");

      // Check for slug conflicts and append number if needed
      let counter = 1;
      let finalSlug = newSlug;

      while (await prisma.gym.findFirst({
        where: { slug: finalSlug, id: { not: id } }
      })) {
        finalSlug = `${newSlug}-${counter}`;
        counter++;
      }

      slugUpdate = { slug: finalSlug };
    }

    // Format working hours as JSON if provided
    const formattedData: any = { ...updateData, ...slugUpdate };

    if (updateData.workingHours?.length) {
      try {
        formattedData.workingHours = formatWorkingHoursForStorage(updateData.workingHours);
      } catch (error) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Invalid working hours format"
        });
      }
    }

    // Format amenities as JSON if provided with better error handling
    if (updateData.amenities !== undefined) {
      try {
        // Ensure amenities is properly formatted
        let amenitiesData = updateData.amenities;

        // Validate amenities format
        if (Array.isArray(amenitiesData)) {
          // Filter out empty strings and validate each item
          amenitiesData = amenitiesData
            .filter(item => {
              if (typeof item === 'string') {
                return item.trim().length > 0;
              } else if (typeof item === 'object' && item !== null) {
                return item.name && typeof item.name === 'string' && item.name.trim().length > 0;
              }
              return false;
            })
            .map(item => {
              if (typeof item === 'string') {
                return item.trim();
              }
              return item;
            });
        }

        formattedData.amenitiesJson = JSON.stringify(amenitiesData);
        // Remove the amenities field since we're storing it as amenitiesJson
        delete formattedData.amenities;
      } catch (error) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Invalid amenities format"
        });
      }
    }

    // Validate email format if provided
    if (updateData.email && updateData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(updateData.email.trim())) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Invalid email format"
        });
      }
    }

    // Validate website URL if provided
    if (updateData.website && updateData.website.trim()) {
      try {
        const url = updateData.website.trim();
        // Add protocol if missing
        const fullUrl = url.startsWith('http') ? url : `https://${url}`;
        new URL(fullUrl);
        formattedData.website = fullUrl;
      } catch (error) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Invalid website URL format"
        });
      }
    }

    // Handle image cleanup for logo and cover image updates
    const imagesToCleanup: string[] = [];

    // Handle logo removal or replacement
    if (updateData.logoUrl !== undefined && gym.logoUrl) {
      if (updateData.logoUrl === null || (updateData.logoUrl && updateData.logoUrl !== gym.logoUrl)) {
        imagesToCleanup.push(gym.logoUrl);
      }
    }

    // Handle cover image removal or replacement
    if (updateData.coverImageUrl !== undefined && gym.coverImageUrl) {
      if (updateData.coverImageUrl === null || (updateData.coverImageUrl && updateData.coverImageUrl !== gym.coverImageUrl)) {
        imagesToCleanup.push(gym.coverImageUrl);
      }
    }

    // Convert null values to actual null for database storage
    if (updateData.logoUrl === null) {
      formattedData.logoUrl = null;
    }
    if (updateData.coverImageUrl === null) {
      formattedData.coverImageUrl = null;
    }

    // Update the gym
    const updatedGym = await prisma.gym.update({
      where: { id },
      data: formattedData,
    });

    // Clean up old images asynchronously (don't wait for completion)
    if (imagesToCleanup.length > 0) {
      Promise.all(imagesToCleanup.map(url => deleteFileByUrl(url)))
        .then(() => )
        .catch(error => process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error cleaning up old gym images:', error));
    }

    return updatedGym;

  } catch (error) {
    // Re-throw TRPC errors as-is
    if (error instanceof TRPCError) {
      throw error;
    }

    // Handle Prisma errors
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      throw new TRPCError({
        code: "CONFLICT",
        message: "A gym with this name already exists"
      });
    }

    // Generic error handling
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error updating gym:', error);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to update gym. Please try again."
    });
  }
}
