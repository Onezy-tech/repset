/**
 * TypeScript interfaces for the measurement system
 * Defines data structures for body measurements, progress tracking, and API responses
 */

// Base measurement type codes - matches measurementService.ts
export const MEASUREMENT_TYPE_CODES = {
  HEIGHT: 'HEIGHT',
  WEIGHT: 'WEIGHT',
  BODY_FAT: 'BODY_FAT',
  MUSCLE_MASS: 'MUSCLE_MASS',
  BMI: 'BMI',
  WAIST: 'WAIST',
  CHEST: 'CHEST',
  ARM: 'ARM',
  BICEP: 'BICEP',
  THIGH: 'THIGH',
  HIPS: 'HIPS',
  NECK: 'NECK',
  FOREARM: 'FOREARM',
  CALF: 'CALF',
} as const;

export type MeasurementTypeCode = keyof typeof MEASUREMENT_TYPE_CODES;

// Database entities
export interface MeasurementType {
  id: string;
  code: string;
  name: string;
  unit: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Measurement {
  id: string;
  memberProfileId: string;
  typeId: string;
  value: number;
  unit?: string;
  recordedAt: Date;
  note?: string;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  type: MeasurementType;
}

// Form data interfaces
export interface MeasurementFormData {
  date: string;
  weight: string;
  bodyFat: string;
  muscleMass: string;
  chest: string;
  waist: string;
  hips: string;
  bicep: string;
  thigh: string;
  neck: string;
  forearm: string;
  calf: string;
  notes: string;
}

export interface CreateMeasurementInput {
  memberProfileId: string;
  typeCode: string;
  value: number;
  unit?: string;
  note?: string;
  recordedAt?: Date;
}

export interface UpdateMeasurementInput {
  value?: number;
  unit?: string;
  note?: string;
  recordedAt?: Date;
}

// Component data interfaces
export interface BodyStat {
  id: string;
  label: string;
  typeCode: MeasurementTypeCode;
  current?: number;
  previous?: number;
  unit: string;
  icon: string;
  color: string;
  trend: 'up' | 'down' | 'stable';
  change?: number;
}

export interface MeasurementHistoryItem {
  id: string;
  date: string;
  measurements: Record<string, {
    value: number;
    unit: string;
    typeCode: string;
  }>;
  notes?: string;
}

export interface ChartDataPoint {
  date: string;
  value: number;
  target?: number;
}

export interface MeasurementChartData {
  [key: string]: ChartDataPoint[];
}

// API response types
export interface MeasurementsResponse {
  measurements: Measurement[];
  total: number;
  hasMore: boolean;
}

export interface LatestMeasurementsResponse {
  measurements: Measurement[];
}

export interface HeightWeightResponse {
  height: {
    value: number;
    unit: string;
    recordedAt: Date;
  } | null;
  weight: {
    value: number;
    unit: string;
    recordedAt: Date;
  } | null;
}

// Utility types
export interface MeasurementField {
  key: keyof MeasurementFormData;
  label: string;
  typeCode: MeasurementTypeCode;
  unit: string;
  icon: string;
  required: boolean;
}

export interface TrendData {
  current: number;
  previous: number;
  change: number;
  changePercent: number;
  trend: 'up' | 'down' | 'stable';
}

export interface MeasurementGoal {
  id: string;
  typeCode: MeasurementTypeCode;
  targetValue: number;
  currentValue?: number;
  targetDate: Date;
  progress: number; // 0-100
  status: 'on_track' | 'behind' | 'completed';
}

// Hook return types
export interface UseMeasurementsReturn {
  measurements: Measurement[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  hasMore: boolean;
  loadMore: () => void;
}

export interface UseLatestMeasurementsReturn {
  latest: Record<string, Measurement>;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export interface UseCreateMeasurementReturn {
  createMeasurement: (input: CreateMeasurementInput) => Promise<Measurement>;
  isLoading: boolean;
  error: Error | null;
}

// Component prop interfaces
export interface MeasurementModalProps {
  onClose: () => void;
  onSuccess?: () => void;
}

export interface MeasurementComponentProps {
  memberProfileId?: string;
  className?: string;
}

export interface ChartComponentProps extends MeasurementComponentProps {
  height?: number;
  showTargets?: boolean;
  timeRange?: '1M' | '3M' | '6M' | '1Y' | 'ALL';
}
