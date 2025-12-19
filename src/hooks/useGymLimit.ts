import { api } from "@/trpc";

export function useGymLimit() {
  const {
    data: gymLimitInfo,
    isLoading,
    error,
    refetch
  } = api.platform.gymLimit.checkLimit.useQuery();

  const data = (gymLimitInfo as any)?.data;
  
  return {
    gymLimitInfo,
    isLoading,
    error,
    refetch,
    canCreateGym: data?.canCreateGym ?? false,
    currentCount: data?.currentCount ?? 0,
    limit: data?.limit ?? 0,
    planName: data?.planName ?? '',
    isUnlimited: data?.limit === -1,
    isAtLimit: data ? !data.canCreateGym : false,
    isNearLimit: data 
      ? data.limit !== -1 && data.currentCount >= data.limit * 0.8
      : false,
  };
}
