"use client";

import {
  extractGymIdFromPath,
  getProfileRedirectUrl,
  shouldProtectRoute,
} from "@/lib/member/route-protection";
import { api } from "@/trpc/provider";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";

interface UseProfileCompletionProps {
  gymId?: string;
  enabled?: boolean;
  onRedirect?: (url: string) => void;
}

interface UseProfileCompletionReturn {
  isLoading: boolean;
  isComplete: boolean;
  shouldRedirect: boolean;
  completionPercentage: number;
  missingFields: string[];
  refetch: () => void;
}

/**
 * Hook for managing profile completion checks and redirects
 * Provides a clean interface for components to handle profile completion
 */
export function useProfileCompletion({
  gymId,
  enabled = true,
  onRedirect,
}: UseProfileCompletionProps = {}): UseProfileCompletionReturn {
  const router = useRouter();
  const pathname = usePathname();

  // Auto-detect gymId from pathname if not provided
  const detectedGymId = gymId || extractGymIdFromPath(pathname || '');

  const {
    data: completionData,
    isLoading,
    error,
    refetch,
  } = api.memberProfile.checkProfileCompletion.useQuery(undefined, {
    enabled,
    retry: 1,
    refetchOnWindowFocus: true, // Refetch when user comes back to tab
    staleTime: 30 * 1000, // 30 seconds - much shorter cache
    cacheTime: 60 * 1000, // 1 minute cache time
  });

  const handleRedirect = useCallback(
    (url: string) => {
      if (onRedirect) {
        onRedirect(url);
      } else {
        console.log("Profile incomplete, redirecting to:", url);
        router.push(url);
      }
    },
    [router, onRedirect]
  );

  useEffect(() => {
    // Don't redirect if disabled, loading, or error occurred
    if (!enabled || isLoading || error) return;

    // Don't redirect if route shouldn't be protected
    if (!shouldProtectRoute(pathname || '')) return;

    // Check if profile is incomplete and redirect
    if (completionData?.data && !completionData.data.isComplete) {
      const redirectUrl = getProfileRedirectUrl(detectedGymId !== null ? detectedGymId : undefined);
      handleRedirect(redirectUrl);
    }
  }, [
    completionData,
    isLoading,
    error,
    pathname,
    detectedGymId,
    enabled,
    handleRedirect,
  ]);

  const isComplete = completionData?.data?.isComplete ?? false;
  const shouldRedirect = completionData?.data &&
    !completionData.data.isComplete &&
    shouldProtectRoute(pathname || '');

  const refreshCompletion = useCallback(() => {
    refetch();
  }, [refetch]);

  return {
    isLoading,
    isComplete,
    shouldRedirect: !!shouldRedirect,
    completionPercentage: completionData?.data?.completionPercentage ?? 0,
    missingFields: completionData?.data?.missingFields ?? [],
    refetch: refreshCompletion
  };
}