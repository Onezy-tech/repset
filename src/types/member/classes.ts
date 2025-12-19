/**
 * TypeScript interfaces for ClassesSchedule component data structure
 * Based on the design document requirements
 */

import { ClassItem } from './today';

export interface ClassesStats {
  availableToday: number;
  registered: number;
  thisWeek: number;
  totalAttended: number;
}

export interface ClassesData {
  classes: ClassItem[];
  stats: ClassesStats;
}

export interface ClassesScheduleProps {
  data?: ClassesData;
  isLoading?: boolean;
  className?: string;
  gymId?: string; // Optional gymId for direct usage
}

export type ViewMode = 'list' | 'calendar';

export interface ClassCardProps {
  classItem: ClassItem;
  index: number;
  onRegister: (classId: string) => void;
  onCancel: (classId: string) => void;
  onJoinWaitlist: (classId: string) => void;
  onViewDetails: (classId: string) => void;
}
