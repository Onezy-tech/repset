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
import { cardVariants, fadeVariants, staggerContainer, staggerItem } from '@/lib/motion-config';
import { api } from '@/trpc';
import { WorkingHour, WorkingHourInput } from '@/types/types';
import { motion } from 'framer-motion';
import {
    Activity,
    Calendar,
    CheckCircle,
    Clock,
    Coffee,
    Edit3,
    Save,
    Timer,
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
      className="space-y-6"
    >
      <Card className="bg-gray-900">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Working Hours
            </CardTitle>
            {!expanded && (
              <p className="text-sm text-muted-foreground mt-1">
                Weekly schedule and current status
              </p>
            )}
            {showCompletionIndicator && completionData && (
              <div className="mt-2">
                <SectionCompletionIndicator
                  sectionName="Working Hours"
                  isCompleted={completionData.isCompleted}
                  completionPercentage={completionData.completionPercentage}
                  priority="high"
                  size="sm"
                />
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isEditing ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCancel}
                  disabled={updateGymMutation.isPending}
                >
                  <X className="h-4 w-4" />
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleSave}
                  disabled={updateGymMutation.isPending}
                >
                  <Save className="h-4 w-4" />
                  Save
                </Button>
              </>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                <Edit3 className="h-4 w-4" />
                Edit
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* Current Status */}
          <div className="mb-6 p-4 bg-muted/50 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {currentStatus.status === 'open' ? (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-500" />
                )}
                <div>
                  <p className="font-medium">
                    {currentStatus.status === 'open' ? 'Currently Open' : 'Currently Closed'}
                  </p>
                  <p className="text-sm text-muted-foreground">{currentStatus.message}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium">
                  {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
                <p className="text-xs text-muted-foreground">
                  {currentTime.toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>

          {/* Weekly Schedule */}
          <motion.div
            variants={staggerContainer}
            initial="initial"
            animate="animate"
            className="space-y-2"
          >
            {DAYS.map((day) => (
              <motion.div
                key={day.key}
                variants={staggerItem}
                className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-4 min-w-[120px]">
                  {isEditing ? (
                    <Switch
                      checked={workingHours[day.key]?.isOpen || false}
                      onCheckedChange={(checked) => updateDay(day.key, 'isOpen', checked)}
                    />
                  ) : (
                    <div className={`w-3 h-3 rounded-full ${
                      workingHours[day.key]?.isOpen ? 'bg-green-500' : 'bg-red-500'
                    }`} />
                  )}
                  <span className="font-medium">{day.label}</span>
                </div>

                <div className="flex items-center gap-4">
                  {workingHours[day.key]?.isOpen ? (
                    isEditing ? (
                      <div className="flex items-center gap-2">
                        <Input
                          type="time"
                          value={workingHours[day.key]?.openTime || '09:00'}
                          onChange={(e) => updateDay(day.key, 'openTime', e.target.value)}
                          className="w-24"
                        />
                        <span className="text-muted-foreground">to</span>
                        <Input
                          type="time"
                          value={workingHours[day.key]?.closeTime || '17:00'}
                          onChange={(e) => updateDay(day.key, 'closeTime', e.target.value)}
                          className="w-24"
                        />
                      </div>
                    ) : (
                      <span className="text-sm">
                        {formatTime(workingHours[day.key]?.openTime || '09:00')} - {formatTime(workingHours[day.key]?.closeTime || '17:00')}
                      </span>
                    )
                  ) : (
                    <Badge variant="secondary" className="text-red-500">
                      Closed
                    </Badge>
                  )}
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* Weekly Statistics */}
          {expanded && (
            <motion.div
              variants={fadeVariants}
              initial="initial"
              animate="animate"
              className="mt-6 pt-6 border-t"
            >
              <h3 className="text-lg font-semibold mb-4">Weekly Statistics</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                  <div className="p-2 bg-blue-500/10 rounded-lg">
                    <Calendar className="h-5 w-5 text-blue-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Open Days</p>
                    <p className="text-2xl font-bold text-blue-500">{weeklyStats.openDays}</p>
                    <p className="text-xs text-muted-foreground">out of 7 days</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                  <div className="p-2 bg-green-500/10 rounded-lg">
                    <Timer className="h-5 w-5 text-green-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Total Hours</p>
                    <p className="text-2xl font-bold text-green-500">{weeklyStats.totalHours}</p>
                    <p className="text-xs text-muted-foreground">per week</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                  <div className="p-2 bg-purple-500/10 rounded-lg">
                    <Activity className="h-5 w-5 text-purple-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Avg Daily Hours</p>
                    <p className="text-2xl font-bold text-purple-500">
                      {weeklyStats.openDays > 0 ? (weeklyStats.totalHours / weeklyStats.openDays).toFixed(1) : '0'}
                    </p>
                    <p className="text-xs text-muted-foreground">when open</p>
                  </div>
                </div>
              </div>

              {/* Break Time Management (Future Enhancement) */}
              <div className="mt-6 p-4 bg-muted/30 rounded-lg border-2 border-dashed border-muted-foreground/20">
                <div className="flex items-center gap-2 mb-2">
                  <Coffee className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-muted-foreground">Break Time Management</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Advanced break time scheduling and management features will be available in a future update.
                </p>
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default GymWorkingHours;