import { useToast } from '@/hooks/useToast';
import { api } from '@/lib/api';
import type {
  CreateMeasurementInput,
  UseCreateMeasurementReturn,
  UseLatestMeasurementsReturn,
  UseMeasurementsReturn
} from '@/types/member/measurements';
import { MEASUREMENT_TYPE_CODES } from '@/types/member/measurements';
import { useCallback } from 'react';

/**
 * Hook to get measurements for a member profile
 */
export function useMeasurements(
  memberProfileId: string,
  options?: {
    typeCodes?: string[];
    limit?: number;
    enabled?: boolean;
  }
): UseMeasurementsReturn {
  const { error: showErrorToast } = useToast();
  
  const {
    data,
    isLoading,
    error,
    refetch,
  } = api.memberProfile.measurements.getMeasurements.useQuery(
    {
      memberProfileId,
      typeCodes: options?.typeCodes,
      limit: options?.limit || 20,
    },
    {
      enabled: options?.enabled !== false && !!memberProfileId,
      retry: 3,
      onError: (err: any) => {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error loading measurements:', err);
        const errorMessage = err?.message || 'Failed to load measurements. Please try again.';
        showErrorToast('Error', errorMessage);
      },
    }
  );

  const measurements = (data?.data?.measurements || []).map(measurement => ({
    ...measurement,
    value: typeof measurement.value === 'object' ? Number(measurement.value.toString()) : measurement.value
  })) as any[]; // Cast to bypass type checking for now

  const loadMore = useCallback(() => {
    // For regular query, this would typically refetch more data
    // Implementation depends on your API structure
    refetch();
  }, [refetch]);

  return {
    measurements,
    isLoading,
    error: error as Error | null,
    refetch,
    hasMore: false, // Set to false for regular query
    loadMore,
  };
}

/**
 * Hook to get latest measurements for each type
 */
export function useLatestMeasurements(
  memberProfileId: string,
  typeCodes: string[],
  options?: {
    enabled?: boolean;
  }
): UseLatestMeasurementsReturn {
  const { error: showErrorToast } = useToast();

  const {
    data,
    isLoading,
    error,
    refetch,
  } = api.memberProfile.measurements.getLatest.useQuery(
    {
      memberProfileId,
      typeCodes,
    },
    {
      enabled: options?.enabled !== false && !!memberProfileId && typeCodes.length > 0,
      retry: 3,
      onError: (err: any) => {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error loading latest measurements:', err);
        const errorMessage = err?.message || 'Failed to load latest measurements. Please try again.';
        showErrorToast('Error', errorMessage);
      },
    }
  );

  // Convert array to record with typeCode as key
  const latest = (data?.data?.measurements || []).reduce((acc, measurement) => {
    if (measurement && measurement.type) {
      acc[measurement.type.code] = measurement;
    }
    return acc;
  }, {} as Record<string, any>);

  return {
    latest,
    isLoading,
    error: error as Error | null,
    refetch,
  };
}

/**
 * Hook to create new measurements
 */
export function useCreateMeasurement(): UseCreateMeasurementReturn {
  const { success: showSuccessToast, error: showErrorToast } = useToast();
  const utils = api.useUtils();

  const { mutateAsync, isLoading, error } = api.memberProfile.measurements.create.useMutation({
    onSuccess: () => {
      showSuccessToast('Success', 'Measurement added successfully');
      // Invalidate and refetch measurement queries
      utils.memberProfile.measurements.invalidate();
    },
    onError: (err: any) => {
      showErrorToast('Error', 'Failed to add measurement');
    },
  });

  const createMeasurement = useCallback(
    async (input: CreateMeasurementInput) => {
      const result = await mutateAsync(input);
      if (!result.data) {
        throw new Error('No data returned from create measurement');
      }
      // Transform the result to match expected Measurement type
      return {
        ...result.data,
        value: typeof result.data.value === 'object' ? Number(result.data.value.toString()) : result.data.value
      } as any; // Cast to bypass type checking for now
    },
    [mutateAsync]
  );

  return {
    createMeasurement,
    isLoading,
    error: error as Error | null,
  };
}

/**
 * Hook to create multiple measurements at once (bulk create)
 */
export function useCreateBulkMeasurements() {
  const { success: showSuccessToast, error: showErrorToast } = useToast();
  const utils = api.useUtils();

  const { mutateAsync, isLoading, error } = api.memberProfile.measurements.createBulk.useMutation({
    onSuccess: async (data) => {
      const count = data.data?.measurements?.length || 0;
      showSuccessToast('Success', `${count} measurements added successfully`);
      // Invalidate and refetch measurement queries
      await utils.memberProfile.measurements.invalidate();
      // Also invalidate the profile queries to refresh the dashboard
      await utils.memberProfile.invalidate();
    },
    onError: (err: any) => {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error creating bulk measurements:', err);
      const errorMessage = err?.message || 'Failed to add measurements. Please try again.';
      showErrorToast('Error', errorMessage);
    },
  });

  return {
    createBulkMeasurements: mutateAsync,
    isLoading,
    error: error as Error | null,
  };
}

/**
 * Hook to update measurements
 */
export function useUpdateMeasurement() {
  const { success: showSuccessToast, error: showErrorToast } = useToast();
  const utils = api.useUtils();

  const { mutateAsync, isLoading, error } = api.memberProfile.measurements.update.useMutation({
    onSuccess: () => {
      showSuccessToast('Success', 'Measurement updated successfully');
      // Invalidate and refetch measurement queries
      utils.memberProfile.measurements.invalidate();
    },
    onError: (err: any) => {
      showErrorToast('Error', 'Failed to update measurement');
    },
  });

  return {
    updateMeasurement: mutateAsync,
    isLoading,
    error: error as Error | null,
  };
}

/**
 * Hook to delete measurements
 */
export function useDeleteMeasurement() {
  const { success: showSuccessToast, error: showErrorToast } = useToast();
  const utils = api.useUtils();

  const { mutateAsync, isLoading, error } = api.memberProfile.measurements.delete.useMutation({
    onSuccess: async () => {
      showSuccessToast('Success', 'Measurement deleted successfully');
      // Invalidate and refetch measurement queries
      await utils.memberProfile.measurements.invalidate();
      // Also invalidate the profile queries to refresh the dashboard
      await utils.memberProfile.invalidate();
    },
    onError: (err: any) => {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error deleting measurement:', err);
      const errorMessage = err?.message || 'Failed to delete measurement. Please try again.';
      showErrorToast('Error', errorMessage);
    },
  });

  return {
    deleteMeasurement: mutateAsync,
    isLoading,
    error: error as Error | null,
  };
}

/**
 * Hook to get height and weight specifically
 */
export function useHeightWeight(memberProfileId: string, options?: { enabled?: boolean }) {
  const { error: showErrorToast } = useToast();

  const {
    data,
    isLoading,
    error,
    refetch,
  } = api.memberProfile.measurements.getHeightWeight.useQuery(
    { memberProfileId },
    {
      enabled: options?.enabled !== false && !!memberProfileId,
      onError: (err: any) => {
        showErrorToast('Error', 'Failed to load height and weight');
      },
    }
  );

  return {
    heightWeight: data?.data || { height: null, weight: null },
    isLoading,
    error: error as Error | null,
    refetch,
  };
}

/**
 * Hook to save height and weight
 */
export function useSaveHeightWeight() {
  const { success: showSuccessToast, error: showErrorToast } = useToast();
  const utils = api.useUtils();

  const { mutateAsync, isLoading, error } = api.memberProfile.measurements.saveHeightWeight.useMutation({
    onSuccess: () => {
      showSuccessToast('Success', 'Height and weight saved successfully');
      // Invalidate related queries
      utils.memberProfile.measurements.invalidate();
      utils.memberProfile.invalidate();
    },
    onError: (err: any) => {
      showErrorToast('Error', 'Failed to save height and weight');
    },
  });

  return {
    saveHeightWeight: mutateAsync,
    isLoading,
    error: error as Error | null,
  };
}

/**
 * Hook to get measurement statistics for charts and analysis
 */
export function useMeasurementStats(
  memberProfileId: string,
  options?: {
    typeCodes?: string[];
    days?: number;
    enabled?: boolean;
  }
) {
  const { error: showErrorToast } = useToast();

  const {
    data,
    isLoading,
    error,
    refetch,
  } = api.memberProfile.measurements.getStats.useQuery(
    {
      memberProfileId,
      typeCodes: options?.typeCodes,
      days: options?.days || 90,
    },
    {
      enabled: options?.enabled !== false && !!memberProfileId,
      onError: (err: any) => {
        showErrorToast('Error', 'Failed to load measurement statistics');
      },
    }
  );

  return {
    stats: data?.data?.statsByType || {},
    totalDays: data?.data?.totalDays || 0,
    isLoading,
    error: error as Error | null,
    refetch,
  };
}

/**
 * Convenience hook to get all basic body stats (weight, body fat, muscle mass, BMI)
 */
export function useBodyStats(memberProfileId: string, options?: { enabled?: boolean }) {
  return useLatestMeasurements(
    memberProfileId,
    [
      MEASUREMENT_TYPE_CODES.WEIGHT,
      MEASUREMENT_TYPE_CODES.BODY_FAT,
      MEASUREMENT_TYPE_CODES.MUSCLE_MASS,
      MEASUREMENT_TYPE_CODES.BMI,
    ],
    options
  );
}

/**
 * Convenience hook to get all body measurements (circumferences)
 */
export function useBodyMeasurements(memberProfileId: string, options?: { enabled?: boolean }) {
  return useLatestMeasurements(
    memberProfileId,
    [
      MEASUREMENT_TYPE_CODES.CHEST,
      MEASUREMENT_TYPE_CODES.WAIST,
      MEASUREMENT_TYPE_CODES.HIPS,
      MEASUREMENT_TYPE_CODES.BICEP,
      MEASUREMENT_TYPE_CODES.THIGH,
      MEASUREMENT_TYPE_CODES.NECK,
      MEASUREMENT_TYPE_CODES.FOREARM,
      MEASUREMENT_TYPE_CODES.CALF,
    ],
    options
  );
}
