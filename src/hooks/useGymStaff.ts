import { GymRole } from "@/lib/prisma/generated/client";
import { api } from '@/trpc/provider';
import { useEffect, useRef } from 'react';
import { useDebouncedSearch } from './useDebouncedSearch';

export interface StaffFilters {
  searchTerm: string;
  filterRole: string;
}

export function useGymStaff(gymId: string, filters: StaffFilters) {
  const debouncedSearchTerm = useDebouncedSearch(filters.searchTerm, 300);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Create abort controller for cleanup
  useEffect(() => {
    abortControllerRef.current = new AbortController();

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [gymId, debouncedSearchTerm, filters.filterRole]);

  return api.gym.staff.getStaff.useQuery({
    gymId,
    search: debouncedSearchTerm || undefined,
    roles: filters.filterRole !== 'all' ? [filters.filterRole as GymRole] : undefined,
    sortBy: 'name',
    sortOrder: 'asc',
    limit: 50,
    offset: 0,
  }, {
    enabled: !!gymId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 15 * 60 * 1000, // 15 minutes - increased for better performance

    // Performance optimizations
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchOnMount: true,

    // Retry configuration - be more lenient with empty data
    retry: (failureCount, error) => {
      // Don't retry on 4xx errors (client errors)
      const httpStatus = error?.data?.httpStatus;
      if (httpStatus && httpStatus >= 400 && httpStatus < 500) {
        return false;
      }
      // Don't retry if it's just empty data
      if (error?.message?.includes('No staff found') || error?.message?.includes('empty')) {
        return false;
      }
      // Retry up to 2 times for other errors
      return failureCount < 2;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),

    // Error handling
    onError: (error) => {
      // Only log actual errors, not empty data scenarios
      if (!error?.message?.includes('No staff found') && !error?.message?.includes('empty')) {
        console.error('Staff query error:', error);
      }
    },

    // Background refetching for real-time updates
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes when component is active
    refetchIntervalInBackground: false, // Don't refetch when tab is not active

    // Network mode for better offline handling
    networkMode: 'online',

    // Optimize for performance
    notifyOnChangeProps: ['data', 'error', 'isLoading'],
  });
}

export function useGymStaffStats(gymId: string) {
  const abortControllerRef = useRef<AbortController | null>(null);

  // Create abort controller for cleanup
  useEffect(() => {
    abortControllerRef.current = new AbortController();

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [gymId]);

  return api.gym.staff.getStaffStats.useQuery({
    gymId,
  }, {
    enabled: !!gymId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes

    // Performance optimizations
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchOnMount: true,

    // Retry configuration with better error handling
    retry: (failureCount, error) => {
      // Don't retry on 4xx errors (client errors)
      const httpStatus = error?.data?.httpStatus;
      if (httpStatus && httpStatus >= 400 && httpStatus < 500) {
        return false;
      }
      // Don't retry if it's just empty data
      if (error?.message?.includes('No staff found') || error?.message?.includes('empty')) {
        return false;
      }
      // Retry up to 2 times for other errors (reduced from 3)
      return failureCount < 2;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000), // Max 10 seconds

    // Error handling
    onError: (error) => {
      // Only log actual errors, not empty data scenarios
      if (!error?.message?.includes('No staff found') && !error?.message?.includes('empty')) {
        console.error('Staff stats query error:', error);
      }
    },

    // Background refetching for real-time updates
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes when component is active
    refetchIntervalInBackground: false, // Don't refetch when tab is not active

    // Network mode for better offline handling
    networkMode: 'online',

    // Optimize for performance
    notifyOnChangeProps: ['data', 'error', 'isLoading'],
  });
}
