"use client";

import { api } from "@/trpc";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface GymRegistrationAccessState {
  isLoading: boolean;
  canAccess: boolean;
  redirectPath?: string;
  reason?: string;
  isAuthenticated: boolean;
  scenario:
  | "loading"
  | "unauthenticated" // ✅ Allow access (guest user)
  | "no_gym_no_subscription" // ✅ Allow access
  | "one_gym_no_subscription" // ❌ Redirect to pending
  | "has_gym_has_subscription_under_limit" // ✅ Allow access  
  | "has_gym_has_subscription_at_limit" // ❌ Redirect to select
  | "error";
}

/**
 * Comprehensive access control for gym registration page
 * 
 * Business Rules:
 * 1. No gym + No subscription → ALLOW (free trial scenario)
 * 2. One gym + No subscription → REDIRECT to pending page
 * 3. Has gym + Has subscription + Under limit → ALLOW
 * 4. Has gym + Has subscription + At limit → REDIRECT to /select
 */
export function useGymRegistrationAccess() {
  const [state, setState] = useState<GymRegistrationAccessState>({
    isLoading: true,
    canAccess: false,
    isAuthenticated: false,
    scenario: "loading"
  });

  const router = useRouter();
  const { isSignedIn, isLoaded } = useUser();

  // Only fetch data if user is authenticated
  const shouldFetchData = isLoaded && isSignedIn;

  // Get user's gyms (only if authenticated)
  const {
    data: userGymsData,
    error: gymsError,
    isLoading: gymsLoading
  } = api.gym.my.getMyGyms.useQuery(undefined, {
    enabled: shouldFetchData,
    retry: 2,
    staleTime: 2 * 60 * 1000, // 2 minutes
    cacheTime: 5 * 60 * 1000, // 5 minutes
  });

  // Get platform subscription (only if authenticated)
  const {
    data: subscriptionData,
    error: subscriptionError,
    isLoading: subscriptionLoading
  } = api.platform.subscription.getMy.useQuery(undefined, {
    enabled: shouldFetchData,
    retry: 2,
    staleTime: 2 * 60 * 1000,
    cacheTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    // Wait for Clerk to load
    if (!isLoaded) {
      setState(prev => ({ ...prev, isLoading: true, scenario: "loading" }));
      return;
    }

    // If user is not authenticated, allow access (they can register as guest)
    if (!isSignedIn) {
      setState({
        isLoading: false,
        canAccess: true,
        isAuthenticated: false,
        scenario: "unauthenticated",
        reason: "You can register your gym. You'll be asked to sign in when submitting the form."
      });
      return;
    }

    // User is authenticated, check if still loading data
    if (gymsLoading || subscriptionLoading) {
      setState(prev => ({ ...prev, isLoading: true, isAuthenticated: true, scenario: "loading" }));
      return;
    }

    // Handle errors for authenticated users
    if (gymsError || subscriptionError) {
      console.error("Error loading gym registration data:", { gymsError, subscriptionError });
      setState({
        isLoading: false,
        canAccess: false,
        isAuthenticated: true,
        scenario: "error",
        reason: "Unable to verify your access permissions. Please try again.",
        redirectPath: "/gym/register/denied"
      });

      // Redirect on error to gym registration denied page
      const params = new URLSearchParams({
        reason: "error",
        message: "Unable to verify registration eligibility",
      });
      router.push(`/gym/register/denied?${params.toString()}`);
      return;
    }

    // Extract data
    const userGyms = userGymsData?.success ? (userGymsData.data || []) : [];
    const subscription = subscriptionData?.success ? subscriptionData.data : null;
    const gymCount = userGyms.length;

    console.log("🎯 Gym Registration Access Check:", {
      gymCount,
      hasSubscription: !!subscription,
      subscriptionStatus: subscription?.status,
      gymLimit: subscription?.plan?.gymLimit,
      userGyms: userGyms.map((g: { id: any; name: any; status: any; }) => ({ id: g.id, name: g.name, status: g.status }))
    });

    // SCENARIO 1: No gym + No subscription → ALLOW (Free trial)
    if (gymCount === 0 && !subscription) {
      setState({
        isLoading: false,
        canAccess: true,
        isAuthenticated: true,
        scenario: "no_gym_no_subscription",
        reason: "Welcome! You can register your first gym and start your free trial."
      });
      return;
    }

    // SCENARIO 2: One gym + No subscription → REDIRECT to /redirect
    if (gymCount > 0 && !subscription) {
      setState({
        isLoading: false,
        canAccess: false,
        isAuthenticated: true,
        scenario: "one_gym_no_subscription",
        reason: "You have already registered a gym. Please subscribe to a plan to manage it or register additional gyms.",
        redirectPath: "/gym/register/denied"
      });

      // Redirect to gym registration denied page with appropriate parameters
      const params = new URLSearchParams({
        reason: "no_subscription",
        message: "You need an active subscription to register additional gyms",
        currentCount: String(gymCount),
        limit: "0",
      });

      // Include the first gym's ID for the subscription plans redirect
      console.log("🔍 Debug userGyms:", userGyms);
      console.log("🔍 Debug first gym:", userGyms[0]);

      if (userGyms.length > 0 && userGyms[0]?.id) {
        console.log("✅ Adding gymId to params:", userGyms[0].id);
        params.set("gymId", userGyms[0].id);
      } else {
        console.log("❌ No gymId found in userGyms");
      }

      console.log("🔍 Final params:", params.toString());

      router.push(`/gym/register/denied?${params.toString()}`);
      return;
    }

    // SCENARIO 3 & 4: Has gym + Has subscription
    if (gymCount > 0 && subscription) {
      const gymLimit = subscription.plan?.gymLimit || 0;
      const isUnlimited = gymLimit === -1;
      const isUnderLimit = isUnlimited || gymCount < gymLimit;

      if (isUnderLimit) {
        // SCENARIO 3: Under limit → ALLOW
        setState({
          isLoading: false,
          canAccess: true,
          isAuthenticated: true,
          scenario: "has_gym_has_subscription_under_limit",
          reason: `You can register additional gyms. Current: ${gymCount}${isUnlimited ? '/unlimited' : `/${gymLimit}`} gyms on your ${subscription.plan?.name || 'current'} plan.`
        });
        return;
      } else {
        // SCENARIO 4: At limit → REDIRECT to /redirect
        setState({
          isLoading: false,
          canAccess: false,
          isAuthenticated: true,
          scenario: "has_gym_has_subscription_at_limit",
          reason: `You have reached your gym limit (${gymCount}/${gymLimit}) on your ${subscription.plan?.name || 'current'} plan. Please select an existing gym or upgrade your plan.`,
          redirectPath: "/gym/register/denied"
        });

        // Redirect to gym registration denied page with gym limit exceeded parameters
        const params = new URLSearchParams({
          reason: "gym_limit_exceeded",
          message: `You have reached your gym limit of ${gymLimit}`,
          currentCount: String(gymCount),
          limit: String(gymLimit),
        });

        if (subscription.plan?.name) {
          params.set("planName", subscription.plan.name);
        }

        router.push(`/gym/register/denied?${params.toString()}`);
        return;
      }
    }

    // FALLBACK: Should not reach here, but handle edge case
    setState({
      isLoading: false,
      canAccess: false,
      isAuthenticated: true,
      scenario: "error",
      reason: "Unable to determine your access permissions.",
      redirectPath: "/gym/register/denied"
    });

    const params = new URLSearchParams({
      reason: "error",
      message: "Unable to determine access permissions",
    });
    router.push(`/gym/register/denied?${params.toString()}`);

  }, [isLoaded, isSignedIn, userGymsData, subscriptionData, gymsError, subscriptionError, gymsLoading, subscriptionLoading, router]);

  return state;
}

/**
 * Hook for components that need to check access without redirecting
 */
export function useGymRegistrationAccessStatus() {
  const access = useGymRegistrationAccess();

  return {
    ...access,
    // Override redirect behavior for status-only checks
    redirectPath: undefined
  };
}
