/**
 * Gym working hours component
 * Create weekly schedule display with real-time status updates
 * Add break time management and current status indicators
 * Implement schedule editing with conflict detection
 */

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { calculateSectionCompletion } from '@/lib/gym-completion-utils';
import { cardVariants } from '@/lib/motion-config';
import { api } from '@/trpc';
import { WorkingHour, WorkingHourInput } from '@/types/types';
import { motion } from 'framer-motion';
import {
  CheckCircle,
  Clock,
  Edit3,
  Save,
  X,
  XCircle
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import SectionCompletionIndicator from './SectionCompletionIndicator';

interface GymWorkingHoursProps {
  gymId: string;
  expanded?: boolean;
  showCompletionIndicator?: boolean;
}

interface WorkingHoursState {
  [key: string]: {
    isOpen: boolean;
    openTime: string;
    closeTime: string;
  };
}

const DAYS = [
  { key: 'Monday', label: 'Monday', short: 'Mon' },
  { key: 'Tuesday', label: 'Tuesday', short: 'Tue' },
  { key: 'Wednesday', label: 'Wednesday', short: 'Wed' },
  { key: 'Thursday', label: 'Thursday', short: 'Thu' },
  { key: 'Friday', label: 'Friday', short: 'Fri' },
  { key: 'Saturday', label: 'Saturday', short: 'Sat' },
  { key: 'Sunday', label: 'Sunday', short: 'Sun' }
];

const GymWorkingHours: React.FC<GymWorkingHoursProps> = ({ gymId, expanded = false, showCompletionIndicator = false }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [workingHours, setWorkingHours] = useState<WorkingHoursState>({});
  const [currentTime, setCurrentTime] = useState(new Date());

  // Fetch gym data
  const { data: gymResponse, isLoading, refetch } = api.gym.byId.getGymById.useQuery(
    { id: gymId },
    { enabled: !!gymId }
  );

  const gym = gymResponse?.data;

  // Calculate completion status for this section
  const completionData = gym ? calculateSectionCompletion(gym, 'Working Hours') : null;

  // Update gym mutation
  const updateGymMutation = api.gym.update.updateGym.useMutation({
    onSuccess: () => {
      toast.success('Working hours updated successfully');
      setIsEditing(false);
      refetch();
    },
    onError: (error) => {
      toast.error('Failed to update working hours: ' + error.message);
    },
  });

  // Update current time every minute
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  // Initialize working hours when gym data loads
  useEffect(() => {
    if (gym?.workingHours) {
      const hours: WorkingHoursState = {};

      if (typeof gym.workingHours === 'string') {
        try {
          const parsed = JSON.parse(gym.workingHours) as WorkingHour[];
          parsed.forEach((hour: WorkingHour) => {
            hours[hour.day] = {
              isOpen: hour.isOpen,
              openTime: hour.openTime,
              closeTime: hour.closeTime,
            };
          });
        } catch (error) {
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to parse working hours:', error);
        }
      } else if (Array.isArray(gym.workingHours)) {
        gym.workingHours.forEach((hour: WorkingHour) => {
          hours[hour.day] = {
            isOpen: hour.isOpen,
            openTime: hour.openTime,
            closeTime: hour.closeTime,
          };
        });
      }

      // Fill in missing days with default closed state
      DAYS.forEach((day) => {
        if (!hours[day.key]) {
          hours[day.key] = {
            isOpen: false,
            openTime: '09:00',
            closeTime: '17:00',
          };
        }
      });

      setWorkingHours(hours);
    }
  }, [gym]);

  const getCurrentDayStatus = () => {
    const today = DAYS[currentTime.getDay() === 0 ? 6 : currentTime.getDay() - 1]; // Adjust for Sunday = 0
    const todayHours = today?.key ? workingHours[today.key] : null;

    if (!todayHours?.isOpen) {
      return { status: 'closed', message: 'Closed today' };
    }

    const currentTimeStr = currentTime.toTimeString().slice(0, 5);
    const openTime = todayHours.openTime;
    const closeTime = todayHours.closeTime;

    if (currentTimeStr < openTime) {
      return {
        status: 'closed',
        message: `Opens at ${formatTime(openTime)}`
      };
    } else if (currentTimeStr > closeTime) {
      return {
        status: 'closed',
        message: `Closed at ${formatTime(closeTime)}`
      };
    } else {
      return {
        status: 'open',
        message: `Open until ${formatTime(closeTime)}`
      };
    }
  };

  const formatTime = (time: string) => {
    if (!time) return '';
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours || "0");
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const updateDay = (day: string, field: string, value: any) => {
    setWorkingHours(prev => ({
      ...prev,
      [day]: {
        isOpen: prev[day]?.isOpen ?? false,
        openTime: prev[day]?.openTime ?? "09:00",
        closeTime: prev[day]?.closeTime ?? "17:00",
        ...prev[day],
        [field]: value
      }
    }));
  };

  const handleSave = async () => {
    try {
      const workingHoursArray: WorkingHourInput[] = DAYS.map(day => ({
        day: day.key,
        open: workingHours[day.key]?.openTime || '09:00',
        close: workingHours[day.key]?.closeTime || '17:00',
        isOpen: workingHours[day.key]?.isOpen || false,
      }));

      await updateGymMutation.mutateAsync({
        id: gymId,
        workingHours: workingHoursArray,
      });
    } catch (error) {
      // Error handled in mutation
    }
  };

  const handleCancel = () => {
    // Reset to original data
    if (gym?.workingHours) {
      const hours: WorkingHoursState = {};

      if (typeof gym.workingHours === 'string') {
        try {
          const parsed = JSON.parse(gym.workingHours) as WorkingHour[];
          parsed.forEach((hour: WorkingHour) => {
            hours[hour.day] = {
              isOpen: hour.isOpen,
              openTime: hour.openTime,
              closeTime: hour.closeTime,
            };
          });
        } catch (error) {
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to parse working hours:', error);
        }
      } else if (Array.isArray(gym.workingHours)) {
        gym.workingHours.forEach((hour: WorkingHour) => {
          hours[hour.day] = {
            isOpen: hour.isOpen,
            openTime: hour.openTime,
            closeTime: hour.closeTime,
          };
        });
      }

      setWorkingHours(hours);
    }
    setIsEditing(false);
  };

  const getWeeklyStats = () => {
    const openDays = DAYS.filter(day => workingHours[day.key]?.isOpen).length;
    const totalHours = DAYS.reduce((total, day) => {
      const dayHours = workingHours[day.key];
      if (dayHours?.isOpen) {
        const open = new Date(`2000-01-01T${dayHours.openTime}:00`);
        const close = new Date(`2000-01-01T${dayHours.closeTime}:00`);
        const hours = (close.getTime() - open.getTime()) / (1000 * 60 * 60);
        return total + hours;
      }
      return total;
    }, 0);

    return { openDays, totalHours };
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent className="space-y-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-32" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  if (!gym) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <p className="text-muted-foreground">Gym not found</p>
        </CardContent>
      </Card>
    );
  }

  const currentStatus = getCurrentDayStatus();
  const weeklyStats = getWeeklyStats();

  return (
    <motion.div
      variants={cardVariants}
      initial="initial"
      animate="animate"
    >
      <Card>
        <CardHeader className="p-0">
          <div className="flex justify-between">
            <div className="flex flex-col items-center gap-3">
              <div className="flex w-full space-x-2 items-center">
                <Clock className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">Working Hours</CardTitle>
              </div>
              <div>
                <div className="flex items-center gap-2 mt-1">
                  {currentStatus.status === 'open' ? (
                    <Badge variant="default" className="bg-green-500/10 text-green-600 border-green-200">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Open Now
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="bg-red-500/10 text-red-600 border-red-200">
                      <XCircle className="h-3 w-3 mr-1" />
                      Closed
                    </Badge>
                  )}
                  <span className="text-xs text-muted-foreground">{currentStatus.message}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {showCompletionIndicator && completionData && (
                <SectionCompletionIndicator
                  sectionName="Working Hours"
                  isCompleted={completionData.isCompleted}
                  completionPercentage={completionData.completionPercentage}
                  priority="high"
                  size="sm"
                />
              )}
              {isEditing ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCancel}
                    disabled={updateGymMutation.isPending}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSave}
                    disabled={updateGymMutation.isPending}
                  >
                    <Save className="h-4 w-4" />
                  </Button>
                </>
              ) : (
                <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                  <Edit3 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* Compact Weekly Schedule */}
          <div className="space-y-1">
            {DAYS.map((day) => (
              <div
                key={day.key}
                className="flex items-center justify-between py-2 px-3 rounded-md hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-[100px]">
                  {isEditing ? (
                    <Switch
                      checked={workingHours[day.key]?.isOpen || false}
                      onCheckedChange={(checked) => updateDay(day.key, 'isOpen', checked)}
                    />
                  ) : (
                    <div className={`w-2 h-2 rounded-full ${workingHours[day.key]?.isOpen ? 'bg-green-500' : 'bg-red-400'}`} />
                  )}
                  <span className="text-sm font-medium w-16">{day.short}</span>
                </div>

                <div className="flex items-center">
                  {workingHours[day.key]?.isOpen ? (
                    isEditing ? (
                      <div className="flex items-center gap-2">
                        <Input
                          type="time"
                          value={workingHours[day.key]?.openTime || '09:00'}
                          onChange={(e) => updateDay(day.key, 'openTime', e.target.value)}
                          className="w-20 h-8 text-xs"
                        />
                        <span className="text-xs text-muted-foreground">-</span>
                        <Input
                          type="time"
                          value={workingHours[day.key]?.closeTime || '17:00'}
                          onChange={(e) => updateDay(day.key, 'closeTime', e.target.value)}
                          className="w-20 h-8 text-xs"
                        />
                      </div>
                    ) : (
                      <span className="text-sm font-mono">
                        {formatTime(workingHours[day.key]?.openTime || '09:00')} - {formatTime(workingHours[day.key]?.closeTime || '17:00')}
                      </span>
                    )
                  ) : (
                    <span className="text-xs text-muted-foreground px-2 py-1 bg-muted rounded">
                      Closed
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Compact Statistics - Only show when expanded */}
          {expanded && (
            <div className="mt-4 pt-4 border-t">
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center p-3 bg-muted/30 rounded-lg">
                  <div className="text-lg font-bold text-blue-600">{weeklyStats.openDays}</div>
                  <div className="text-xs text-muted-foreground">Open Days</div>
                </div>
                <div className="text-center p-3 bg-muted/30 rounded-lg">
                  <div className="text-lg font-bold text-green-600">{weeklyStats.totalHours}h</div>
                  <div className="text-xs text-muted-foreground">Total Hours</div>
                </div>
                <div className="text-center p-3 bg-muted/30 rounded-lg">
                  <div className="text-lg font-bold text-purple-600">
                    {weeklyStats.openDays > 0 ? (weeklyStats.totalHours / weeklyStats.openDays).toFixed(1) : '0'}h
                  </div>
                  <div className="text-xs text-muted-foreground">Avg Daily</div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default GymWorkingHours;