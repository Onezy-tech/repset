import { ServiceContext } from "@/server/types/serviceContext";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";

export async function deleteMemberInvite(ctx: ServiceContext, inviteId: string) {
  return withServiceErrorHandling(
    async () => {
      // Get the admin profile for the current user
      const adminProfile = await ctx.prisma.adminProfile.findFirst({
        where: {
          userId: ctx.user.id,
        },
      });

      if (!adminProfile) {
        throw new Error("Admin profile not found");
      }

      // Find the member invite and check permissions
      const memberInvite = await ctx.prisma.memberInvite.findUnique({
        where: {
          id: inviteId,
        },
        include: {
          gym: true,
        },
      });

      if (!memberInvite) {
        throw new Error("Member invite not found");
      }

      // Check if admin has permission to delete this invite
      const gymAccess = await ctx.prisma.gym.findFirst({
        where: {
          id: memberInvite.gymId,
          OR: [
            { creatorId: adminProfile.id },
            { admins: { some: { id: adminProfile.id } } },
          ],
        },
      });

      if (!gymAccess) {
        throw new Error("You don't have permission to delete this invite");
      }

      // Delete the member invite
      await ctx.prisma.memberInvite.delete({
        where: {
          id: inviteId,
        },
      });

      return { success: true, message: "Member invite deleted successfully" };
    },
    {
      operationName: "deleteMemberInvite",
      userId: ctx.user.id,
      requestId: ctx.requestId,
    }
  );
}
