import { z } from 'zod';

// Subscription Status Enum
export type SubscriptionStatus = 'PENDING' | 'ACTIVE' | 'INACTIVE' | 'PAUSED' | 'SUSPENDED' | 'CANCELLED' | 'EXPIRED';

// Zod schema for subscription status validation
export const subscriptionStatusSchema = z.enum(['PENDING', 'ACTIVE', 'INACTIVE', 'PAUSED', 'SUSPENDED', 'CANCELLED', 'EXPIRED']);

// Core subscription data interfaces
export interface GymPlanDetails {
  id: string;
  name: string;
  price: number;
  durationDays: number;
  benefits: string[];
}

export interface GymDetails {
  id: string;
  name: string;
  slug: string;
  amenitiesJson: any;
}

export interface GymSubscriptionWithDetails {
  id: string;
  status: SubscriptionStatus;
  startDate: Date;
  currentPeriodEnd: Date | null;
  nextBillingAt: Date | null;
  pausedAt?: Date | null;
  pauseReason?: string | null;
  pauseEndDate?: Date | null;
  plan: GymPlanDetails;
  gym: GymDetails;
}

// Zod validation schemas for tRPC input/output
export const gymPlanDetailsSchema = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number(),
  durationDays: z.number(),
  benefits: z.array(z.string()),
});

export const gymDetailsSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  amenitiesJson: z.any(),
});

export const gymSubscriptionWithDetailsSchema = z.object({
  id: z.string(),
  status: subscriptionStatusSchema,
  startDate: z.date(),
  currentPeriodEnd: z.date().nullable(),
  nextBillingAt: z.date().nullable(),
  pausedAt: z.date().nullable().optional(),
  pauseReason: z.string().nullable().optional(),
  pauseEndDate: z.date().nullable().optional(),
  plan: gymPlanDetailsSchema,
  gym: gymDetailsSchema,
});

// Utility types for subscription progress and status
export interface SubscriptionProgress {
  daysRemaining: number;
  progressPercentage: number;
  isNearExpiry: boolean; // within 7 days
  isExpired: boolean;
}

export interface SubscriptionActions {
  canRenew: boolean;
  canCancel: boolean;
  canReactivate: boolean;
  showPaymentHistory: boolean;
}

// Zod schemas for utility types
export const subscriptionProgressSchema = z.object({
  daysRemaining: z.number(),
  progressPercentage: z.number().min(0).max(100),
  isNearExpiry: z.boolean(),
  isExpired: z.boolean(),
});

export const subscriptionActionsSchema = z.object({
  canRenew: z.boolean(),
  canCancel: z.boolean(),
  canReactivate: z.boolean(),
  showPaymentHistory: z.boolean(),
});

// Gym amenity types
export interface GymAmenity {
  name: string;
  icon?: string;
  category?: string;
}

export const gymAmenitySchema = z.object({
  name: z.string(),
  icon: z.string().optional(),
  category: z.string().optional(),
});

// tRPC input schemas
export const getCurrentSubscriptionInputSchema = z.object({
  gymId: z.string(),
});

export const getSubscriptionHistoryInputSchema = z.object({
  gymId: z.string(),
  limit: z.number().optional().default(10),
});

export const cancelSubscriptionInputSchema = z.object({
  gymId: z.string(),
  reason: z.string(),
  feedback: z.string().optional(),
});

// tRPC output schemas
export const getCurrentSubscriptionOutputSchema = gymSubscriptionWithDetailsSchema.nullable();
export const getSubscriptionHistoryOutputSchema = z.array(gymSubscriptionWithDetailsSchema);

// Type exports for tRPC router definitions
export type GetCurrentSubscriptionInput = z.infer<typeof getCurrentSubscriptionInputSchema>;
export type GetCurrentSubscriptionOutput = z.infer<typeof getCurrentSubscriptionOutputSchema>;
export type GetSubscriptionHistoryInput = z.infer<typeof getSubscriptionHistoryInputSchema>;
export type GetSubscriptionHistoryOutput = z.infer<typeof getSubscriptionHistoryOutputSchema>;
export type CancelSubscriptionInput = z.infer<typeof cancelSubscriptionInputSchema>;

// Utility function types for subscription calculations
export interface SubscriptionCalculations {
  calculateDaysRemaining: (subscription: GymSubscriptionWithDetails) => number;
  calculateProgress: (subscription: GymSubscriptionWithDetails) => number;
  isNearExpiry: (subscription: GymSubscriptionWithDetails) => boolean;
  isExpired: (subscription: GymSubscriptionWithDetails) => boolean;
  getSubscriptionActions: (subscription: GymSubscriptionWithDetails) => SubscriptionActions;
}

// Status-specific utility types for requirements 6.1-6.5
export interface StatusSpecificDisplay {
  PENDING: {
    showPaymentOptions: true;
    showPendingExplanation: true;
    primaryAction: 'pay';
  };
  ACTIVE: {
    showFullDetails: true;
    showManagementOptions: true;
    primaryAction: 'manage';
  };
  INACTIVE: {
    showReactivationOptions: true;
    showInactiveExplanation: true;
    primaryAction: 'reactivate';
  };
  PAUSED: {
    showPausedBanner: true;
    showPauseReason: true;
    showContactSupport: true;
    primaryAction: 'contact';
  };
  SUSPENDED: {
    showSuspensionReason: true;
    showContactSupport: true;
    primaryAction: 'contact';
  };
  EXPIRED: {
    emphasizeRenewal: true;
    showExpiredDate: true;
    primaryAction: 'renew';
  };
  CANCELLED: {
    showCancellationDate: true;
    showRestartOptions: true;
    primaryAction: 'restart';
  };
}

// Error handling types
export interface SubscriptionError {
  type: 'NETWORK' | 'AUTH' | 'NOT_FOUND' | 'TIMEOUT' | 'UNKNOWN';
  message: string;
  retryable: boolean;
}

export const subscriptionErrorSchema = z.object({
  type: z.enum(['NETWORK', 'AUTH', 'NOT_FOUND', 'TIMEOUT', 'UNKNOWN']),
  message: z.string(),
  retryable: z.boolean(),
});
