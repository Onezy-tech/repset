import { Profile } from "@/types/member/profile";

/**
 * Transform API data to form-friendly format
 */
export const transformApiDataToFormData = (apiData: any): Profile => {
  const user = apiData?.user || {};
  const profile = apiData || {};
  
  return {
    firstName: profile.firstName || "",
    lastName: profile.lastName || "",
    email: user.email || "",
    phone: user.phone || "",
    dateOfBirth: profile.dateOfBirth ? new Date(profile.dateOfBirth).toISOString().split('T')[0] || "" : "",
    gender: profile.gender || "MALE",
    address: profile.address || "",
    emergencyContact: profile.emergencyContact || "",
    emergencyPhone: profile.emergencyPhone || "",

    height: profile.height || "",
    weight: profile.weight || "",
    fitnessGoals: profile.fitnessGoals || [],
    medicalConditions: profile.medicalConditions || "",
    previousInjuries: profile.previousInjuries || "",

    occupation: profile.occupation || "",
    preferredWorkoutTime: profile.preferredWorkoutTime || "",
    sleepHours: profile.sleepHours || "SEVEN_TO_EIGHT",
    stressLevel: profile.stressLevel || "MODERATE",
    availableDays: profile.availableDays || [],

    primaryGoal: profile.primaryGoal || "",
    targetTimeline: profile.targetTimeline || "SIX_MONTHS",
    previousChallenges: profile.previousChallenges || "",
    successMeasurement: profile.successMeasurement || "",

    notifications: {
      email: profile.emailNotifications ?? true,
      sms: profile.smsNotifications ?? false,
      push: profile.pushNotifications ?? true,
      classReminders: profile.classReminders ?? true,
      workoutReminders: profile.workoutReminders ?? true,
    },
    gymSubscriptions: profile.gymSubscriptions || [],
  };
};

/**
 * Transform form data to API-friendly format
 */
export const transformFormDataToApiData = (formData: Profile) => {
  return {
    firstName: formData.firstName || undefined,
    lastName: formData.lastName || undefined,
    dateOfBirth: formData.dateOfBirth ? new Date(formData.dateOfBirth).toISOString() : undefined,
    gender: formData.gender || undefined,
    address: formData.address || undefined,
    emergencyContact: formData.emergencyContact || undefined,
    emergencyPhone: formData.emergencyPhone || undefined,

    height: formData.height || undefined,
    weight: formData.weight || undefined,
    fitnessGoals: formData.fitnessGoals || [],
    medicalConditions: formData.medicalConditions || undefined,
    previousInjuries: formData.previousInjuries || undefined,

    occupation: formData.occupation || undefined,
    preferredWorkoutTime: formData.preferredWorkoutTime || undefined,
    sleepHours: formData.sleepHours || undefined,
    stressLevel: formData.stressLevel || undefined,
    availableDays: formData.availableDays || [],

    primaryGoal: formData.primaryGoal || undefined,
    targetTimeline: formData.targetTimeline || undefined,
    previousChallenges: formData.previousChallenges || undefined,
    successMeasurement: formData.successMeasurement || undefined,

    emailNotifications: formData.notifications.email,
    smsNotifications: formData.notifications.sms,
    pushNotifications: formData.notifications.push,
    classReminders: formData.notifications.classReminders,
    workoutReminders: formData.notifications.workoutReminders,
  };
};

/**
 * Format date for display
 */
export const formatDate = (date: Date) => {
  return new Intl.DateTimeFormat('en-US', { 
    month: 'short', 
    year: 'numeric' 
  }).format(new Date(date));
};

/**
 * Get display name from profile data
 */
export const getDisplayName = (profile: Profile, fallbackName?: string) => {
  if (profile.firstName && profile.lastName) {
    return `${profile.firstName} ${profile.lastName}`;
  }
  return fallbackName || "Member";
};

// Profile completion functions moved to separate file to avoid import issues
export {
    getFieldDisplayName, getMissingRequiredFields, isProfileComplete
} from "./profile-completion";

