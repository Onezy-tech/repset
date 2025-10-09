import { protectedProcedure } from "@/server/api/trpc";
import { getAttendanceStats } from "@/server/services/gym/attendance/getAttendanceStats";
import { z } from "zod";

export const attendanceStatsRouter = protectedProcedure
  .input(
    z.object({
      gymId: z.string().min(1, "Gym ID is required"),
    })
  )
  .query(async ({ ctx, input }) => {
    try {
      const stats = await getAttendanceStats(ctx, input);

      return {
        success: true,
        data: stats,
      };
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in attendanceStatsRouter:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch attendance stats",
      };
    }
  });