/**
 * Shared TypeScript interfaces and types for comprehensive gym management
 * These types extend the base types from src/types/types.ts with additional
 * properties needed for the enhanced gym management interface
 */

import {
  Class,
  Gym,
  GymImage,
  GymPlan,
  GymRole,

  GymSubscription,
  InviteStatus,
  MemberProfile,
  User,
  WorkingHour
} from "@/types/types";
import { GymStatus } from "@prisma/client";

// =====================================
// Enhanced Gym Management Types
// =====================================

/**
 * Enhanced gym interface with additional computed properties
 */
export interface EnhancedGym extends Gym {
  // Computed properties
  isCurrentlyOpen?: boolean;
  currentCapacity?: number;
  totalMembers?: number;
  activeStaff?: number;
  monthlyRevenue?: number;

  // Related data
  images?: GymImage[];
  plans?: GymPlan[];
  staff?: StaffMember[];
  members?: Member[];
  classes?: GymClass[];
  analytics?: GymAnalytics;
}

/**
 * Gym switcher item for dropdown display
 */
export interface GymSwitcherItem {
  id: string;
  name: string;
  thumbnail?: string;
  status: GymStatus;
  location: string;
  memberCount: number;
  isCurrentlyOpen: boolean;
}

/**
 * Enhanced staff member with additional UI properties
 * Matches the actual API response structure from getStaff service
 */
export interface StaffMember {
  id: string;
  staffProfileId?: string; // Add staff profile ID for enhanced profile lookup
  gymId: string;
  role: GymRole;
  roleDefinition?: string; // Optional since it can be undefined from API
  status: "active" | "inactive" | "pending" | "suspended";

  // User relationship (nested object from API)
  user: {
    id: string;
    name: string | null;
    email: string;
    imageUrl: string | null;
    createdAt: Date;
    updatedAt: Date;
  };

  // Staff properties that match API response structure
  department?: string | null;
  startDate?: Date | string; // Can be Date or string from API
  salary?: number | null;
  avatar?: string | null;
  certifications?: string[];
  workingHours?: string;
  lastActive?: Date | null;

  // Additional properties for UI compatibility (derived from user object)
  name?: string; // Derived from user.name

  // Invitation properties (for pending staff)
  invitationToken?: string | null;
  invitationId?: string | null;
  invitationStatus?: string | null;
  inviteStatus?: string | null;
  expiresAt?: Date | string | null;
  email?: string; // Derived from user.email
  phone?: string;
  joinedAt?: Date;
  payRate?: number;
  commission?: number;
  locations?: string[];
  twoFactorEnabled?: boolean;
  permissions?: string[];

  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Enhanced member with subscription and activity data
 */
export interface Member extends MemberProfile {
  user: User;
  subscription?: GymSubscription;
  plan?: GymPlan;
  joinDate: Date;
  status: "active" | "expired" | "suspended";
  avatar?: string;
  lastCheckIn?: Date;
  totalVisits: number;
  renewalDate?: Date;
  paymentStatus: "paid" | "pending" | "failed";
  monthlyVisits?: number;
  averageSessionDuration?: number;
}

/**
 * Enhanced gym class with instructor and enrollment data
 */
export interface GymClass extends Class {
  instructor?: StaffMember;
  enrolledCount: number;
  waitlistCount: number;
  attendanceRate: number;
  equipment?: string[];
  recurring?: {
    frequency: "daily" | "weekly" | "monthly";
    interval: number;
    endDate?: Date;
  };
}

/**
 * Invitation management interface
 */
export interface GymInvite {
  id: string;
  gymId: string;
  email: string;
  role: GymRole;
  status: InviteStatus;
  invitedBy: string;
  invitedByName: string;
  invitedAt: Date;
  expiresAt: Date;
  acceptedAt?: Date;
  declinedAt?: Date;
  remindersSent: number;
  lastReminderAt?: Date;
}

/**
 * Amenity with categorization and availability
 */
export interface GymAmenity {
  id: string;
  name: string;
  category: "Equipment" | "Facilities" | "Services" | "Convenience";
  isAvailable: boolean;
}

/**
 * Location data with accessibility information
 */
export interface GymLocationData {
  address: string;
  latitude?: number;
  longitude?: number;
  timezone: string;
}

/**
 * Analytics data structure
 */
export interface GymAnalytics {
  attendance: AttendanceAnalytics;
  revenue: RevenueAnalytics;
  membership: MembershipAnalytics;
  classes: ClassAnalytics;
  capacity: CapacityAnalytics;
}

/**
 * Attendance analytics
 */
export interface AttendanceAnalytics {
  totalCheckIns: number;
  dailyAverage: number;
  weeklyTrend: number[];
  monthlyTrend: number[];
  peakHours: { hour: number; count: number }[];
  busyDays: string[];
  currentOccupancy: number;
  capacityUtilization: number;
}

/**
 * Revenue analytics
 */
export interface RevenueAnalytics {
  totalRevenue: number;
  monthlyRevenue: number;
  yearlyRevenue: number;
  revenueByPlan: { planId: string; planName: string; revenue: number }[];
  paymentMethods: { method: string; count: number; amount: number }[];
  refunds: { total: number; amount: number };
  projectedRevenue: number;
}

/**
 * Membership analytics
 */
export interface MembershipAnalytics {
  totalMembers: number;
  activeMembers: number;
  newMembersThisMonth: number;
  churnRate: number;
  retentionRate: number;
  membersByPlan: { planId: string; planName: string; count: number }[];
  membershipGrowth: number[];
  averageLifetimeValue: number;
}

/**
 * Class analytics
 */
export interface ClassAnalytics {
  totalClasses: number;
  averageAttendance: number;
  popularClasses: { classId: string; className: string; attendance: number }[];
  instructorPerformance: {
    instructorId: string;
    instructorName: string;
    rating: number;
  }[];
  classUtilization: number;
  cancelationRate: number;
}

/**
 * Capacity analytics
 */
export interface CapacityAnalytics {
  maxCapacity: number;
  currentOccupancy: number;
  averageOccupancy: number;
  peakOccupancy: number;
  utilizationRate: number;
  waitingList: number;
}

// =====================================
// UI State Management Types
// =====================================

/**
 * Section navigation options
 */
export type GymSection =
  | "overview"
  | "info"
  | "gallery"
  | "schedule"
  | "staff"
  | "members"
  | "plans"
  | "analytics"
  | "classes"
  | "payments";

/**
 * Filter states for various components
 */
export interface FilterState {
  search: string;
  status?: string[];
  role?: string[];
  plan?: string[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

/**
 * Modal states for various operations
 */
export interface ModalState {
  isOpen: boolean;
  type?: "create" | "edit" | "delete" | "invite" | "view";
  data?: any;
}

/**
 * Loading states for async operations
 */
export interface LoadingState {
  isLoading: boolean;
  operation?: string;
  progress?: number;
}

/**
 * Error state for error handling
 */
export interface ErrorState {
  hasError: boolean;
  message?: string;
  code?: string;
  details?: any;
}

// =====================================
// Form Types
// =====================================

/**
 * Gym basic info form data
 */
export interface GymBasicInfoForm {
  name: string;
  description?: string;
  phone?: string;
  email?: string;
  website?: string;
  address: string;
  timezone: string;
}

/**
 * Working hours form data
 */
export interface WorkingHoursForm {
  workingHours: WorkingHour[];
}

/**
 * Staff invitation form data
 */
export interface StaffInviteForm {
  email: string;
  role: GymRole;
  roleDefinition?: string;
  department?: string;
  salary?: number;
  message?: string;
}

/**
 * Member invitation form data
 */
export interface MemberInviteForm {
  email: string;
  planId?: string;
  message?: string;
  sendWelcomeEmail: boolean;
}

/**
 * Class creation form data
 */
export interface ClassForm {
  title: string;
  description?: string;
  instructorId?: string;
  startTime: Date;
  endTime: Date;
  capacity?: number;
  equipment?: string[];
  recurring?: {
    frequency: "daily" | "weekly" | "monthly";
    interval: number;
    endDate?: Date;
  };
}

// =====================================
// API Response Types
// =====================================

/**
 * Paginated gym list response
 */
export interface PaginatedGymsResponse {
  gyms: GymSwitcherItem[];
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
 * Gym details response with all related data
 */
export interface GymDetailsResponse {
  gym: EnhancedGym;
  staff: StaffMember[];
  members: Member[];
  classes: GymClass[];
  invites: GymInvite[];
  analytics: GymAnalytics;
}

// =====================================
// Event Types
// =====================================

/**
 * Real-time event types for WebSocket updates
 */
export type GymEvent =
  | { type: "member_checkin"; data: { memberId: string; timestamp: Date } }
  | { type: "member_checkout"; data: { memberId: string; timestamp: Date } }
  | { type: "class_started"; data: { classId: string; timestamp: Date } }
  | { type: "class_ended"; data: { classId: string; timestamp: Date } }
  | { type: "staff_update"; data: { staffId: string; status: string } }
  | { type: "payment_received"; data: { paymentId: string; amount: number } }
  | { type: "invite_accepted"; data: { inviteId: string; userId: string } }
  | {
    type: "capacity_alert";
    data: { currentOccupancy: number; maxCapacity: number };
  };

// =====================================
// Utility Types
// =====================================

/**
 * Quick action types for context menus
 */
export type QuickActionType =
  | "edit_gym"
  | "invite_staff"
  | "invite_member"
  | "create_class"
  | "view_analytics"
  | "export_data"
  | "manage_plans"
  | "send_announcement"
  | "backup_data"
  | "gym_settings";

/**
 * Export format options
 */
export type ExportFormat = "pdf" | "csv" | "excel" | "json";

/**
 * Notification types for the gym management system
 */
export type NotificationType =
  | "info"
  | "success"
  | "warning"
  | "error"
  | "member_activity"
  | "payment_alert"
  | "capacity_warning"
  | "staff_update"
  | "system_maintenance";
