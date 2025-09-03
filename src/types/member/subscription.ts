/**
 * TypeScript interfaces for subscription data structure
 * Based on the design document and Prisma schema
 */

import { SubscriptionStatus } from "../types";

export interface GymSubscription {
  id: string;
  gymId: string;
  planId: string;
  status: SubscriptionStatus;
  startDate: string;
  currentPeriodEnd: string;
  nextBillingAt: string;
  plan: {
    name: string;
    price: number;
    currency: string;
    durationDays: number;
    features: string[];
  };
  gym: {
    name: string;
    slug: string;
  };
}

export interface SubscriptionCardProps {
  subscription?: GymSubscription;
  isLoading?: boolean;
  className?: string;
  gymId?: string; // Optional gymId for direct usage
}

export interface SubscriptionProgress {
  daysRemaining: number;
  totalDays: number;
  progressPercentage: number;
  isExpiringSoon: boolean; // Less than 7 days remaining
}