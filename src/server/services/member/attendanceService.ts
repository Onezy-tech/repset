import {  PrismaClient  } from "@/lib/prisma/generated/client";

export interface AttendanceStats {
  todayCheckIn: {
    checkInTime: Date;
    checkOutTime: Date | null;
    isCheckedIn: boolean;
  } | null;
  currentStreak: number;
  totalSubscriptionDays: number;
  checkedInDays: number;
  subscriptionProgress: number;
}

/**
 * Get comprehensive attendance statistics for a member
 */
export async function getMemberAttendanceStats(
  prisma: PrismaClient,
  userId: string,
  gymId: string
): Promise<AttendanceStats> {
  // Get today's date range
  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000);

  // Check if user checked in today
  const todayCheckIn = await prisma.attendance.findFirst({
    where: {
      userId,
      gymId,
      checkInAt: {
        gte: startOfToday,
        lt: endOfToday,
      },
    },
    select: {
      checkInAt: true,
      checkOutAt: true,
    },
  });

  // Get user's gym subscription to calculate total days
  const subscription = await prisma.gymSubscription.findFirst({
    where: {
      memberProfile: {
        userId,
      },
      plan: {
        gymId,
      },
      status: 'ACTIVE',
    },
    include: {
      plan: true,
    },
  });

  // Calculate total subscription days and checked-in days
  let totalSubscriptionDays = 0;
  let checkedInDays = 0;

  if (subscription) {
    const subscriptionStart = subscription.startDate;
    const subscriptionEnd = subscription.currentPeriodEnd || new Date();
    const daysDiff = Math.ceil((subscriptionEnd.getTime() - subscriptionStart.getTime()) / (1000 * 60 * 60 * 24));
    totalSubscriptionDays = Math.max(daysDiff, 0);

    // Count unique days with check-ins during subscription period
    const checkedInDaysResult = await prisma.attendance.groupBy({
      by: ['checkInAt'],
      where: {
        userId,
        gymId,
        checkInAt: {
          gte: subscriptionStart,
          lte: subscriptionEnd,
        },
      },
    });

    // Count unique days (group by date only, not time)
    const uniqueDays = new Set();
    checkedInDaysResult.forEach((record) => {
      const dateOnly = record.checkInAt.toISOString().split('T')[0];
      uniqueDays.add(dateOnly);
    });
    checkedInDays = uniqueDays.size;
  }

  // Calculate current streak
  const currentStreak = await calculateAttendanceStreak(prisma, userId, gymId);

  return {
    todayCheckIn: todayCheckIn ? {
      checkInTime: todayCheckIn.checkInAt,
      checkOutTime: todayCheckIn.checkOutAt,
      isCheckedIn: !todayCheckIn.checkOutAt,
    } : null,
    currentStreak,
    totalSubscriptionDays,
    checkedInDays,
    subscriptionProgress: totalSubscriptionDays > 0 ? (checkedInDays / totalSubscriptionDays) * 100 : 0,
  };
}

/**
 * Calculate attendance streak for a user
 * Counts consecutive days with check-ins, excluding gym closed days
 */
export async function calculateAttendanceStreak(
  prisma: PrismaClient,
  userId: string,
  gymId: string
): Promise<number> {
  try {
    // Get all attendance records for the user at this gym, ordered by date desc
    const attendanceRecords = await prisma.attendance.findMany({
      where: {
        userId,
        gymId,
      },
      select: {
        checkInAt: true,
      },
      orderBy: {
        checkInAt: 'desc',
      },
    });

    if (attendanceRecords.length === 0) {
      return 0;
    }

    // Get gym working hours to exclude closed days
    const gym = await prisma.gym.findUnique({
      where: { id: gymId },
      select: { workingHours: true },
    });

    // Convert attendance records to unique dates
    const attendanceDates = new Set<string>();
    attendanceRecords.forEach((record) => {
      const dateOnly = record.checkInAt.toISOString().split('T')[0];
      attendanceDates.add(dateOnly!);
    });

    // Calculate streak starting from today
    let streak = 0;
    const today = new Date();
    
    for (let i = 0; i < 365; i++) { // Check up to 365 days back
      const checkDate = new Date(today);
      checkDate.setDate(today.getDate() - i);
      const dateString = checkDate.toISOString().split('T')[0];
      
      // Check if gym is open on this day
      const dayOfWeek = checkDate.getDay(); // 0 = Sunday, 1 = Monday, etc.
      const isGymOpen = isGymOpenOnDay(gym?.workingHours, dayOfWeek);
      
      if (isGymOpen) {
        if (attendanceDates.has(dateString!)) {
          streak++;
        } else {
          // Streak is broken if gym was open but user didn't check in
          break;
        }
      }
      // If gym is closed, continue checking previous days without breaking streak
    }

    return streak;
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error calculating attendance streak:", error);
    return 0;
  }
}

/**
 * Check if gym is open on a specific day of the week
 */
function isGymOpenOnDay(workingHours: any, dayOfWeek: number): boolean {
  if (!workingHours || !Array.isArray(workingHours)) {
    return true; // Assume open if no working hours defined
  }

  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayName = dayNames[dayOfWeek];
  
  const daySchedule = workingHours.find((schedule: any) => 
    schedule.day?.toLowerCase() === dayName
  );
  
  return daySchedule?.isOpen !== false;
}
