import { TRPCError } from "@trpc/server";
import {  GymStatus  } from "@/lib/prisma/generated/client";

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
