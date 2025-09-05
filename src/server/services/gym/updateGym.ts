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

  // Format working hours as JSON if provided
  const formattedData: any = { ...updateData, ...slugUpdate };
  
  if (updateData.workingHours?.length) {
    formattedData.workingHours = formatWorkingHoursForStorage(updateData.workingHours);
  }

  // Format amenities as JSON if provided
  if (updateData.amenities !== undefined) {
    // Store amenities as JSON, supporting both string and object formats
    formattedData.amenitiesJson = updateData.amenities;
    // Remove the amenities field since we're storing it as amenitiesJson
    delete formattedData.amenities;
  }

  // Handle image cleanup for logo and cover image updates
  const imagesToCleanup: string[] = [];
  
  if (updateData.logoUrl !== undefined && gym.logoUrl && updateData.logoUrl !== gym.logoUrl) {
    imagesToCleanup.push(gym.logoUrl);
  }
  
  if (updateData.coverImageUrl !== undefined && gym.coverImageUrl && updateData.coverImageUrl !== gym.coverImageUrl) {
    imagesToCleanup.push(gym.coverImageUrl);
  }

  // Update the gym
  const updatedGym = await prisma.gym.update({
    where: { id },
    data: formattedData,
  });

  // Clean up old images asynchronously (don't wait for completion)
  if (imagesToCleanup.length > 0) {
    Promise.all(imagesToCleanup.map(url => deleteFileByUrl(url)))
      .then(() => console.log('Old gym images cleaned up successfully'))
      .catch(error => console.error('Error cleaning up old gym images:', error));
  }

  return updatedGym;
}
