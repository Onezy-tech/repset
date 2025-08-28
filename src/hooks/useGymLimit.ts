import { api } from "@/trpc";

export function useGymLimit() {
  const {
    data: gymLimitInfo,
    isLoading,
    error,
    refetch
  } = api.platform.gymLimit.checkLimit.useQuery();

  return {
    gymLimitInfo: gymLimitInfo?.data,
    isLoading,
    error,
    refetch,
    canCreateGym: gymLimitInfo?.data?.canCreateGym ?? false,
    currentCount: gymLimitInfo?.data?.currentCount ?? 0,
    limit: gymLimitInfo?.data?.limit ?? 0,
    planName: gymLimitInfo?.data?.planName ?? '',
    isUnlimited: gymLimitInfo?.data?.limit === -1,
    isAtLimit: gymLimitInfo?.data ? !gymLimitInfo.data.canCreateGym : false,
    isNearLimit: gymLimitInfo?.data 
      ? gymLimitInfo.data.limit !== -1 && gymLimitInfo.data.currentCount >= gymLimitInfo.data.limit * 0.8
      : false,
  };
}