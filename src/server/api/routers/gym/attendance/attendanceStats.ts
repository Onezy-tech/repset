import { z } from "zod";
import { publicProcedure } from "@/server/api/trpc";
import { getAttendanceStats } from "@/server/services/gym/attendance/getAttendanceStats";

export const attendanceStatsRouter = publicProcedure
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
      console.error("Error in attendanceStatsRouter:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch attendance stats",
      };
    }
  });