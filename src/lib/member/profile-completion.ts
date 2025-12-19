import { Profile } from "@/types/member/profile";
import type { ProfileCompletionStatus } from "@/types/service";

/**
 * Configuration for profile completion requirements
 * Easily modifiable for future changes
 */
export const PROFILE_COMPLETION_CONFIG = {
  // Critical fields that must be completed
  REQUIRED_FIELDS: [
    'firstName',
    'lastName', 
    'dateOfBirth',
    'gender',
    'phone',
    'emergencyContact',
    'emergencyPhone',
    'height',
    'weight',
    'primaryGoal'
  ] as const,
  
  // Optional fields that improve completion percentage but aren't required
  OPTIONAL_FIELDS: [
    'address',
    'occupation',
    'medicalConditions',
    'previousInjuries',
    'fitnessGoals',
    'previousChallenges',
    'successMeasurement'
  ] as const,
  
  // Field display names for UI
  FIELD_LABELS: {
    firstName: 'First Name',
    lastName: 'Last Name',
    dateOfBirth: 'Date of Birth',
    gender: 'Gender',
    phone: 'Phone Number',
    emergencyContact: 'Emergency Contact',
    emergencyPhone: 'Emergency Phone',
    height: 'Height',
    weight: 'Weight',
    primaryGoal: 'Primary Goal',
    address: 'Address',
    occupation: 'Occupation',
    medicalConditions: 'Medical Conditions',
    previousInjuries: 'Previous Injuries',
    fitnessGoals: 'Fitness Goals',
    previousChallenges: 'Previous Challenges',
    successMeasurement: 'Success Measurement'
  } as const
} as const;

type RequiredField = typeof PROFILE_COMPLETION_CONFIG.REQUIRED_FIELDS[number];
type OptionalField = typeof PROFILE_COMPLETION_CONFIG.OPTIONAL_FIELDS[number];
type ProfileField = RequiredField | OptionalField;

/**
 * Check if a field value is considered "filled"
 */
function isFieldFilled(value: any): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim() !== '';
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

/**
 * Check if profile has all required fields completed
 */
export function isProfileComplete(profile: Partial<Profile>): boolean {
  return PROFILE_COMPLETION_CONFIG.REQUIRED_FIELDS.every(field => {
    const value = (profile as any)[field];
    return isFieldFilled(value);
  });
}

/**
 * Get missing required fields from profile
 */
export function getMissingRequiredFields(profile: Partial<Profile>): string[] {
  return PROFILE_COMPLETION_CONFIG.REQUIRED_FIELDS.filter(field => {
    const value = (profile as any)[field];
    return !isFieldFilled(value);
  });
}

/**
 * Calculate profile completion percentage
 */
export function getProfileCompletionPercentage(profile: Partial<Profile>): number {
  const allFields = [...PROFILE_COMPLETION_CONFIG.REQUIRED_FIELDS, ...PROFILE_COMPLETION_CONFIG.OPTIONAL_FIELDS];
  const filledFields = allFields.filter(field => {
    const value = (profile as any)[field];
    return isFieldFilled(value);
  });
  
  return Math.round((filledFields.length / allFields.length) * 100);
}

/**
 * Get comprehensive profile completion status
 */
export function getProfileCompletionStatus(profile: Partial<Profile>): ProfileCompletionStatus {
  const missingFields = getMissingRequiredFields(profile);
  const isComplete = missingFields.length === 0;
  const completionPercentage = getProfileCompletionPercentage(profile);
  
  return {
    isComplete,
    missingFields,
    completionPercentage
  };
}

/**
 * Get user-friendly field names for display
 */
export function getFieldDisplayName(fieldName: string): string {
  return PROFILE_COMPLETION_CONFIG.FIELD_LABELS[fieldName as ProfileField] || fieldName;
}

/**
 * Check if a field is required for profile completion
 */
export function isRequiredField(fieldName: string): boolean {
  return PROFILE_COMPLETION_CONFIG.REQUIRED_FIELDS.includes(fieldName as RequiredField);
}
