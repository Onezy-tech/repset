import type {
  ChartDataPoint,
  Measurement,
  MeasurementField,
  MeasurementFormData,
  TrendData,
} from '@/types/member/measurements';

/**
 * Measurement field definitions with metadata
 */
export const MEASUREMENT_FIELDS: MeasurementField[] = [
  { 
    key: 'weight', 
    label: 'Weight', 
    typeCode: 'WEIGHT',
    unit: 'kg', 
    icon: 'ri-scales-3-line', 
    required: true 
  },
  { 
    key: 'bodyFat', 
    label: 'Body Fat', 
    typeCode: 'BODY_FAT',
    unit: '%', 
    icon: 'ri-pie-chart-line', 
    required: false 
  },
  { 
    key: 'muscleMass', 
    label: 'Muscle Mass', 
    typeCode: 'MUSCLE_MASS',
    unit: 'kg', 
    icon: 'ri-body-scan-line', 
    required: false 
  },
  { 
    key: 'chest', 
    label: 'Chest', 
    typeCode: 'CHEST',
    unit: 'cm', 
    icon: 'ri-shirt-line', 
    required: false 
  },
  { 
    key: 'waist', 
    label: 'Waist', 
    typeCode: 'WAIST',
    unit: 'cm', 
    icon: 'ri-shirt-line', 
    required: false 
  },
  { 
    key: 'hips', 
    label: 'Hips', 
    typeCode: 'HIPS',
    unit: 'cm', 
    icon: 'ri-shirt-line', 
    required: false 
  },
  { 
    key: 'bicep', 
    label: 'Bicep', 
    typeCode: 'BICEP',
    unit: 'cm', 
    icon: 'ri-hand-heart-line', 
    required: false 
  },
  { 
    key: 'thigh', 
    label: 'Thigh', 
    typeCode: 'THIGH',
    unit: 'cm', 
    icon: 'ri-walk-line', 
    required: false 
  },
  { 
    key: 'neck', 
    label: 'Neck', 
    typeCode: 'NECK',
    unit: 'cm', 
    icon: 'ri-user-line', 
    required: false 
  },
  { 
    key: 'forearm', 
    label: 'Forearm', 
    typeCode: 'FOREARM',
    unit: 'cm', 
    icon: 'ri-hand-heart-line', 
    required: false 
  },
  { 
    key: 'calf', 
    label: 'Calf', 
    typeCode: 'CALF',
    unit: 'cm', 
    icon: 'ri-walk-line', 
    required: false 
  },
];

/**
 * Get measurement field by type code
 */
export function getMeasurementField(typeCode: string): MeasurementField | undefined {
  return MEASUREMENT_FIELDS.find(field => field.typeCode === typeCode);
}

/**
 * Safely convert measurement value to number (handles both number and Decimal types)
 */
export function safeValueToNumber(value: any): number {
  // Handle null, undefined, or empty values
  if (value === null || value === undefined || value === '') {
    return 0;
  }
  
  // If already a number, return as is (but check for NaN and Infinity)
  if (typeof value === 'number') {
    return isNaN(value) || !isFinite(value) ? 0 : value;
  }
  
  // Handle Decimal types (like Prisma Decimal)
  if (value && typeof value.toNumber === 'function') {
    const num = value.toNumber();
    return isNaN(num) || !isFinite(num) ? 0 : num;
  }
  
  // Handle string values
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '') return 0;
    const parsed = parseFloat(trimmed);
    return isNaN(parsed) || !isFinite(parsed) ? 0 : parsed;
  }
  
  // Try to convert other types to number
  try {
    const num = Number(value);
    return isNaN(num) || !isFinite(num) ? 0 : num;
  } catch {
    return 0;
  }
}

/**
 * Convert form data to measurement entries
 */
export function formDataToMeasurements(
  formData: MeasurementFormData,
  memberProfileId: string
): Array<{
  typeCode: string;
  value: number;
  unit?: string;
  note?: string;
}> {
  const measurements: Array<{
    typeCode: string;
    value: number;
    unit?: string;
    note?: string;
  }> = [];

  // Process each field
  MEASUREMENT_FIELDS.forEach(field => {
    const value = formData[field.key];
    if (value && value.trim() !== '' && !isNaN(parseFloat(value))) {
      measurements.push({
        typeCode: field.typeCode,
        value: parseFloat(value),
        unit: field.unit,
        note: formData.notes && formData.notes.trim() !== '' ? formData.notes.trim() : undefined,
      });
    }
  });

  return measurements;
}

/**
 * Calculate trend between two values
 */
export function calculateTrend(current: number, previous: number): TrendData {
  const change = current - previous;
  const changePercent = previous > 0 ? (change / previous) * 100 : 0;
  
  let trend: 'up' | 'down' | 'stable' = 'stable';
  if (Math.abs(change) > 0.1) { // Minimum threshold for trend detection
    trend = change > 0 ? 'up' : 'down';
  }

  return {
    current,
    previous,
    change: Number(change.toFixed(2)),
    changePercent: Number(changePercent.toFixed(2)),
    trend,
  };
}

/**
 * Get trend icon class
 */
export function getTrendIcon(trend: 'up' | 'down' | 'stable'): string {
  switch (trend) {
    case 'up':
      return 'ri-arrow-up-line';
    case 'down':
      return 'ri-arrow-down-line';
    default:
      return 'ri-subtract-line';
  }
}

/**
 * Get trend color class
 */
export function getTrendColor(trend: 'up' | 'down' | 'stable', typeCode?: string): string {
  // For weight and body fat, down is usually good (green)
  // For muscle mass and circumferences, up is usually good (green)
  const improvementTrends = ['WEIGHT', 'BODY_FAT'];
  const isImprovement = improvementTrends.includes(typeCode || '') 
    ? trend === 'down' 
    : trend === 'up';

  if (trend === 'stable') return 'text-gray-400';
  return isImprovement ? 'text-green-400' : 'text-red-400';
}

/**
 * Format measurement value with unit
 */
export function formatMeasurementValue(
  value: number, 
  unit: string, 
  decimals: number = 1
): string {
  return `${value.toFixed(decimals)} ${unit}`;
}

/**
 * Format date for display
 */
export function formatMeasurementDate(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Calculate BMI from height and weight
 */
export function calculateBMI(heightCm: number, weightKg: number): number {
  if (heightCm <= 0 || weightKg <= 0) return 0;
  const heightM = heightCm / 100;
  return Number((weightKg / (heightM * heightM)).toFixed(1));
}

/**
 * Get BMI category
 */
export function getBMICategory(bmi: number): {
  category: string;
  color: string;
} {
  if (bmi < 18.5) {
    return { category: 'Underweight', color: 'text-blue-400' };
  } else if (bmi < 25) {
    return { category: 'Normal', color: 'text-green-400' };
  } else if (bmi < 30) {
    return { category: 'Overweight', color: 'text-yellow-400' };
  } else {
    return { category: 'Obese', color: 'text-red-400' };
  }
}

/**
 * Convert measurements to chart data points
 */
export function measurementsToChartData(
  measurements: Measurement[],
  typeCode: string
): ChartDataPoint[] {
  return measurements
    .filter(m => m.type.code === typeCode)
    .sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime())
    .map(measurement => ({
      date: formatMeasurementDate(measurement.recordedAt),
      value: safeValueToNumber(measurement.value),
    }));
}

/**
 * Group measurements by date for history display
 */
export function groupMeasurementsByDate(measurements: Measurement[]): Array<{
  date: string;
  measurements: Record<string, {
    value: number;
    unit: string;
    typeCode: string;
  }>;
  notes?: string;
}> {
  const grouped = measurements.reduce((acc, measurement) => {
    const dateKey = measurement.recordedAt.toISOString().split('T')[0];
    
    if (dateKey && !acc[dateKey]) {
      acc[dateKey] = {
        date: dateKey,
        measurements: {},
        notes: measurement.note || undefined,
      };
    }

    if (dateKey) {
      acc[dateKey].measurements[measurement.type.code] = {
        value: safeValueToNumber(measurement.value),
        unit: measurement.unit || measurement.type.unit,
        typeCode: measurement.type.code,
      };
    }

    return acc;
  }, {} as Record<string, any>);

  return Object.values(grouped).sort(
    (a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}

/**
 * Validate measurement value
 */
export function validateMeasurementValue(
  value: string,
  typeCode: string
): { isValid: boolean; error?: string } {
  if (!value || value.trim() === '') {
    return { isValid: true }; // Empty values are allowed (not required fields)
  }

  const numValue = parseFloat(value);
  
  if (isNaN(numValue)) {
    return { isValid: false, error: 'Please enter a valid number' };
  }

  if (numValue < 0) {
    return { isValid: false, error: 'Value cannot be negative' };
  }

  // Type-specific validations
  switch (typeCode) {
    case 'WEIGHT':
      if (numValue > 1000) {
        return { isValid: false, error: 'Weight seems too high' };
      }
      if (numValue < 20) {
        return { isValid: false, error: 'Weight seems too low' };
      }
      break;
    case 'HEIGHT':
      if (numValue > 300) {
        return { isValid: false, error: 'Height seems too high' };
      }
      if (numValue < 100) {
        return { isValid: false, error: 'Height seems too low' };
      }
      break;
    case 'BODY_FAT':
      if (numValue > 50) {
        return { isValid: false, error: 'Body fat percentage seems too high' };
      }
      break;
    default:
      // General circumference measurements
      if (numValue > 200) {
        return { isValid: false, error: 'Measurement seems too high' };
      }
      break;
  }

  return { isValid: true };
}

/**
 * Export measurements to CSV format
 */
export function exportMeasurementsToCSV(measurements: Measurement[]): string {
  if (measurements.length === 0) return '';

  const headers = ['Date', 'Type', 'Value', 'Unit', 'Notes'];
  const rows = measurements.map(measurement => [
    formatMeasurementDate(measurement.recordedAt),
    measurement.type.name,
    measurement.value.toString(),
    measurement.unit || measurement.type.unit,
    measurement.note || '',
  ]);

  const csvContent = [headers, ...rows]
    .map(row => row.map(cell => `"${cell}"`).join(','))
    .join('\n');

  return csvContent;
}

/**
 * Download CSV file
 */
export function downloadCSV(csvContent: string, filename: string = 'measurements.csv'): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

/**
 * Get measurement progress percentage towards a target
 */
export function calculateProgress(
  current: number,
  start: number,
  target: number
): number {
  if (target === start) return 100;
  
  const totalDistance = Math.abs(target - start);
  const currentDistance = Math.abs(current - start);
  
  const progress = (currentDistance / totalDistance) * 100;
  return Math.min(Math.max(progress, 0), 100);
}

/**
 * Get default measurement units
 */
export const MEASUREMENT_UNITS = {
  WEIGHT: ['kg', 'lbs', 'st'],
  HEIGHT: ['cm', 'ft', 'in'],
  CIRCUMFERENCE: ['cm', 'in'],
  PERCENTAGE: ['%'],
  BMI: ['kg/m²'],
} as const;

/**
 * Convert between units
 */
export function convertMeasurementUnit(
  value: number,
  fromUnit: string,
  toUnit: string,
  measurementType: 'WEIGHT' | 'HEIGHT' | 'CIRCUMFERENCE'
): number {
  if (fromUnit === toUnit) return value;

  switch (measurementType) {
    case 'WEIGHT':
      return convertWeight(value, fromUnit, toUnit);
    case 'HEIGHT':
      return convertHeight(value, fromUnit, toUnit);
    case 'CIRCUMFERENCE':
      return convertCircumference(value, fromUnit, toUnit);
    default:
      return value;
  }
}

function convertWeight(value: number, fromUnit: string, toUnit: string): number {
  // Convert to kg first
  let kgValue = value;
  switch (fromUnit) {
    case 'lbs':
      kgValue = value * 0.453592;
      break;
    case 'st':
      kgValue = value * 6.35029;
      break;
  }

  // Convert from kg to target
  switch (toUnit) {
    case 'lbs':
      return kgValue / 0.453592;
    case 'st':
      return kgValue / 6.35029;
    default:
      return kgValue;
  }
}

function convertHeight(value: number, fromUnit: string, toUnit: string): number {
  // Convert to cm first
  let cmValue = value;
  switch (fromUnit) {
    case 'ft':
      cmValue = value * 30.48;
      break;
    case 'in':
      cmValue = value * 2.54;
      break;
  }

  // Convert from cm to target
  switch (toUnit) {
    case 'ft':
      return cmValue / 30.48;
    case 'in':
      return cmValue / 2.54;
    default:
      return cmValue;
  }
}

function convertCircumference(value: number, fromUnit: string, toUnit: string): number {
  // Convert between cm and inches
  if (fromUnit === 'cm' && toUnit === 'in') {
    return value / 2.54;
  } else if (fromUnit === 'in' && toUnit === 'cm') {
    return value * 2.54;
  }
  return value;
}
