/**
 * Inference helpers for input types
 */
import { AppRouter } from "@/server/api/root";
// Removed unused imports: TicketNote, TicketParticipant, TicketPriority (replaced by simplified support system)
import { PlatformPlanStatus, Prisma } from "@/lib/prisma/generated/client";
import { inferRouterInputs, inferRouterOutputs } from "@trpc/server";

/**
 * Inference helper for inputs
 * @example type HelloInput = RouterInputs['example']['hello']
 */
export type RouterInputs = inferRouterInputs<AppRouter>;

/**
 * Inference helper for outputs
 * @example type HelloOutput = RouterOutputs['example']['hello']
 */
export type RouterOutputs = inferRouterOutputs<AppRouter>;

// =====================================
// Database Types based on Prisma Schema
// =====================================

// Import unified role definitions from database types
import { GymRole, PlatformRole, toPlatformRole } from './database';

// Re-export for backward compatibility
export { GymRole, PlatformRole, toPlatformRole };

/**
 * Possible subscription statuses
 */
export enum SubscriptionStatus {
  PENDING = "PENDING",
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  SUSPENDED = "SUSPENDED",
  CANCELLED = "CANCELLED",
  EXPIRED = "EXPIRED",
}

/**
 * Trial status for platform subscriptions
 */
export enum TrialStatus {
  ACTIVE = "ACTIVE",
  EXPIRING_SOON = "EXPIRING_SOON",
  EXPIRED = "EXPIRED",
  CONVERTED = "CONVERTED",
}

/**
 * Possible operational statuses for a gym
 */
export enum GymStatus {
  PENDING = "PENDING",
  ON_TRIAL = "ON_TRIAL",
  ACTIVE = "ACTIVE",
  SUSPENDED = "SUSPENDED",
  EXPIRED = "EXPIRED",
  CLOSED = "CLOSED",
}

/**
 * Determines whether payment is for platform or gym subscription
 */
export enum PlanScope {
  PLATFORM = "PLATFORM",
  GYM = "GYM",
}

/**
 * Possible payment processing statuses
 */
export enum PaymentStatus {
  PENDING = "PENDING",
  AUTHORIZED = "AUTHORIZED",
  CAPTURED = "CAPTURED",
  FAILED = "FAILED",
  REFUNDED = "REFUNDED",
}

/**
 * Payment method types
 */
export enum PaymentMethodType {
  CARD = "CARD",
  UPI = "UPI",
  NETBANKING = "NETBANKING",
  WALLET = "WALLET",
}

/**
 * Invoice status types
 */
export enum InvoiceStatus {
  GENERATED = "GENERATED",
  SENT = "SENT",
  PAID = "PAID",
  OVERDUE = "OVERDUE",
  CANCELLED = "CANCELLED",
  REFUNDED = "REFUNDED",
}

/**
 * Possible support ticket statuses
 */
export enum TicketStatus {
  OPEN = "OPEN",
  PENDING = "PENDING",
  RESOLVED = "RESOLVED",
  CLOSED = "CLOSED",
}

/**
 * Invitation status for member/staff/admin invites
 * Mirrors Prisma enum InviteStatus in schema.prisma
 */
export enum InviteStatus {
  PENDING = "PENDING", // Invite sent, awaiting response
  ACCEPTED = "ACCEPTED", // Invite accepted, user created
  DECLINED = "DECLINED", // Invite declined by user
  EXPIRED = "EXPIRED", // Invite expired without action
  QUERIED = "QUERIED", // Member came for query/inquiry only
}

/**
 * Exercise difficulty levels
 */
export enum Difficulty {
  BEGINNER = "BEGINNER",
  INTERMEDIATE = "INTERMEDIATE",
  ADVANCED = "ADVANCED",
}

/**
 * Media types for exercise illustrations
 */
export enum MediaType {
  IMAGE = "IMAGE",
  VIDEO = "VIDEO",
}

/**
 * Diet plan categories based on nutritional goals
 */
export enum DietPlanCategory {
  GENERAL = "GENERAL",
  WEIGHT_LOSS = "WEIGHT_LOSS",
  MUSCLE_GAIN = "MUSCLE_GAIN",
  MAINTENANCE = "MAINTENANCE",
  KETO = "KETO",
  VEGAN = "VEGAN",
  OTHER = "OTHER",
}

/**
 * Workout routine status types
 */
export enum RoutineStatus {
  DRAFT = "DRAFT",
  ACTIVE = "ACTIVE",
  ARCHIVED = "ARCHIVED",
}

/**
 * Possible class statuses
 */
export enum ClassStatus {
  SCHEDULED = "SCHEDULED",
  ONGOING = "ONGOING",
  COMPLETED = "COMPLETED",
  CANCELED = "CANCELED",
}

/**
 * Possible registration statuses
 */
export enum RegistrationStatus {
  REGISTERED = "REGISTERED",
  ATTENDED = "ATTENDED",
  CANCELLED = "CANCELLED",
  NO_SHOW = "NO_SHOW",
}

/**
 * Sources of attendance records
 */
export enum AttendanceSource {
  MANUAL = "MANUAL",
  CLASS = "CLASS",
}

// =====================================
// Form State Management Types
// =====================================

/**
 * Minimal gym data required for streamlined registration
 */
export interface MinimalGymData {
  name: string;
  address: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  phone: string;
  email: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
}

/**
 * Form data preserved in session storage during authentication
 */
export interface PreservedFormData {
  formData: MinimalGymData;
  timestamp: number;
  returnUrl: string;
  sessionId: string;
}

/**
 * Form validation errors for minimal gym data
 */
export interface FormValidationErrors {
  name?: string;
  street?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  phone?: string;
  email?: string;
  coordinates?: string;
}

// =====================================
// Core Entity Types
// =====================================

/**
 * Core user model - represents any user in the system
 */
export interface User {
  id: string;
  clerkId: string;
  name?: string;
  email: string;
  phone?: string;
  imageUrl?: string;
  roles: PlatformRole;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Admin user profile - has gym management capabilities
 */
export interface AdminProfile {
  id: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Member user profile - represents gym members/clients
 */
export interface MemberProfile {
  id: string;
  userId: string;

  // Personal Information
  firstName?: string;
  lastName?: string;
  dateOfBirth?: Date;
  gender?: "MALE" | "FEMALE" | "OTHER";
  address?: string;
  emergencyContact?: string;
  emergencyPhone?: string;

  // Health & Fitness Information
  height?: string;
  weight?: string;
  fitnessGoals: string[];
  medicalConditions?: string;
  previousInjuries?: string;

  // Lifestyle & Schedule
  occupation?: string;
  preferredWorkoutTime?: string;
  sleepHours?: "FIVE_TO_SIX" | "SIX_TO_SEVEN" | "SEVEN_TO_EIGHT" | "EIGHT_PLUS";
  stressLevel?: "LOW" | "MODERATE" | "HIGH";
  availableDays: string[];

  // Goals & Motivation
  primaryGoal?: string;
  targetTimeline?: "THREE_MONTHS" | "SIX_MONTHS" | "TWELVE_MONTHS";
  previousChallenges?: string;
  successMeasurement?: string;

  // Notification Preferences
  emailNotifications: boolean;
  smsNotifications: boolean;
  pushNotifications: boolean;
  classReminders: boolean;
  workoutReminders: boolean;

  createdAt: Date;
  updatedAt: Date;
}

/**
 * Staff user profile - represents gym employees
 */
export interface StaffProfile {
  id: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Junction model to manage user roles within specific gyms
 */
export interface UserRole {
  id: string;
  userId: string;
  gymId: string;
  role: GymRole;
  createdAt: Date;
}

/**
 * Definition of staff roles within a gym
 */
export interface StaffRoleDefinition {
  id: string;
  gymId: string;
  name: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Junction table connecting staff to their roles
 */
export interface StaffRoleAssignment {
  staffProfileId: string;
  roleDefinitionId: string;
  assignedByAdminId?: string;
  assignedAt: Date;
}

/**
 * User notification system
 */
export interface Notification {
  id: string;
  userId: string;
  title?: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// =====================================
// Platform Subscription Types
// =====================================

/**
 * Platform-level subscription plans
 */
export interface PlatformPlan {
  id: string;
  name: string;
  description?: string;
  price: Prisma.Decimal;
  duration: number;
  trialDuration: number;
  gymLimit: number;
  razorpayPlanId?: string;
  status: PlatformPlanStatus;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Features that can be included in platform subscription plans
 */
export interface PlatformFeature {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Admin's subscription to the platform
 */
export interface PlatformSubscription {
  id: string;
  planId: string;
  adminProfileId: string;
  providerSubscriptionId?: string;
  razorpaySubscriptionId?: string;
  startDate: Date;
  trialEndDate?: Date;
  currentPeriodEnd?: Date;
  nextBillingAt?: Date;
  status: SubscriptionStatus;
  trialStatus: TrialStatus;
  createdAt: Date;
  updatedAt: Date;
}

// =====================================
// Gym Types
// =====================================

/**
 * Working hours for a gym - now stored as JSON in the gym table
 */
export interface WorkingHour {
  day: string; // e.g., "Monday", "Tuesday", etc.
  openTime: string; // e.g., "06:00"
  closeTime: string; // e.g., "22:00"
  isOpen: boolean;
}

/**
 * Input type for working hours (used in forms and API calls)
 */
export interface WorkingHourInput {
  day: string;
  open: string; // Maps to openTime in JSON
  close: string; // Maps to closeTime in JSON
  isOpen: boolean;
}

/**
 * Internal gym entity with raw database fields (includes amenitiesJson)
 * This should only be used for database operations and internal processing
 */
export interface GymRaw {
  id: string;
  slug: string;
  name: string;
  address: string;
  phone?: string;
  email?: string;
  website?: string;
  latitude?: number;
  longitude?: number;
  timezone: string;
  description?: string;
  logoUrl?: string; // Gym logo URL from UploadThing
  coverImageUrl?: string; // Cover image URL from UploadThing
  workingHours?: WorkingHour[] | string;
  amenitiesJson?: string | null; // Raw JSON string from database
  status: GymStatus;
  deletedAt?: Date;
  deletedByAdminId?: string;
  creatorId: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Main gym entity representing a physical fitness facility
 * This is the public interface used for API responses
 */
export interface Gym {
  id: string;
  slug: string;
  name: string;
  address: string;
  phone?: string;
  email?: string;
  website?: string;
  latitude?: number;
  longitude?: number;
  timezone: string;
  description?: string;
  logoUrl?: string; // Gym logo URL from UploadThing
  coverImageUrl?: string; // Cover image URL from UploadThing
  workingHours?: WorkingHour[] | string; // Can be JSON string or array for backwards compatibility
  amenities: string[]; // Parsed amenities array for API responses
  status: GymStatus;
  deletedAt?: Date;
  deletedByAdminId?: string;
  creatorId: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Facilities and equipment available at a gym
 */
export interface GymAmenity {
  id: string;
  gymId: string;
  name: string;
}

/**
 * Types of gym images
 */
export enum GymImageType {
  LOGO = 'LOGO',
  COVER = 'COVER',
  GALLERY = 'GALLERY'
}

/**
 * Images of the gym for the gallery
 */
export interface GymImage {
  id: string;
  gymId: string;
  url: string;
  caption?: string;
  order: number;
  imageType: GymImageType;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Membership plan offered by a gym
 */
export interface GymPlan {
  id: string;
  gymId: string;
  name: string;
  description?: string;
  benefits: string[];
  price: number;
  durationDays: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Member's subscription to a specific gym plan
 */
export interface GymSubscription {
  id: string;
  planId: string;
  memberProfileId: string;
  providerSubscriptionId?: string;
  startDate: Date;
  currentPeriodEnd?: Date;
  nextBillingAt?: Date;
  status: SubscriptionStatus;
  createdAt: Date;
  updatedAt: Date;
}

// =====================================
// Payment Types
// =====================================

/**
 * Payment transaction record
 */
export interface Payment {
  id: string;
  userId?: string;
  gymId?: string;
  planScope: PlanScope;
  gymSubscriptionId?: string;
  platformSubscriptionId?: string;
  amount: number;
  currency: string;
  providerOrderId: string;
  providerPaymentId?: string;
  providerSignature?: string;
  metadata?: any; // JSON type
  status: PaymentStatus;
  createdAt: Date;
  updatedAt: Date;
}


// =====================================
// Exercise & Fitness Types
// =====================================

/**
 * Exercise definition - represents a specific workout activity
 */
export interface Exercise {
  id: string;
  slug: string;
  name: string;
  description?: string;
  difficulty: Difficulty;
  primaryMuscleGroupId: string;
  recommendedReps?: number;
  recommendedSets?: number;
  restPeriodSeconds?: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Muscle group categorization
 */
export interface MuscleGroup {
  id: string;
  name: string;
  description?: string;
}

/**
 * Junction table connecting exercises to muscle groups
 */
export interface ExerciseMuscleGroup {
  exerciseId: string;
  muscleGroupId: string;
  isPrimary: boolean;
}

/**
 * Exercise equipment categories
 */
export interface Equipment {
  id: string;
  name: string;
  description?: string;
}

/**
 * Junction table connecting exercises to required equipment
 */
export interface ExerciseEquipment {
  exerciseId: string;
  equipmentId: string;
}

/**
 * Step-by-step instructions for exercises
 */
export interface ExerciseInstruction {
  id: string;
  exerciseId: string;
  stepNumber: number;
  title?: string;
  content: string;
  mediaId?: string;
}

/**
 * Images and videos illustrating exercises
 */
export interface ExerciseMedia {
  id: string;
  exerciseId: string;
  type: MediaType;
  url: string;
  caption?: string;
  order: number;
}

/**
 * Tags for categorizing exercises
 */
export interface Tag {
  id: string;
  name: string;
}

/**
 * Junction table connecting exercises to tags
 */
export interface ExerciseTag {
  exerciseId: string;
  tagId: string;
}

// =====================================
// Measurement Types
// =====================================

/**
 * Defines each metric that a member can record (e.g. Weight, Body Fat)
 */
export interface MeasurementType {
  id: string;
  code: string;
  name: string;
  unit: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type MemberType = {
  id: number;
  name: string;
  email: string;
  plan: string;
  status: string;
  joinDate: string;
  lastCheckIn: string;
};

/**
 * One row per member, per timestamp, per metric
 */
export interface Measurement {
  id: string;
  memberProfileId: string;
  typeId: string;
  value: number; // Decimal type from Prisma
  unit?: string;
  recordedAt: Date;
  note?: string;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// =====================================
// Diet & Nutrition Types
// =====================================

/**
 * Member's nutrition plan
 */
export interface DietPlan {
  id: string;
  memberProfileId: string;
  name: string;
  description?: string;
  category: DietPlanCategory;
  startDate?: Date;
  endDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Individual meal within a diet plan
 */
export interface DietMeal {
  id: string;
  dietPlanId: string;
  name: string;
  scheduledTime?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Food item definition with nutritional information
 */
export interface FoodItem {
  id: string;
  name: string;
  servingSize?: number;
  servingUnit?: string;
  calories?: number;
  protein?: number;
  carbs?: number;
  fats?: number;
  fiber?: number;
  sugar?: number;
  sodium?: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Junction table connecting meals to food items with quantity
 */
export interface DietMealItem {
  dietMealId: string;
  foodItemId: string;
  quantity: number;
  unit: string;
}

// =====================================
// Workout Routine Types
// =====================================

/**
 * Workout plan with exercises
 */
export interface WorkoutRoutine {
  memberProfileId: string;
  routineId: string;
  title: string;
  slug: string;
  description?: string;
  status: RoutineStatus;
  version: number;
  itemCount: number;
  createdAt: Date;
  updatedAt: Date;
  gymId?: string;
}

/**
 * Individual exercise item within a workout routine
 */
export interface WorkoutRoutineItem {
  memberProfileId: string;
  routineId: string;
  sequence: number;
  exerciseId: string;
  sets?: number;
  reps?: number;
  restSeconds?: number;
  supersetGroupId?: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
  workoutRoutineMemberProfileId?: string;
  workoutRoutineRoutineId?: string;
}

// =====================================
// Class & Attendance Types
// =====================================

/**
 * Group fitness class at a gym
 */
export interface Class {
  id: string;
  gymId: string;
  title: string;
  description?: string;
  staffProfileId?: string;
  startTime: Date;
  endTime: Date;
  capacity?: number;
  status: ClassStatus;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Member registration for a class
 */
export interface ClassRegistration {
  classId: string;
  userId: string;
  status: RegistrationStatus;
  checkInAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Gym attendance record
 */
export interface Attendance {
  id: string;
  userId: string;
  gymId: string;
  classId?: string;
  userId_classId?: string;
  checkInAt: Date;
  checkOutAt?: Date;
  source: AttendanceSource;
  createdAt: Date;
  updatedAt: Date;
  staffProfileId?: string;
}

// =====================================
// Extended Types with Relations
// =====================================

/**
 * User with all related profiles and data
 */
export interface UserWithProfiles extends User {
  adminProfile?: AdminProfile;
  memberProfile?: MemberProfile;
  staffProfile?: StaffProfile;
  userRoles?: UserRole[];
  notifications?: Notification[];
}

/**
 * Utility type for transforming raw gym data to public gym data
 */
export type GymTransformed = Omit<GymRaw, 'amenitiesJson'> & {
  amenities: string[];
};

/**
 * Gym with related data
 */
export interface GymWithDetails extends Gym {
  creator?: AdminProfile;
  admins?: AdminProfile[];
  images?: GymImage[];
  plans?: GymPlan[];
  classes?: Class[];
}

/**
 * Exercise with all related data
 */
export interface ExerciseWithDetails extends Exercise {
  primaryMuscleGroup?: MuscleGroup;
  muscleGroups?: ExerciseMuscleGroup[];
  equipment?: ExerciseEquipment[];
  instructions?: ExerciseInstruction[];
  media?: ExerciseMedia[];
  tags?: ExerciseTag[];
}

/**
 * Workout routine with exercises
 */
export interface WorkoutRoutineWithItems extends WorkoutRoutine {
  items?: WorkoutRoutineItem[];
  memberProfile?: MemberProfile;
  gym?: Gym;
}

/**
 * Diet plan with meals and items
 */
export interface DietPlanWithMeals extends DietPlan {
  meals?: DietMeal[];
  memberProfile?: MemberProfile;
}

/**
 * Class with registrations and instructor
 */
export interface ClassWithDetails extends Class {
  gym?: Gym;
  staffProfile?: StaffProfile;
  registrations?: ClassRegistration[];
}



// =====================================
// API Response Types
// =====================================

/**
 * Standard API response wrapper
 */
export interface ApiResponse<T> {
  [x: string]: any;
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

/**
 * Paginated response type
 */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

/**
 * Filter and sort options for list queries
 */
export interface QueryOptions {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  search?: string;
  filters?: Record<string, any>;
}
