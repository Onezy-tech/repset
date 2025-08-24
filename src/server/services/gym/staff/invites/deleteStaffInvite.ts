import { ServiceContext } from "@/server/types/serviceContext";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";

export async function deleteStaffInvite(ctx: ServiceContext, inviteId: string) {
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

      // Find the staff invite and check permissions
      const staffInvite = await ctx.prisma.staffInvite.findUnique({
        where: {
          id: inviteId,
        },
        include: {
          gym: true,
        },
      });

      if (!staffInvite) {
        throw new Error("Staff invite not found");
      }

      // Check if admin has permission to delete this invite
      const gymAccess = await ctx.prisma.gym.findFirst({
        where: {
          id: staffInvite.gymId,
          OR: [
            { creatorId: adminProfile.id },
            { admins: { some: { id: adminProfile.id } } },
          ],
        },
      });

      if (!gymAccess) {
        throw new Error("You don't have permission to delete this invite");
      }

      // Delete the staff invite
      await ctx.prisma.staffInvite.delete({
        where: {
          id: inviteId,
        },
      });

      return { success: true, message: "Staff invite deleted successfully" };
    },
    {
      operationName: "deleteStaffInvite",
      userId: ctx.user.id,
      requestId: ctx.requestId,
    }
  );
}
