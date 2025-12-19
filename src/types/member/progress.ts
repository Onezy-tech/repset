/**
 * TypeScript interfaces for ProgressSection component data structure
 * Based on the design document requirements
 */

export interface MeasurementData {
  date: string;
  weight: number;
  bodyFat: number;
}

export interface MeasurementStats {
  currentWeight: number;
  weightLost: number;
  bodyFatPercentage: number;
  bmr: number;
}

export interface WorkoutRoutineItem {
  id: string;
  exerciseName: string;
  sets: number;
  reps: string;
  restSeconds: number;
  weight?: number;
  notes?: string;
  completed: boolean;
  targetMuscles: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}

export interface WorkoutRoutine {
  id: string;
  name: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'PENDING';
  version: string;
  items: WorkoutRoutineItem[];
  description: string;
  duration: number;
  category: string;
  createdBy: string;
  lastModified: string;
  completionPercentage: number;
}

export interface DietPlan {
  id: string;
  name: string;
  category: 'MUSCLE_GAIN' | 'WEIGHT_LOSS' | 'MAINTENANCE';
  targetCalories: number;
  consumedCalories: number;
  mealsToday: number;
  totalMeals: number;
  meals: Array<{
    id: string;
    name: string;
    completed: boolean;
    calories: number;
  }>;
}

export interface ProgressData {
  measurements: {
    data: MeasurementData[];
    stats: MeasurementStats;
  };
  workouts: WorkoutRoutine[];
  dietPlans: DietPlan[];
}

export interface ProgressSectionProps {
  data?: ProgressData;
  isLoading?: boolean;
  className?: string;
  gymId?: string; // Optional gymId for direct usage
}

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface AddMeasurementModalProps extends ModalProps {}
export interface AddWorkoutModalProps extends ModalProps {}
export interface AddDietModalProps extends ModalProps {}
export interface WorkoutRoutineModalProps extends ModalProps {
  routineId: string;
}

export type TabType = 'measurements' | 'workouts' | 'diet';
