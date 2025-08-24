"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { GymStatus } from "@prisma/client";
import { api } from "@/trpc";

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
}

export function useGymAccess({ 
  gymId, 
  redirectOnDenied = true,
  onAccessDenied 
}: UseGymAccessOptions) {
  const [state, setState] = useState<GymAccessState>({
    isLoading: true,
    hasAccess: false,
  });
  
  const router = useRouter();

  // Use the tRPC client to fetch gym data
  const { data: gymData, error: gymError, isLoading } = api.gym.byId.getGymById.useQuery(
    { id: gymId },
    {
      enabled: !!gymId,
      retry: false,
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
      console.error("Error checking gym access:", gymError);
      setState({
        isLoading: false,
        hasAccess: false,
        error: gymError.message || "Failed to fetch gym information",
      });
      
      if (redirectOnDenied) {
        router.push(`/gym/pending?gymId=${gymId}&error=check_failed`);
      }
      return;
    }

    if (gymData?.success && gymData.data) {
      const gym = gymData.data;
      const hasAccess = gym.status === GymStatus.ACTIVE;
      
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
        
        if (redirectOnDenied) {
          let redirectPath = '/gym/pending';
          
          switch (gym.status) {
            case GymStatus.PENDING_APPROVAL:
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
      
      if (redirectOnDenied) {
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