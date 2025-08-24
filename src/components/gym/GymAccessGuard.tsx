"use client";

import { useGymAccess } from "@/hooks/useGymAccess";
import { Loader2 } from "lucide-react";

interface GymAccessGuardProps {
  gymId: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function GymAccessGuard({ 
  gymId, 
  children, 
  fallback 
}: GymAccessGuardProps) {
  const { isLoading, hasAccess, error } = useGymAccess({ 
    gymId,
    redirectOnDenied: true 
  });

  // Show loading state
  if (isLoading) {
    return (
      fallback || (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
            <p className="text-gray-600">Checking gym access...</p>
          </div>
        </div>
      )
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">Error checking gym access</p>
          <p className="text-gray-600 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  // If access is denied, the hook will handle redirection
  // This component should only render children if access is granted
  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Redirecting...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}