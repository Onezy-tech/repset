import { z } from "zod";

// Enums
export const GenderEnum = z.enum(["MALE", "FEMALE", "OTHER"]);
export const SleepHoursEnum = z.enum(["FIVE_TO_SIX", "SIX_TO_SEVEN", "SEVEN_TO_EIGHT", "EIGHT_PLUS"]);
export const StressLevelEnum = z.enum(["LOW", "MODERATE", "HIGH"]);
export const TimelineEnum = z.enum(["THREE_MONTHS", "SIX_MONTHS", "TWELVE_MONTHS"]);

// Input schema for updating member profile
// Note: name, email, and phone are read-only and managed during invite creation
export const updateMemberProfileInput = z.object({
  // Personal Information
  dateOfBirth: z.string().datetime().optional().nullable(),
  gender: GenderEnum.optional().nullable(),
  address: z.string().optional().nullable(),
  emergencyContact: z.string().optional().nullable(),
  emergencyPhone: z.string().optional().nullable(),

  // Health & Fitness Information
  height: z.string().optional().nullable(),
  weight: z.string().optional().nullable(),
  fitnessGoals: z.array(z.string()).optional(),
  medicalConditions: z.string().optional().nullable(),
  previousInjuries: z.string().optional().nullable(),

  // Lifestyle & Schedule
  occupation: z.string().optional().nullable(),
  preferredWorkoutTime: z.string().optional().nullable(),
  sleepHours: SleepHoursEnum.optional().nullable(),
  stressLevel: StressLevelEnum.optional().nullable(),
  availableDays: z.array(z.string()).optional(),

  // Goals & Motivation
  primaryGoal: z.string().optional().nullable(),
  targetTimeline: TimelineEnum.optional().nullable(),
  previousChallenges: z.string().optional().nullable(),
  successMeasurement: z.string().optional().nullable(),

  // Notification Preferences
  emailNotifications: z.boolean().optional(),
  smsNotifications: z.boolean().optional(),
  pushNotifications: z.boolean().optional(),
  classReminders: z.boolean().optional(),
  workoutReminders: z.boolean().optional(),
});

// Output schema for member profile
export const memberProfileOutput = z.object({
  id: z.string(),
  userId: z.string(),

  // Personal Information
  name: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  dateOfBirth: z.date().nullable(),
  gender: GenderEnum.nullable(),
  address: z.string().nullable(),
  emergencyContact: z.string().nullable(),
  emergencyPhone: z.string().nullable(),

  // Health & Fitness Information
  height: z.string().nullable(),
  weight: z.string().nullable(),
  fitnessGoals: z.array(z.string()),
  medicalConditions: z.string().nullable(),
  previousInjuries: z.string().nullable(),

  // Lifestyle & Schedule
  occupation: z.string().nullable(),
  preferredWorkoutTime: z.string().nullable(),
  sleepHours: SleepHoursEnum.nullable(),
  stressLevel: StressLevelEnum.nullable(),
  availableDays: z.array(z.string()),

  // Goals & Motivation
  primaryGoal: z.string().nullable(),
  targetTimeline: TimelineEnum.nullable(),
  previousChallenges: z.string().nullable(),
  successMeasurement: z.string().nullable(),

  // Notification Preferences
  emailNotifications: z.boolean(),
  smsNotifications: z.boolean(),
  pushNotifications: z.boolean(),
  classReminders: z.boolean(),
  workoutReminders: z.boolean(),

  createdAt: z.date(),
  updatedAt: z.date(),
});

export type UpdateMemberProfileInput = z.infer<typeof updateMemberProfileInput>;
export type MemberProfileOutput = z.infer<typeof memberProfileOutput>;
