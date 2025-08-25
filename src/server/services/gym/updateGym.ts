import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { updateGymInput } from "@/server/api/routers/gym/gymSchema";
import { formatWorkingHoursForStorage } from "@/lib/working-hours-utils";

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
  let formattedData: any = { ...updateData, ...slugUpdate };
  
  if (updateData.workingHours?.length) {
    formattedData.workingHours = formatWorkingHoursForStorage(updateData.workingHours);
  }

  return prisma.gym.update({
    where: { id },
    data: formattedData,
  });
}
