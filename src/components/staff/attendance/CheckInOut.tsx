
'use client';

import { api } from '@/trpc';
import { useUser } from '@clerk/nextjs';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useStaffRealtimeAttendance } from '../../../hooks/useRealtimeAttendance';
import { attendanceNotifications } from '../../../lib/attendance-notifications';
import CheckInOutError from './CheckInOutError';
import CheckInOutSkeleton from './CheckInOutSkeleton';

export default function CheckInOut() {
  const params = useParams();
  const { user } = useUser();
  const gymId = params?.gymId as string;

  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState<Date | null>(null);
  const [breakTime, setBreakTime] = useState<Date | null>(null);
  const [isOnBreak, setIsOnBreak] = useState(false);
  const [todayHours, setTodayHours] = useState(0);
  const [currentBreakDuration, setCurrentBreakDuration] = useState(0);
  const [totalBreakTime, setTotalBreakTime] = useState(0);

  // Initialize real-time attendance updates (for future WebSocket integration)
  const realtimeState = useStaffRealtimeAttendance(gymId);

  // Get current attendance status
  const {
    data: attendanceStatus,
    refetch: refetchStatus,
    isLoading: isLoadingStatus,
    error: statusError
  } = api.gym.enhancedStaff.getCurrentAttendanceStatus.useQuery(
    { gymId },
    {
      enabled: !!gymId && !!user,
      retry: (failureCount, error) => {
        return failureCount < 2 && error.data?.code !== 'FORBIDDEN';
      },
      onError: (error) => {
        attendanceNotifications.dataLoadError('attendance status', error.message);
      }
    }
  );

  // Check-in mutation
  const checkInMutation = api.gym.enhancedStaff.checkIn.useMutation({
    onMutate: async () => {
      // Optimistic update
      setIsCheckedIn(true);
      setCheckInTime(new Date());
    },
    onSuccess: (data: any) => {
      attendanceNotifications.checkInSuccess(data.attendanceRecord?.checkInTime || new Date());
      refetchStatus();
    },
    onError: (error: any) => {
      // Revert optimistic update
      setIsCheckedIn(false);
      setCheckInTime(null);
      attendanceNotifications.checkInError(error.message);
    }
  });

  // Check-out mutation
  const checkOutMutation = api.gym.enhancedStaff.checkOut.useMutation({
    onMutate: async () => {
      // Store current state for potential rollback
      return {
        wasCheckedIn: isCheckedIn,
        previousCheckInTime: checkInTime,
        wasOnBreak: isOnBreak,
        previousBreakTime: breakTime,
      };
    },
    onSuccess: (data: any) => {
      setIsCheckedIn(false);
      setCheckInTime(null);
      setIsOnBreak(false);
      setBreakTime(null);
      setTodayHours(data.workingSummary?.totalHours || 0);
      attendanceNotifications.checkOutSuccess(data.workingSummary?.totalHours || 0);
      refetchStatus();
    },
    onError: (error: any, variables, context) => {
      // Revert optimistic update
      if (context) {
        setIsCheckedIn(context.wasCheckedIn);
        setCheckInTime(context.previousCheckInTime);
        setIsOnBreak(context.wasOnBreak);
        setBreakTime(context.previousBreakTime);
      }
      attendanceNotifications.checkOutError(error.message);
    }
  });

  // Start break mutation
  const startBreakMutation = api.gym.enhancedStaff.startBreak.useMutation({
    onMutate: async () => {
      // Optimistic update
      setIsOnBreak(true);
      setBreakTime(new Date());
    },
    onSuccess: (data: any) => {
      attendanceNotifications.breakStartSuccess();
      refetchStatus();
    },
    onError: (error: any) => {
      // Revert optimistic update
      setIsOnBreak(false);
      setBreakTime(null);
      attendanceNotifications.breakStartError(error.message);
    }
  });

  // End break mutation
  const endBreakMutation = api.gym.enhancedStaff.endBreak.useMutation({
    onMutate: async () => {
      // Optimistic update - calculate duration before clearing
      const duration = breakTime ? Math.floor((new Date().getTime() - breakTime.getTime()) / (1000 * 60)) : 0;
      setTotalBreakTime(prev => prev + duration);
      setIsOnBreak(false);
      setBreakTime(null);
      return { duration };
    },
    onSuccess: (data: any, variables, context) => {
      const duration = data.data?.duration || context?.duration || 0;
      attendanceNotifications.breakEndSuccess(duration);
      refetchStatus();
    },
    onError: (error: any, variables, context) => {
      // Revert optimistic update
      if (context?.duration) {
        setTotalBreakTime(prev => prev - context.duration);
      }
      setIsOnBreak(true);
      setBreakTime(new Date());
      attendanceNotifications.breakEndError(error.message);
    }
  });

  // Update state when attendance status is loaded
  useEffect(() => {
    if (attendanceStatus?.data) {
      setIsCheckedIn(attendanceStatus.data.isCheckedIn);
      setCheckInTime(attendanceStatus.data.checkInTime || null);
      setTodayHours(attendanceStatus.data.todayHours);
      setIsOnBreak(attendanceStatus.data.isOnBreak || false);
      setBreakTime(attendanceStatus.data.currentBreakStartTime || null);
      setTotalBreakTime(attendanceStatus.data.totalBreakTime || 0);
    }
  }, [attendanceStatus]);

  // Real-time break duration update
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isOnBreak && breakTime) {
      interval = setInterval(() => {
        const now = new Date();
        const duration = Math.floor((now.getTime() - breakTime.getTime()) / (1000 * 60));
        setCurrentBreakDuration(duration);
      }, 1000);
    } else {
      setCurrentBreakDuration(0);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isOnBreak, breakTime]);

  const handleCheckIn = () => {
    if (!gymId) {
      toast.error('Gym ID not found');
      return;
    }
    checkInMutation.mutate({ gymId });
  };

  const handleCheckOut = () => {
    if (!gymId) {
      toast.error('Gym ID not found');
      return;
    }
    checkOutMutation.mutate({ gymId });
  };

  const handleBreak = () => {
    if (!gymId) {
      toast.error('Gym ID not found');
      return;
    }

    if (isOnBreak) {
      endBreakMutation.mutate({ gymId });
    } else {
      startBreakMutation.mutate({ gymId });
    }
  };

  // Handle loading state
  if (isLoadingStatus) {
    return <CheckInOutSkeleton />;
  }

  // Handle error state
  if (statusError) {
    return <CheckInOutError error={statusError} onRetry={() => refetchStatus()} />;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      {/* Check In/Out Card */}
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center">
            <i className="ri-time-line text-xl text-blue-400"></i>
          </div>
          <h3 className="text-lg font-semibold text-white">Time Tracking</h3>
        </div>

        <div className="space-y-4">
          {/* Current Status */}
          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
            <div>
              <p className="text-sm text-gray-400">Current Status</p>
              <p className="text-lg font-semibold text-white">
                {isOnBreak ? 'On Break' : isCheckedIn ? 'Checked In' : 'Checked Out'}
              </p>
            </div>
            <div className={`w-3 h-3 rounded-full ${isOnBreak ? 'bg-yellow-400' : isCheckedIn ? 'bg-green-400' : 'bg-red-400'
              }`}></div>
          </div>

          {/* Check In Time */}
          {checkInTime && (
            <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
              <div>
                <p className="text-sm text-gray-400">Check In Time</p>
                <p className="text-lg font-semibold text-white">
                  {checkInTime.toLocaleTimeString('en-US', {
                    hour12: false,
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
              <i className="ri-login-circle-line text-xl text-green-400"></i>
            </div>
          )}

          {/* Break Time */}
          {breakTime && (
            <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
              <div>
                <p className="text-sm text-gray-400">
                  {isOnBreak ? 'Break Started' : 'Last Break'}
                </p>
                <p className="text-lg font-semibold text-white">
                  {breakTime.toLocaleTimeString('en-US', {
                    hour12: false,
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
                {isOnBreak && (
                  <p className="text-sm text-yellow-400">
                    Duration: {currentBreakDuration} min
                  </p>
                )}
              </div>
              <i className="ri-pause-circle-line text-xl text-yellow-400"></i>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-3 pt-4">
            {!isCheckedIn ? (
              <button
                onClick={handleCheckIn}
                disabled={checkInMutation.isPending}
                className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {checkInMutation.isPending ? (
                  <>
                    <i className="ri-loader-4-line mr-2 animate-spin"></i>
                    Checking In...
                  </>
                ) : (
                  <>
                    <i className="ri-login-circle-line mr-2"></i>
                    Check In
                  </>
                )}
              </button>
            ) : (
              <div className="space-y-3">
                <button
                  onClick={handleBreak}
                  disabled={startBreakMutation.isPending || endBreakMutation.isPending}
                  className={`w-full px-4 py-3 rounded-lg transition-colors font-medium whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${isOnBreak
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : 'bg-yellow-600 text-white hover:bg-yellow-700'
                    }`}
                >
                  {(startBreakMutation.isPending || endBreakMutation.isPending) ? (
                    <>
                      <i className="ri-loader-4-line mr-2 animate-spin"></i>
                      {isOnBreak ? 'Ending...' : 'Starting...'}
                    </>
                  ) : (
                    <>
                      <i className={`${isOnBreak ? 'ri-play-circle-line' : 'ri-pause-circle-line'} mr-2`}></i>
                      {isOnBreak ? 'End Break' : 'Start Break'}
                    </>
                  )}
                </button>
                <button
                  onClick={handleCheckOut}
                  disabled={checkOutMutation.isPending}
                  className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {checkOutMutation.isPending ? (
                    <>
                      <i className="ri-loader-4-line mr-2 animate-spin"></i>
                      Checking Out...
                    </>
                  ) : (
                    <>
                      <i className="ri-logout-circle-line mr-2"></i>
                      Check Out
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-purple-500/10 rounded-lg flex items-center justify-center">
            <i className="ri-bar-chart-box-line text-xl text-purple-400"></i>
          </div>
          <h3 className="text-lg font-semibold text-white">Today's Summary</h3>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
            <div>
              <p className="text-sm text-gray-400">Work Hours</p>
              <p className="text-lg font-semibold text-white">
                {todayHours > 0 ? `${todayHours.toFixed(1)} hrs` : '0 hrs'}
              </p>
            </div>
            <i className="ri-time-line text-xl text-blue-400"></i>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
            <div>
              <p className="text-sm text-gray-400">Break Time</p>
              <p className="text-lg font-semibold text-white">
                {isOnBreak
                  ? `${currentBreakDuration} min (active)`
                  : `${totalBreakTime} min (total)`
                }
              </p>
            </div>
            <i className="ri-pause-circle-line text-xl text-yellow-400"></i>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
            <div>
              <p className="text-sm text-gray-400">Classes Handled</p>
              <p className="text-lg font-semibold text-white">4</p>
            </div>
            <i className="ri-group-line text-xl text-green-400"></i>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
            <div>
              <p className="text-sm text-gray-400">Members Assisted</p>
              <p className="text-lg font-semibold text-white">12</p>
            </div>
            <i className="ri-user-heart-line text-xl text-pink-400"></i>
          </div>
        </div>
      </div>
    </div>
  );
}
