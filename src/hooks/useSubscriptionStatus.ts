"use client";

import { api } from "@/trpc";
import { useMemo } from "react";

interface UseSubscriptionStatusOptions {
    enabled?: boolean;
}

export function useSubscriptionStatus(options: UseSubscriptionStatusOptions = {}) {
    const { enabled = true } = options;

    const { data: subscriptionData, isLoading } = api.platform.subscription.getMy.useQuery(undefined, {
        enabled
    });
    const { data: multiGymData } = api.platform.subscription.getMultiGymStatus.useQuery(undefined, {
        enabled
    });

    const status = useMemo(() => {
        const subscription = multiGymData?.data?.subscription;

        if (!subscription) {
            return {
                hasSubscription: false,
                trialStatus: null,
                trialRemainingDays: 0,
                isTrialExpiring: false,
                isTrialExpired: false,
                badgeText: null,
                badgeVariant: null as "default" | "secondary" | "destructive" | null,
                urgencyLevel: "none" as "none" | "low" | "medium" | "high"
            };
        }

        // Calculate trial remaining days
        const trialEndDate = subscription.trialEndDate ? new Date(subscription.trialEndDate) : null;
        const today = new Date();
        const trialRemainingDays = trialEndDate ?
            Math.max(0, Math.ceil((trialEndDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))) : 0;

        const isTrialExpiring = subscription.trialStatus === "ACTIVE" && trialRemainingDays <= 3 && trialRemainingDays > 0;
        const isTrialExpired = subscription.trialStatus === "EXPIRED";

        // Determine badge text and variant
        let badgeText = null;
        let badgeVariant: "default" | "secondary" | "destructive" | null = null;
        let urgencyLevel: "none" | "low" | "medium" | "high" = "none";

        if (isTrialExpired) {
            badgeText = "Expired";
            badgeVariant = "destructive";
            urgencyLevel = "high";
        } else if (isTrialExpiring) {
            badgeText = trialRemainingDays === 1 ? "1 day" : `${trialRemainingDays} days`;
            badgeVariant = "destructive";
            urgencyLevel = trialRemainingDays === 1 ? "high" : "medium";
        } else if (subscription.trialStatus === "ACTIVE") {
            badgeText = "Trial";
            badgeVariant = "secondary";
            urgencyLevel = "low";
        } else if (subscription.status === "ACTIVE") {
            badgeText = "Pro";
            badgeVariant = "default";
            urgencyLevel = "none";
        }

        return {
            hasSubscription: true,
            trialStatus: subscription.trialStatus,
            trialRemainingDays,
            isTrialExpiring,
            isTrialExpired,
            badgeText,
            badgeVariant,
            urgencyLevel,
            subscription
        };
    }, [multiGymData]);

    return {
        ...status,
        isLoading
    };
}
