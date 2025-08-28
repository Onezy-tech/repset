import { TRPCError } from "@trpc/server";
import { router, protectedProcedure } from "@/server/trpc";
import { checkGymLimit } from "@/server/services/platform/subscriptionService";
import { ApiResponse } from "@/types/types";
import { withServerErrorHandling } from "@/lib/errors";

export const gymLimitRouter = router({
  checkLimit: protectedProcedure
    .query(async ({ ctx }) => {
      return await withServerErrorHandling(async () => {
        if (!ctx.user) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "User not authenticated",
          });
        }

        // Get admin profile
        const adminProfile = await ctx.prisma.adminProfile.findUnique({
          where: { userId: ctx.user.id },
        });

        if (!adminProfile) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Admin profile not found. Please complete your profile setup.",
          });
        }

        const gymLimitInfo = await checkGymLimit({ prisma: ctx.prisma }, adminProfile.id);

        const response: ApiResponse<typeof gymLimitInfo> = {
          success: true,
          data: gymLimitInfo,
          message: "Gym limit information retrieved successfully",
          requestId: ctx.requestId,
          userId: ctx.user.id,
          path: "platform.gymLimit.checkLimit",
        };

        return response;
      });
    }),
});