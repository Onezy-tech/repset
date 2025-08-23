"use client";

import { useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { api } from "@/trpc/provider";
import { shouldProtectRoute, getProfileRedirectUrl, extractGymIdFromPath } from "@/lib/member/route-protection";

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
}

/**
 * Hook for managing profile completion checks and redirects
 * Provides a clean interface for components to handle profile completion
 */
export function useProfileCompletion({ 
  gymId, 
  enabled = true, 
  onRedirect 
}: UseProfileCompletionProps = {}): UseProfileCompletionReturn {
  const router = useRouter();
  const pathname = usePathname();
  
  // Auto-detect gymId from pathname if not provided
  const detectedGymId = gymId || extractGymIdFromPath(pathname);
  
  const { data: completionData, isLoading, error } = api.memberProfile.checkProfileCompletion.useQuery(
    undefined,
    {
      enabled,
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );

  const handleRedirect = useCallback((url: string) => {
    if (onRedirect) {
      onRedirect(url);
    } else {
      console.log("Profile incomplete, redirecting to:", url);
      router.push(url);
    }
  }, [router, onRedirect]);

  useEffect(() => {
    // Don't redirect if disabled, loading, or error occurred
    if (!enabled || isLoading || error) return;
    
    // Don't redirect if route shouldn't be protected
    if (!shouldProtectRoute(pathname)) return;
    
    // Check if profile is incomplete and redirect
    if (completionData?.data && !completionData.data.isComplete) {
      const redirectUrl = getProfileRedirectUrl(detectedGymId !== null ? detectedGymId : undefined);
      handleRedirect(redirectUrl);
    }
  }, [completionData, isLoading, error, pathname, detectedGymId, enabled, handleRedirect]);

  const isComplete = completionData?.data?.isComplete ?? false;
  const shouldRedirect = completionData?.data && 
    !completionData.data.isComplete && 
    shouldProtectRoute(pathname);

  return {
    isLoading,
    isComplete,
    shouldRedirect: !!shouldRedirect,
    completionPercentage: 0, // TODO: Add this to API response
    missingFields: [] // TODO: Add this to API response
  };
}