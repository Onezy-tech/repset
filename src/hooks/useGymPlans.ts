import { api } from "@/trpc/provider";
import { useMemo, useEffect, useRef } from "react";

export interface GymPlan {
  id: string;
  name: string;
  price: number;
  durationDays: number;
  description: string;
  benefits: string[];
  activeSubscriptions: number;
  totalRevenue: number;
  createdAt: string;
  isPopular: boolean;
}

export function useGymPlans(gymId: string, sortBy: string = 'popular') {
  const abortControllerRef = useRef<AbortController | null>(null);
  
  // Create abort controller for cleanup
  useEffect(() => {
    abortControllerRef.current = new AbortController();
    
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [gymId, sortBy]);
  
  const query = api.gym.plans.getAll.useQuery(gymId, {
    enabled: !!gymId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 20 * 60 * 1000, // 20 minutes - plans change less frequently
    
    // Performance optimizations
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchOnMount: true,
    
    // Retry configuration
    retry: (failureCount, error) => {
      // Don't retry on 4xx errors (client errors)
      const httpStatus = error?.data?.httpStatus;
      if (httpStatus && httpStatus >= 400 && httpStatus < 500) {
        return false;
      }
      // Retry up to 3 times for other errors
      return failureCount < 3;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    
    // Background refetching for real-time updates
    refetchInterval: 10 * 60 * 1000, // Refetch every 10 minutes - plans change less frequently
    refetchIntervalInBackground: false, // Don't refetch when tab is not active
    
    // Network mode for better offline handling
    networkMode: 'online',
    
    // Optimize for performance
    notifyOnChangeProps: ['data', 'error', 'isLoading'],
  });

  const sortedPlans = useMemo(() => {
    if (!query.data?.plans) return [];
    
    const plans = [...query.data.plans];
    
    return plans.sort((a, b) => {
      switch (sortBy) {
        case 'popular':
          return b.activeSubscriptions - a.activeSubscriptions;
        case 'price-low':
          return a.price - b.price;
        case 'price-high':
          return b.price - a.price;
        case 'duration':
          return a.durationDays - b.durationDays;
        case 'revenue':
          return b.totalRevenue - a.totalRevenue;
        default:
          return 0;
      }
    });
  }, [query.data?.plans, sortBy]);

  return {
    ...query,
    data: sortedPlans,
  };
}
