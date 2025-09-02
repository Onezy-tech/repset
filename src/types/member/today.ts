/**
 * TypeScript interfaces for TodayGlance component data structure
 * Based on the design document requirements
 */

export interface AttendanceData {
  lastCheckIn: string;
  nextCheckOut: string | null;
  weekStreak: number;
}

export interface ClassInstructor {
  name: string;
  avatar: string; // Generated using readdy.ai API
}

export interface ClassItem {
  id: string;
  title: string;
  instructor: ClassInstructor;
  time: string;
  date: string;
  capacity: {
    current: number;
    max: number;
  };
  status: "ACTIVE" | "FULL" | "CANCELLED";
  registered: boolean;
  difficulty: "Low" | "Medium" | "High";
  category: "Cardio" | "Strength" | "Flexibility";
}

export interface NotificationItem {
  id: string;
  type: "CLASS_REMINDER" | "PAYMENT_SUCCESS" | "ACHIEVEMENT";
  title: string;
  time: string;
  read: boolean;
}

export interface TodayData {
  attendance: AttendanceData;
  classes: ClassItem[];
  notifications: NotificationItem[];
}

export interface TodayGlanceProps {
  data?: TodayData;
  isLoading?: boolean;
  className?: string;
  gymId?: string; // Optional gymId for direct usage
}
