
'use client';

import { api } from '@/lib/api';
import { useParams } from "next/navigation";
import { useMemo } from 'react';

// TODO: Import existing hooks from your system
// import { useMeasurements, useBodyStats } from '@/hooks/useMeasurements';
// import { MEASUREMENT_TYPE_CODES } from '@/types/member/measurements';
// import { differenceInDays, format, isToday } from 'date-fns';

/* 
 * TODO: DATA SOURCES FROM EXISTING SYSTEM
 * 
 * 1. CHECK-IN STREAK:
 *    - Source: Calculate from Attendance model (checkInAt dates)
 *    - Logic: Count consecutive days with check-ins, excluding gym closed days
 *    - Break streak: When user doesn't check-in on gym open days
 *    - Hook: Create useAttendanceData hook to fetch attendance records
 *    - API: Add memberProfile.getAttendanceStats endpoint
 * 
 * 2. CHECK-IN STATUS:
 *    - Source: Attendance model for today's check-in record
 *    - Logic: Check if user has checkInAt record for today
 *    - Display: "CHECKED IN" vs "NOT CHECKED" status
 *    - Hook: Use existing attendance data or create useCheckInStatus
 * 
 * 3. SUBSCRIPTION DAYS:
 *    - Source: GymSubscription model (startDate, currentPeriodEnd)
 *    - Logic: Count total days in subscription period
 *    - Count checked-in days from Attendance records within subscription period
 *    - Hook: Extend existing subscription data or create useSubscriptionStats
 * 
 * 4. WORKOUT TIME:
 *    - Source: Aggregate from WorkoutProgress.tsx workoutData (lines 8-16)
 *    - Current data: workoutData.duration for today vs yesterday
 *    - Hook: Use existing workout progress data and filter by date
 *    - Calculation: Sum duration from today's completed exercises
 * 
 * 3. CALORIES BURNED:
 *    - Source: From WorkoutProgress.tsx workoutData.calories (lines 8-16)
 *    - Current data: workoutData.calories for today
 *    - Target: Add user daily calorie goal to profile/measurements
 *    - Hook: Extend useMeasurements or create useWorkoutCalories
 * 
 * 4. SETS COMPLETED:
 *    - Source: From ProgressSection workoutRoutines.completedItems (lines 59-85)
 *    - Logic: Sum all completedItems across active routines for today
 *    - Exercise count: Count unique exercises from routine.exercises arrays
 *    - Hook: Use existing routine data and filter by completion date
 * 
 * 5. PERSONAL RECORDS:
 *    - Source: From StrengthProgress.tsx exercise data (lines 98-120)
 *    - Current data: currentExercise.current vs currentExercise.previous
 *    - Logic: Check if any exercise hit new PR today (improvement > 0)
 *    - Hook: Extend existing strength progress to track daily achievements
 * 
 * 6. HEART RATE:
 *    - Source: Extend existing useMeasurements hook
 *    - Add HEART_RATE to MEASUREMENT_TYPE_CODES
 *    - Integration: Use existing measurement system for manual/device input
 *    - Hook: useBodyStats or useMeasurements with heart rate type
 * 
 * 7. WATER INTAKE:
 *    - Source: Extend existing measurement/tracking system
 *    - Add to member daily goals (similar to diet tracking)
 *    - Current: Use dietPlans structure from ProgressSection (lines 86-102)
 *    - Hook: Create useHydrationGoals similar to existing diet tracking
 * 
 * 8. MOTIVATION QUOTES:
 *    - Source: Create simple array or add to existing content system
 *    - Rotation: Daily based on date or user progress milestones
 *    - Hook: Simple static data or extend existing profile data
 * 
 * IMPLEMENTATION STRATEGY:
 * 
 * 1. EXTEND EXISTING HOOKS:
 *    - useMeasurements: Add heart rate, water intake tracking
 *    - api.memberProfile: Add workout session data, daily goals
 *    - useBodyStats: Include new metrics for dashboard display
 * 
 * 2. REUSE EXISTING DATA STRUCTURES:
 *    - WorkoutRoutine from ProgressSection for workout metrics
 *    - MeasurementData from measurements for body stats
 *    - DietPlan structure for hydration tracking
 * 
 * 3. CALCULATE FROM EXISTING SOURCES:
 *    - Workout time: Sum from WorkoutProgress workoutData
 *    - Sets completed: Count from ProgressSection routines
 *    - Calories: Use existing workout calorie calculations
 *    - Streak: Calculate from workout completion history
 * 
 * 4. ADD MINIMAL NEW FIELDS:
 *    - Add 'completedDate' to workout routines
 *    - Add daily goals to member profile
 *    - Add heart rate to measurement types
 *    - Add hydration tracking to daily goals
 */


export default function TodaysActivity() {
  const params = useParams();
  const gymId = params?.gymId as string;

  // Fetch real-time attendance data
  const { data: attendanceData, isLoading: attendanceLoading, error: attendanceError } = api.memberProfile.dashboard.getAttendanceStats.useQuery(
    { gymId },
    { enabled: !!gymId }
  );

  // TODO: Fetch other data from existing hooks
  // const { data: profileData } = api.memberProfile.getProfile.useQuery();
  // const memberProfileId = profileData?.data?.id;
  // const { measurements, latest } = useBodyStats(memberProfileId || '');
  // const { data: workoutData } = api.memberProfile.getWorkoutProgress.useQuery();
  // const { data: routineData } = api.memberProfile.getWorkoutRoutines.useQuery();

  // Extract real-time data from API response with fallbacks
  const { todayCheckedIn, checkedInDays, totalSubscriptionDays, currentStreak } = useMemo(() => ({
    todayCheckedIn: attendanceData?.success && attendanceData?.data?.todayCheckIn !== null,
    checkedInDays: attendanceData?.data?.checkedInDays || 0,
    totalSubscriptionDays: attendanceData?.data?.totalSubscriptionDays || 0,
    currentStreak: attendanceData?.data?.currentStreak || 0,
  }), [attendanceData]);

  // Show loading state while fetching data
  if (attendanceLoading) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Today's Activity</h2>
          <i className="ri-flashlight-line text-red-400 text-xl"></i>
        </div>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          <span className="ml-3 text-white">Loading activity data...</span>
        </div>
      </div>
    );
  }

  // Show error state if API call fails
  if (attendanceError) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Today's Activity</h2>
          <i className="ri-flashlight-line text-red-400 text-xl"></i>
        </div>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <i className="ri-error-warning-line text-red-400 text-4xl mb-3"></i>
            <p className="text-white mb-2">Failed to load activity data</p>
            <p className="text-gray-400 text-sm">Please try refreshing the page</p>
          </div>
        </div>
      </div>
    );
  }

  // TODO: Calculate today's metrics
  // const todayWorkoutTime = workoutData?.find(d => isToday(d.date))?.duration || 0;
  // const yesterdayWorkoutTime = workoutData?.find(d => isYesterday(d.date))?.duration || 0;
  // const todayCalories = workoutData?.find(d => isToday(d.date))?.calories || 0;
  // const todaySets = routineData?.reduce((sum, routine) => sum + routine.completedItems, 0) || 0;


  return (
    <>
      <div className="group relative bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6 hover:border-red-500/30 transition-all duration-300">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Today's Activity</h2>
          <i className="ri-flashlight-line text-red-400 text-xl"></i>
        </div>

        {/* Today's Stats */}
        <div className="mt-6 pt-6 border-t border-gray-800">
          {/* Streak and Check-in Section */}
          <div className="mb-6 flex items-stretch justify-center gap-4">
            {/* Streak Card */}
            <div className="relative flex-1 max-w-[200px] min-h-[180px]">
              {/* Glow effect */}
              <div className="absolute inset-0 bg-gradient-to-br from-orange-400 via-red-500 to-yellow-500 rounded-2xl blur-lg opacity-60 animate-pulse"></div>

              {/* Main streak card */}
              <div className="relative bg-gradient-to-br from-orange-500 via-red-500 to-red-600 p-6 rounded-2xl shadow-2xl border border-orange-400/30 h-full flex items-center justify-center">
                <div className="text-center">
                  {/* Fire icon with glow */}
                  <div className="relative mb-3">
                    <i className="ri-fire-fill text-4xl text-white drop-shadow-lg filter"></i>
                    <div className="absolute inset-0 text-4xl">
                      <i className="ri-fire-fill text-yellow-300 opacity-50"></i>
                    </div>
                  </div>

                  {/* Streak number */}
                  <div className="text-4xl font-black text-white mb-1 drop-shadow-lg">{currentStreak}</div>

                  {/* Days label */}
                  <div className="text-base font-bold text-orange-100 tracking-widest">DAYS STREAK</div>

                  {/* Sparkle effects */}
                  <div className="absolute top-2 right-2 text-yellow-300 opacity-70">
                    <i className="ri-sparkling-2-fill text-lg animate-pulse"></i>
                  </div>
                  <div className="absolute bottom-2 left-2 text-yellow-300 opacity-70">
                    <i className="ri-sparkling-2-fill text-sm animate-pulse" style={{ animationDelay: '0.5s' }}></i>
                  </div>
                </div>
              </div>
            </div>

            {/* Check-in Ticket Card */}
            <div className="relative flex-1 max-w-[200px]">
              {/* Glow effect */}
              <div className={`absolute inset-0 rounded-2xl blur-lg opacity-60 animate-pulse ${todayCheckedIn
                ? 'bg-gradient-to-br from-blue-400 via-cyan-500 to-teal-500'
                : 'bg-gradient-to-br from-gray-400 via-gray-500 to-gray-600'
                }`}></div>

              {/* Main check-in card */}
              <div className={`relative p-6 rounded-2xl shadow-2xl h-full flex items-center justify-center ${todayCheckedIn
                ? 'bg-gradient-to-br from-blue-500 via-cyan-500 to-cyan-600 border border-blue-400/30'
                : 'bg-gradient-to-br from-gray-500 via-gray-600 to-gray-700 border border-gray-400/30'
                }`}>
                <div className="text-center">
                  {/* Check-in icon with glow */}
                  <div className="relative mb-3">
                    <i className={`text-4xl text-white drop-shadow-lg filter ${todayCheckedIn ? 'ri-calendar-check-fill' : 'ri-calendar-line'
                      }`}></i>
                    <div className="absolute inset-0 text-4xl">
                      <i className={`opacity-50 ${todayCheckedIn
                        ? 'ri-calendar-check-fill text-cyan-200'
                        : 'ri-calendar-line text-gray-300'
                        }`}></i>
                    </div>
                  </div>

                  {/* Check-in status */}
                  <div className="text-lg font-black text-white mb-1 drop-shadow-lg">
                    {todayCheckedIn ? 'CHECKED IN' : 'NOT CHECKED'}
                  </div>

                  {/* Days count */}
                  <div className={`text-sm font-bold tracking-wide ${todayCheckedIn ? 'text-cyan-100' : 'text-gray-300'
                    }`}>
                    {totalSubscriptionDays > 0
                      ? `${checkedInDays} / ${totalSubscriptionDays} DAYS`
                      : 'NO ACTIVE PLAN'
                    }
                  </div>

                  {/* Sparkle effects */}
                  <div className={`absolute top-2 right-2 opacity-70 ${todayCheckedIn ? 'text-cyan-200' : 'text-gray-300'
                    }`}>
                    <i className="ri-sparkling-2-fill text-lg animate-pulse"></i>
                  </div>
                  <div className={`absolute bottom-2 left-2 opacity-70 ${todayCheckedIn ? 'text-cyan-200' : 'text-gray-300'
                    }`}>
                    <i className="ri-sparkling-2-fill text-sm animate-pulse" style={{ animationDelay: '0.5s' }}></i>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Activity Cards - Vertical Layout */}
          <div className="space-y-4">
            {/* Workout Time Card */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center border border-blue-500/20">
                    <i className="ri-time-line text-blue-400 text-lg"></i>
                  </div>
                  <div>
                    {/* TODO: Replace with today's workout time: {formatDuration(todayWorkoutTime)} */}
                    <div className="text-xl font-bold text-white">2h 15m</div>
                    <div className="text-sm text-gray-400">Workout Time</div>
                  </div>
                </div>
                {/* TODO: Compare with yesterday: {getTimeDifference(todayWorkoutTime, yesterdayWorkoutTime)} */}
                <div className="text-blue-400 text-sm">+15min from yesterday</div>
              </div>
            </div>

            {/* Calories Burned Card */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-green-500/10 rounded-lg flex items-center justify-center border border-green-500/20">
                    <i className="ri-fire-line text-green-400 text-lg"></i>
                  </div>
                  <div>
                    {/* TODO: Replace with today's calories: {todayCalories} */}
                    <div className="text-xl font-bold text-white">420</div>
                    <div className="text-sm text-gray-400">Calories Burned</div>
                  </div>
                </div>
                {/* TODO: Add daily calorie goal to profile: Target: {profile.dailyCalorieGoal} */}
                <div className="text-green-400 text-sm">Target: 500</div>
              </div>
            </div>

            {/* Sets Completed Card */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-purple-500/10 rounded-lg flex items-center justify-center border border-purple-500/20">
                    <i className="ri-checkbox-multiple-line text-purple-400 text-lg"></i>
                  </div>
                  <div>
                    {/* TODO: Sum sets from all today's completed routines: {todaySets} */}
                    <div className="text-xl font-bold text-white">24</div>
                    <div className="text-sm text-gray-400">Sets Completed</div>
                  </div>
                </div>
                {/* TODO: Count unique exercises from routine.exercises: {countUniqueExercises(routineData)} */}
                <div className="text-purple-400 text-sm">6 exercises</div>
              </div>
            </div>

            {/* Personal Record Card */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-yellow-500/10 rounded-lg flex items-center justify-center border border-yellow-500/20">
                    <i className="ri-trophy-line text-yellow-400 text-lg"></i>
                  </div>
                  <div>
                    {/* TODO: Check for new PRs from StrengthProgress data: {latestPR ? 'NEW PR!' : 'No PR Today'} */}
                    <div className="text-xl font-bold text-white">NEW PR!</div>
                    {/* TODO: Show exercise and weight from strengthProgress: {latestPR.exerciseName}: {latestPR.newValue} */}
                    <div className="text-sm text-gray-400">Bench Press: 185lbs</div>
                  </div>
                </div>
                {/* TODO: Show improvement amount: +{latestPR.improvement} */}
                <div className="text-yellow-400 text-sm">+10lbs</div>
              </div>
            </div>

            {/* Heart Rate Zone Card */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-red-500/10 rounded-lg flex items-center justify-center border border-red-500/20">
                    <i className="ri-heart-pulse-line text-red-400 text-lg"></i>
                  </div>
                  <div>
                    {/* TODO: Add heart rate to useMeasurements: {latest[MEASUREMENT_TYPE_CODES.HEART_RATE]?.value || 0} BPM */}
                    <div className="text-xl font-bold text-white">156 BPM</div>
                    <div className="text-sm text-gray-400">Avg Heart Rate</div>
                  </div>
                </div>
                {/* TODO: Calculate heart rate zone from BPM: {calculateHeartRateZone(heartRate, age)} */}
                <div className="text-red-400 text-sm">Fat Burn Zone</div>
              </div>
            </div>

            {/* Water Intake Card */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-cyan-500/10 rounded-lg flex items-center justify-center border border-cyan-500/20">
                    <i className="ri-drop-line text-cyan-400 text-lg"></i>
                  </div>
                  <div>
                    {/* TODO: Add hydration tracking similar to dietPlans: {hydrationData.current} / {hydrationData.target} */}
                    <div className="text-xl font-bold text-white">6 / 8</div>
                    <div className="text-sm text-gray-400">Glasses of Water</div>
                  </div>
                </div>
                {/* TODO: Calculate remaining glasses: {hydrationData.target - hydrationData.current} more to go! */}
                <div className="text-cyan-400 text-sm">2 more to go!</div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </>
  );
}
