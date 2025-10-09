import { ApiResponse } from "@/types/types";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, router } from "../../trpc";

/**
 * Input validation schemas
 */
const getMemberDashboardInput = z.object({
  gymId: z.string().min(1, "Gym ID is required"),
});

/**
 * Member dashboard related API endpoints
 */
export const memberDashboardRouter = router({
  /**
   * Get today's activities overview
   */
  getToday: protectedProcedure
    .input(getMemberDashboardInput)
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        // Mock data for now - replace with actual database queries
        const todayData = {
          attendance: {
            lastCheckIn: "09:30 AM",
            nextCheckOut: null,
            weekStreak: 5
          },
          classes: [
            {
              id: "1",
              title: "HIIT Training",
              instructor: "Sarah Johnson",
              time: "6:00 PM",
              status: "REGISTERED",
              capacity: { current: 12, max: 15 }
            },
            {
              id: "2",
              title: "Yoga Flow",
              instructor: "Mike Chen",
              time: "7:30 PM",
              status: "AVAILABLE",
              capacity: { current: 8, max: 12 }
            }
          ],
          notifications: [
            {
              id: "1",
              type: "CLASS_REMINDER",
              title: "HIIT Training starts in 2 hours",
              time: "1 hour ago",
              read: false
            },
            {
              id: "2",
              type: "PAYMENT_SUCCESS",
              title: "Monthly payment processed successfully",
              time: "2 hours ago",
              read: false
            }
          ]
        };

        return {
          success: true,
          data: todayData,
          message: "Today's data fetched successfully",
        } as ApiResponse<typeof todayData>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getToday:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch today's data",
        });
      }
    }),

  /**
   * Get member progress data
   */
  getProgress: protectedProcedure
    .input(getMemberDashboardInput)
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        // Mock data for now - replace with actual database queries
        const progressData = {
          measurements: [
            { date: 'Jan 1', weight: 75, bodyFat: 18 },
            { date: 'Jan 8', weight: 74.5, bodyFat: 17.5 },
            { date: 'Jan 15', weight: 74, bodyFat: 17.2 },
            { date: 'Jan 22', weight: 73.5, bodyFat: 16.8 },
            { date: 'Jan 29', weight: 73, bodyFat: 16.5 },
            { date: 'Feb 5', weight: 72.5, bodyFat: 16.2 }
          ],
          workouts: [
            {
              id: '1',
              name: 'Push Day',
              status: 'IN_PROGRESS',
              version: '2.1',
              items: 8,
              completedItems: 5,
              lastWorkout: '2 days ago',
              exercises: ['Bench Press', 'Shoulder Press', 'Tricep Dips', 'Push-ups']
            },
            {
              id: '2',
              name: 'Pull Day',
              status: 'COMPLETED',
              version: '1.5',
              items: 6,
              completedItems: 6,
              lastWorkout: '1 week ago',
              exercises: ['Pull-ups', 'Rows', 'Lat Pulldown', 'Bicep Curls']
            }
          ],
          dietPlans: [
            {
              id: '1',
              name: 'High Protein',
              category: 'MUSCLE_GAIN',
              targetCalories: 2500,
              consumedCalories: 1890,
              mealsToday: 3,
              totalMeals: 5,
              meals: [
                { name: 'Breakfast', completed: true, calories: 450 },
                { name: 'Mid-Morning', completed: true, calories: 200 },
                { name: 'Lunch', completed: true, calories: 650 },
                { name: 'Evening Snack', completed: false, calories: 300 },
                { name: 'Dinner', completed: false, calories: 750 }
              ]
            }
          ]
        };

        return {
          success: true,
          data: progressData,
          message: "Progress data fetched successfully",
        } as ApiResponse<typeof progressData>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getProgress:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch progress data",
        });
      }
    }),

  /**
   * Get member's classes and schedule
   */
  getClasses: protectedProcedure
    .input(getMemberDashboardInput)
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        // Mock data for now - replace with actual database queries
        const classesData = [
          {
            id: '1',
            title: 'HIIT Training',
            instructor: {
              name: 'Sarah Johnson',
              avatar: '/images/instructors/sarah.jpg'
            },
            time: '6:00 PM - 7:00 PM',
            date: 'Today',
            capacity: { current: 12, max: 15 },
            status: 'ACTIVE',
            registered: true,
            difficulty: 'High',
            category: 'Cardio'
          },
          {
            id: '2',
            title: 'Yoga Flow',
            instructor: {
              name: 'Mike Chen',
              avatar: '/images/instructors/mike.jpg'
            },
            time: '7:30 PM - 8:30 PM',
            date: 'Today',
            capacity: { current: 8, max: 12 },
            status: 'ACTIVE',
            registered: false,
            difficulty: 'Medium',
            category: 'Flexibility'
          }
        ];

        return {
          success: true,
          data: classesData,
          message: "Classes data fetched successfully",
        } as ApiResponse<typeof classesData>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getClasses:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch classes data",
        });
      }
    }),

  /**
   * Get member payments history
   */
  getPayments: protectedProcedure
    .input(getMemberDashboardInput)
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        // Mock data for now - replace with actual database queries
        const paymentsData = [
          {
            id: '1',
            amount: 99.99,
            currency: 'USD',
            status: 'CAPTURED',
            provider: 'Stripe',
            providerId: 'pi_1234567890',
            date: '2024-02-01',
            planName: 'Premium Monthly',
            receiptUrl: '#',
            description: 'Monthly subscription payment'
          },
          {
            id: '2',
            amount: 15.00,
            currency: 'USD',
            status: 'PENDING',
            provider: 'Stripe',
            providerId: 'pi_1357924680',
            date: '2024-02-05',
            planName: 'Day Pass',
            receiptUrl: '#',
            description: 'Single day access pass'
          }
        ];

        return {
          success: true,
          data: paymentsData,
          message: "Payments data fetched successfully",
        } as ApiResponse<typeof paymentsData>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getPayments:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch payments data",
        });
      }
    }),

  /**
   * Get member support tickets
   */
  getSupport: protectedProcedure
    .input(getMemberDashboardInput)
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        // Mock data for now - replace with actual database queries
        const supportData = [
          {
            id: '1',
            title: 'Equipment malfunction in weight room',
            status: 'OPEN',
            priority: 'HIGH',
            createdAt: '2024-02-05',
            lastMessage: 'We will send a technician today',
            messageCount: 3
          },
          {
            id: '2',
            title: 'Question about membership benefits',
            status: 'RESOLVED',
            priority: 'MEDIUM',
            createdAt: '2024-02-01',
            lastMessage: 'Glad we could help!',
            messageCount: 5
          }
        ];

        return {
          success: true,
          data: supportData,
          message: "Support data fetched successfully",
        } as ApiResponse<typeof supportData>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getSupport:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch support data",
        });
      }
    }),

  /**
   * Get member stats
   */
  getStats: protectedProcedure
    .input(getMemberDashboardInput)
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        // Mock data for now - replace with actual database queries
        const statsData = {
          memberSince: 'Jan 2024',
          totalWorkouts: 89,
          classesAttended: 34,
          currentStreak: 12,
          favoriteClass: 'HIIT Training'
        };

        return {
          success: true,
          data: statsData,
          message: "Stats fetched successfully",
        } as ApiResponse<typeof statsData>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getStats:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch stats",
        });
      }
    }),

  /**
   * Get member achievements
   */
  getAchievements: protectedProcedure
    .input(getMemberDashboardInput)
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        // Mock data for now - replace with actual database queries
        const achievementsData = [
          {
            id: '1',
            type: 'STREAK',
            title: '30-Day Streak',
            description: 'Completed last week',
            icon: 'trophy',
            color: 'yellow'
          },
          {
            id: '2',
            type: 'GOAL',
            title: 'Weight Goal',
            description: 'Target achieved',
            icon: 'medal',
            color: 'purple'
          },
          {
            id: '3',
            type: 'CLASS',
            title: 'First Class',
            description: 'Yoga Beginner',
            icon: 'star',
            color: 'green'
          }
        ];

        return {
          success: true,
          data: achievementsData,
          message: "Achievements fetched successfully",
        } as ApiResponse<typeof achievementsData>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getAchievements:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch achievements",
        });
      }
    }),

  /**
   * Get member attendance stats including check-in status and streak
   */
  getAttendanceStats: protectedProcedure
    .input(getMemberDashboardInput)
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        const { gymId } = input;
        const userId = ctx.user.id;

        // Get attendance stats using inline function (temporary fix for import issue)
        const attendanceStats = await getAttendanceStatsInline(ctx.prisma, userId, gymId);

        return {
          success: true,
          data: attendanceStats,
          message: "Attendance stats fetched successfully",
        } as ApiResponse<typeof attendanceStats>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getAttendanceStats:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch attendance stats",
        });
      }
    }),
});

/**
 * TEMPORARY INLINE FUNCTIONS
 * These functions are inlined here to fix an import issue with the attendanceService.
 * TODO: Fix the import issue and move these back to the service file.
 */
async function getAttendanceStatsInline(
  prisma: any,
  userId: string,
  gymId: string
) {
  try {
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
    checkedInDaysResult.forEach((record: any) => {
      const dateOnly = record.checkInAt.toISOString().split('T')[0];
      uniqueDays.add(dateOnly);
    });
    checkedInDays = uniqueDays.size;
  }

  // Calculate current streak (simplified version)
  const currentStreak = await calculateStreakInline(prisma, userId, gymId);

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
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getAttendanceStatsInline:", error);
    // Return default values on error
    return {
      todayCheckIn: null,
      currentStreak: 0,
      totalSubscriptionDays: 0,
      checkedInDays: 0,
      subscriptionProgress: 0,
    };
  }
}

async function calculateStreakInline(
  prisma: any,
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

    // Convert attendance records to unique dates
    const attendanceDates = new Set<string>();
    attendanceRecords.forEach((record: any) => {
      const dateOnly = record.checkInAt.toISOString().split('T')[0];
      attendanceDates.add(dateOnly!);
    });

    // Calculate streak starting from today (simplified - assume gym is always open)
    let streak = 0;
    const today = new Date();
    
    for (let i = 0; i < 30; i++) { // Check up to 30 days back
      const checkDate = new Date(today);
      checkDate.setDate(today.getDate() - i);
      const dateString = checkDate.toISOString().split('T')[0];
      
      if (attendanceDates.has(dateString!)) {
        streak++;
      } else {
        // Streak is broken
        break;
      }
    }

    return streak;
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error calculating attendance streak:", error);
    return 0;
  }
}
