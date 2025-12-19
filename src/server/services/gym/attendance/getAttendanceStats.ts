import { type Context } from "@/server/api/trpc";
import { TRPCError } from "@trpc/server";

interface AttendanceStatsInput {
  gymId: string;
}

interface HourlyData {
  hour: string;
  count: number;
}

interface WeeklyData {
  day: string;
  count: number;
}

interface AttendanceStats {
  todayCheckins: number;
  currentlyInside: number;
  peakHour: string;
  monthlyGrowth: string;
  hourlyData: HourlyData[];
  weeklyStats: WeeklyData[];
  memberRetention: number;
  avgSessionDuration: number;
  capacityUsage: number;
}

export async function getAttendanceStats(
  ctx: Context,
  input: AttendanceStatsInput
): Promise<AttendanceStats> {
  try {
    const { gymId } = input;

    // Get today's date range
    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000);

    // Get this week's date range
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    // Get last month's date range for growth calculation
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // Today's check-ins
    const todayCheckins = await ctx.prisma.attendance.count({
      where: {
        gymId,
        checkInAt: {
          gte: startOfToday,
          lt: endOfToday,
        },
      },
    });

    // Currently inside (checked in but not checked out today)
    const currentlyInside = await ctx.prisma.attendance.count({
      where: {
        gymId,
        checkInAt: {
          gte: startOfToday,
          lt: endOfToday,
        },
        checkOutAt: null,
      },
    });

    // Get hourly data for today
    const hourlyAttendance = await ctx.prisma.attendance.findMany({
      where: {
        gymId,
        checkInAt: {
          gte: startOfToday,
          lt: endOfToday,
        },
      },
      select: {
        checkInAt: true,
      },
    });

    // Process hourly data
    const hourlyData: HourlyData[] = [];
    for (let hour = 6; hour <= 22; hour++) {
      const hourStart = new Date(startOfToday);
      hourStart.setHours(hour, 0, 0, 0);
      const hourEnd = new Date(startOfToday);
      hourEnd.setHours(hour + 1, 0, 0, 0);

      const count = hourlyAttendance.filter(
        (attendance) =>
          attendance.checkInAt >= hourStart && attendance.checkInAt < hourEnd
      ).length;

      const displayHour = hour <= 12 ? `${hour} AM` : `${hour - 12} PM`;
      if (hour === 12) {
        hourlyData.push({ hour: "12 PM", count });
      } else {
        hourlyData.push({ hour: displayHour, count });
      }
    }

    // Find peak hour
    const peakHourData = hourlyData.reduce((max, current) =>
      current.count > max.count ? current : max
    );
    const peakHour = peakHourData.hour;

    // Get weekly data
    const weeklyAttendance = await ctx.prisma.attendance.findMany({
      where: {
        gymId,
        checkInAt: {
          gte: startOfWeek,
        },
      },
      select: {
        checkInAt: true,
      },
    });

    // Process weekly data
    const weeklyStats: WeeklyData[] = [];
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    
    for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
      const dayStart = new Date(startOfWeek);
      dayStart.setDate(startOfWeek.getDate() + dayIndex);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayStart.getDate() + 1);

      const count = weeklyAttendance.filter(
        (attendance) =>
          attendance.checkInAt >= dayStart && attendance.checkInAt < dayEnd
      ).length;

      weeklyStats.push({
        day: dayNames[dayIndex]!,
        count,
      });
    }

    // Calculate monthly growth
    const lastMonthCheckins = await ctx.prisma.attendance.count({
      where: {
        gymId,
        checkInAt: {
          gte: lastMonth,
          lt: thisMonth,
        },
      },
    });

    const thisMonthCheckins = await ctx.prisma.attendance.count({
      where: {
        gymId,
        checkInAt: {
          gte: thisMonth,
        },
      },
    });

    const growthRate = lastMonthCheckins > 0 
      ? ((thisMonthCheckins - lastMonthCheckins) / lastMonthCheckins) * 100
      : 0;
    
    const monthlyGrowth = growthRate >= 0 
      ? `+${growthRate.toFixed(1)}%` 
      : `${growthRate.toFixed(1)}%`;

    // Calculate member retention (simplified - active members this month vs last month)
    const activeThisMonth = await ctx.prisma.attendance.groupBy({
      by: ["userId"],
      where: {
        gymId,
        checkInAt: {
          gte: thisMonth,
        },
      },
    });

    const activeLastMonth = await ctx.prisma.attendance.groupBy({
      by: ["userId"],
      where: {
        gymId,
        checkInAt: {
          gte: lastMonth,
          lt: thisMonth,
        },
      },
    });

    const retentionRate = activeLastMonth.length > 0
      ? (activeThisMonth.length / activeLastMonth.length) * 100
      : 100;

    // Calculate average session duration (simplified - assume 1.2 hours average)
    const avgSessionDuration = 1.2;

    // Calculate capacity usage (simplified - assume 50 person capacity)
    const assumedCapacity = 50;
    const capacityUsage = Math.min((currentlyInside / assumedCapacity) * 100, 100);

    return {
      todayCheckins,
      currentlyInside,
      peakHour,
      monthlyGrowth,
      hourlyData,
      weeklyStats,
      memberRetention: Math.round(retentionRate * 10) / 10,
      avgSessionDuration,
      capacityUsage: Math.round(capacityUsage),
    };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching attendance stats:", error);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to fetch attendance statistics",
    });
  }
}
