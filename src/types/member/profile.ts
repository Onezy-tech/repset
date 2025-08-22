/* -------------------- Profile Types -------------------- */

export type NotificationPrefs = {
  email: boolean;
  sms: boolean;
  push: boolean;
  classReminders: boolean;
  workoutReminders: boolean;
};

export type GymSubscription = {
  status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'SUSPENDED' | string;
  plan?: {
    name?: string;
  };
  // Add other fields as needed
};

export type Profile = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  address: string;
  emergencyContact: string;
  emergencyPhone: string;

  height: string;
  weight: string;
  fitnessGoals: string[];
  medicalConditions: string;
  previousInjuries: string;

  occupation: string;
  preferredWorkoutTime: string;
  sleepHours: "FIVE_TO_SIX" | "SIX_TO_SEVEN" | "SEVEN_TO_EIGHT" | "EIGHT_PLUS";
  stressLevel: "LOW" | "MODERATE" | "HIGH";
  availableDays: string[];

  primaryGoal: string;
  targetTimeline: "THREE_MONTHS" | "SIX_MONTHS" | "TWELVE_MONTHS";
  previousChallenges: string;
  successMeasurement: string;

  notifications: NotificationPrefs;
  gymSubscriptions?: GymSubscription[];
};

export type SubscriptionStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'SUSPENDED' | string;

export type ProfileStats = {
  since: Date;
  checkins: number;
  classes: number;
};

export type MembershipStatusInfo = {
  text: string;
  className: string;
};
