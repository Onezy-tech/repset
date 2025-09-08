"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useUserGyms } from "@/hooks/useUserGyms";
import GymSwitcher from "./GymSwitcher";

interface GymSwitcherWrapperProps {
  currentGymId?: string;
  currentGymName?: string;
}

export default function GymSwitcherWrapper({ 
  currentGymId, 
  currentGymName 
}: GymSwitcherWrapperProps) {
  const { gyms, isLoading, error } = useUserGyms();

  if (isLoading) {
    return <Skeleton className="h-10 w-48 bg-gray-800" />;
  }

  if (error || gyms.length <= 1) {
    return null;
  }

  return (
    <GymSwitcher 
      gyms={gyms} 
      currentGymId={currentGymId}
      currentGymName={currentGymName}
    />
  );
}