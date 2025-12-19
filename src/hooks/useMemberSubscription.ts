import { api } from "@/trpc/provider";
import type { GymSubscriptionWithDetails } from "@/types/subscription";

/**
 * Hook for fetching member's subscription for a specific gym
 */
export const useMemberSubscription = (gymId: string) => {
  const query = api.memberProfile.subscription.getCurrentSubscription.useQuery(
    { gymId },
    {
      enabled: !!gymId,
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      retry: 2,
      refetchOnWindowFocus: false,
    }
  );

  return {
    subscription: query.data?.data as GymSubscriptionWithDetails | null | undefined,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};

/**
 * Hook for fetching all member subscriptions
 */
export const useAllMemberSubscriptions = () => {
  const query = api.memberProfile.subscription.getAllSubscriptions.useQuery(
    undefined,
    {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      retry: 2,
      refetchOnWindowFocus: false,
    }
  );

  return {
    subscriptions: query.data?.data as GymSubscriptionWithDetails[] | undefined,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};
