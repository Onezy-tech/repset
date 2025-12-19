"use client";

import { api } from "@/trpc";
import { GymStatus } from "@/types/prisma-enums";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface GymAccessState {
  isLoading: boolean;
  hasAccess: boolean;
  gymStatus?: GymStatus;
  gymName?: string;
  error?: string;
}

interface UseGymAccessOptions {
  gymId: string;
  redirectOnDenied?: boolean;
  onAccessDenied?: (status: GymStatus, gymName?: string) => void;
  // New option to prevent redirections for workout pages
  preventRedirection?: boolean;
}

export function useGymAccess({
  gymId,
  redirectOnDenied = true,
  onAccessDenied,
  preventRedirection = false
}: UseGymAccessOptions) {
  const [state, setState] = useState<GymAccessState>({
    isLoading: true,
    hasAccess: false,
  });

  const router = useRouter();

  // Use the tRPC client to fetch gym data with timeout handling
  const { data: gymData, error: gymError, isLoading } = api.gym.byId.getGymById.useQuery(
    { id: gymId },
    {
      enabled: !!gymId,
      retry: false,
      staleTime: 2 * 60 * 1000, // 2 minutes
      cacheTime: 5 * 60 * 1000, // 5 minutes
    }
  );

  useEffect(() => {
    if (!gymId) {
      setState({
        isLoading: false,
        hasAccess: false,
        error: "No gym ID provided",
      });
      return;
    }

    if (isLoading) {
      setState(prev => ({ ...prev, isLoading: true }));
      return;
    }

    if (gymError) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error checking gym access:", gymError);

      // Provide user-friendly error messages for timeouts
      let errorMessage = gymError.message || "Failed to fetch gym information";
      if (gymError.message?.includes('timeout') || gymError.message?.includes('timed out')) {
        errorMessage = "Connection timeout. Please check your internet connection and try again.";
      }

      setState({
        isLoading: false,
        hasAccess: false,
        error: errorMessage,
      });

      // Only redirect if not prevented (for workout pages with inline error handling)
      if (redirectOnDenied && !preventRedirection) {
        const errorType = gymError.message?.includes('timeout') ? 'timeout' : 'check_failed';
        router.push(`/gym/pending?gymId=${gymId}&error=${errorType}`);
      }
      return;
    }

    if (gymData?.success && gymData.data) {
      const gym = gymData.data;
      const hasAccess = gym.status === GymStatus.ACTIVE || gym.status === GymStatus.ON_TRIAL;

      setState({
        isLoading: false,
        hasAccess,
        gymStatus: gym.status,
        gymName: gym.name,
      });

      // Handle access denied
      if (!hasAccess) {
        if (onAccessDenied) {
          onAccessDenied(gym.status, gym.name);
        }

        // Only redirect if not prevented (for workout pages with inline error handling)
        if (redirectOnDenied && !preventRedirection) {
          let redirectPath = '/gym/pending';

          switch (gym.status) {
            case GymStatus.PENDING:
              redirectPath = '/gym/pending';
              break;
            case GymStatus.ON_TRIAL:
              // ON_TRIAL gyms should have access, this case shouldn't be reached
              redirectPath = '/gym/pending';
              break;
            case GymStatus.SUSPENDED:
              redirectPath = '/gym/suspended';
              break;
            case GymStatus.CLOSED:
              redirectPath = '/gym/closed';
              break;
          }

          const url = new URL(redirectPath, window.location.origin);
          url.searchParams.set('gymId', gymId);
          url.searchParams.set('gymName', gym.name);

          router.push(url.toString());
        }
      }
    } else {
      setState({
        isLoading: false,
        hasAccess: false,
        error: "Invalid response format",
      });

      // Only redirect if not prevented (for workout pages with inline error handling)
      if (redirectOnDenied && !preventRedirection) {
        router.push(`/gym/pending?gymId=${gymId}&error=invalid_response`);
      }
    }
  }, [gymId, gymData, gymError, isLoading, redirectOnDenied, onAccessDenied, router]);

  return state;
}

// Hook for components that need to show gym status without redirecting
export function useGymStatus(gymId: string) {
  return useGymAccess({
    gymId,
    redirectOnDenied: false
  });
}
