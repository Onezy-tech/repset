import { PlatformPlan } from '@/types/types';

/**
 * UI-specific plan type that extends the base PlatformPlan with computed display fields
 */
export interface UiPlan extends Omit<PlatformPlan, 'description' | 'price' | 'createdAt' | 'updatedAt' | 'razorpayPlanId'> {
    // Override description to be required
    description: string;

    // Override price to be a number for easier UI handling
    price: number;

    // Make timestamps optional for UI usage
    createdAt?: Date | string;
    updatedAt?: Date | string;

    // Override razorpayPlanId to handle null values
    razorpayPlanId: string | null;

    // Computed display fields
    priceNumber: number;
    priceLabel: string;
    durationLabel: string;
    trialDurationLabel: string;
    gymLimitLabel: string;

    // Status fields
    statusRaw: 'ACTIVE' | 'INACTIVE';
    statusUi: 'active' | 'inactive';

    // Subscription and revenue data
    subscriptions: number;
    revenueLabel: string;

    // Additional UI fields
    isPopular?: boolean;
    activeSubscriptions?: number;
    totalRevenue?: number;
    tier?: number;
    
    // Platform plan features (relational)
    platformPlanFeatures?: string[];
}

/**
 * Props interface for plan modals
 */
export interface PlanModalProps {
    isOpen: boolean;
    onClose: () => void;
    onDataChange?: () => void;
}

/**
 * Props interface for edit plan modal
 */
export interface EditPlanModalProps extends PlanModalProps {
    plan: UiPlan | null;
}

/**
 * Props interface for plan detail modal
 */
export interface PlanDetailModalProps extends PlanModalProps {
    plan: UiPlan | null;
}
