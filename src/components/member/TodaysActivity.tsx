
'use client';

// TODO: Import existing hooks from your system
// import { useMeasurements, useBodyStats } from '@/hooks/useMeasurements';
// import { api } from '@/lib/api';
// import { MEASUREMENT_TYPE_CODES } from '@/types/member/measurements';
// import { differenceInDays, format, isToday } from 'date-fns';

/* 
 * TODO: DATA SOURCES FROM EXISTING SYSTEM
 * 
 * 1. WORKOUT STREAK:
 *    - Source: Calculate from existing ProgressSection workout data
 *    - Use: workoutRoutines array from ProgressSection.tsx (lines 59-85)
 *    - Logic: Count consecutive days with completed workouts from routine.lastWorkout
 *    - Hook: Extend existing api.memberProfile queries to include workout sessions
 * 
 * 2. WORKOUT TIME:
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
  // TODO: Fetch data from existing hooks
  // const { data: profileData } = api.memberProfile.getProfile.useQuery();
  // const memberProfileId = profileData?.data?.id;
  // const { measurements, latest } = useBodyStats(memberProfileId || '');
  // const { data: workoutData } = api.memberProfile.getWorkoutProgress.useQuery();
  // const { data: routineData } = api.memberProfile.getWorkoutRoutines.useQuery();

  // TODO: Calculate streak from existing workout data
  // const calculateStreak = (workoutSessions: WorkoutSession[]) => {
  //   // Logic to count consecutive days with workouts
  //   // Use routine.lastWorkout dates to determine streak
  // };

  // TODO: Calculate today's metrics
  // const todayWorkoutTime = workoutData?.find(d => isToday(d.date))?.duration || 0;
  // const yesterdayWorkoutTime = workoutData?.find(d => isYesterday(d.date))?.duration || 0;
  // const todayCalories = workoutData?.find(d => isToday(d.date))?.calories || 0;
  // const todaySets = routineData?.reduce((sum, routine) => sum + routine.completedItems, 0) || 0;


  return (
    <>
      <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Today's Activity</h2>
          <i className="ri-flashlight-line text-red-400 text-lg"></i>
        </div>

        {/* Today's Stats */}
        <div className="mt-6 pt-6 border-t border-gray-800">
          {/* Streak Section */}
          <div className="mb-6 flex items-center justify-center">
            <div className="relative">
              {/* Glow effect */}
              <div className="absolute inset-0 bg-gradient-to-br from-orange-400 via-red-500 to-yellow-500 rounded-2xl blur-lg opacity-60 animate-pulse"></div>

              {/* Main streak card */}
              <div className="relative bg-gradient-to-br from-orange-500 via-red-500 to-red-600 p-6 rounded-2xl shadow-2xl border border-orange-400/30">
                <div className="text-center">
                  {/* Fire icon with glow */}
                  <div className="relative mb-3">
                    <i className="ri-fire-fill text-4xl text-white drop-shadow-lg filter"></i>
                    <div className="absolute inset-0 text-4xl">
                      <i className="ri-fire-fill text-yellow-300 opacity-50"></i>
                    </div>
                  </div>

                  {/* Streak number */}
                  {/* TODO: Replace with calculated streak: {calculateStreak(workoutSessions)} */}
                  <div className="text-3xl font-black text-white mb-1 drop-shadow-lg">5</div>

                  {/* Days label */}
                  <div className="text-sm font-bold text-orange-100 tracking-widest">DAYS STREAK</div>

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
                    <div className="text-lg font-bold text-white">2h 15m</div>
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
                    <div className="text-lg font-bold text-white">420</div>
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
                    <div className="text-lg font-bold text-white">24</div>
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
                    <div className="text-lg font-bold text-white">NEW PR!</div>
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
                    <div className="text-lg font-bold text-white">156 BPM</div>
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
                    <div className="text-lg font-bold text-white">6 / 8</div>
                    <div className="text-sm text-gray-400">Glasses of Water</div>
                  </div>
                </div>
                {/* TODO: Calculate remaining glasses: {hydrationData.target - hydrationData.current} more to go! */}
                <div className="text-cyan-400 text-sm">2 more to go!</div>
              </div>
            </div>
          </div>
        </div>

        {/* Motivation Quote */}
        <div className="mt-6 p-4 bg-gradient-to-r from-red-600/10 to-red-800/10 border border-red-600/20 rounded-lg">
          <div className="flex items-start space-x-3">
            <i className="ri-heart-pulse-line text-red-400 text-lg mt-1"></i>
            <div>
              {/* TODO: Add motivational quotes array or fetch from profile: {dailyQuote.text} */}
              <div className="text-sm text-white font-medium mb-1">
                "Success is what comes after you stop making excuses."
              </div>
              {/* TODO: Rotate categories or personalize: {dailyQuote.category} */}
              <div className="text-xs text-gray-400">Daily Motivation</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
