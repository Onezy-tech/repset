"use client";

import { useGymAccess } from "@/hooks/useGymAccess";
import { Loader2 } from "lucide-react";
import { usePathname } from "next/navigation";
import { InlineErrorDisplay } from "../common/InlineErrorDisplay";

interface GymAccessGuardProps {
  gymId: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  // New prop to enable inline error handling for workout pages
  useInlineErrors?: boolean;
}

export function GymAccessGuard({
  gymId,
  children,
  fallback,
  useInlineErrors = false
}: GymAccessGuardProps) {
  const pathname = usePathname();

  // Determine if this is a workout page that should use inline errors
  const isWorkoutPage = pathname?.includes('/workouts') || useInlineErrors;

  const { isLoading, hasAccess, error, gymStatus, gymName } = useGymAccess({
    gymId,
    redirectOnDenied: !isWorkoutPage, // Don't redirect for workout pages
    preventRedirection: isWorkoutPage // Prevent redirections for workout pages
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

  // Show inline error for workout pages, traditional error for others
  if (error) {
    if (isWorkoutPage) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
          <InlineErrorDisplay
            error={new Error(error)}
            level="page"
            onRetry={() => window.location.reload()}
            preserveFilters={true}
            preservePagination={true}
            className="max-w-2xl w-full"
          />
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">Error checking gym access</p>
          <p className="text-gray-600 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  // Handle access denied cases
  if (!hasAccess) {
    if (isWorkoutPage) {
      // Show inline error for workout pages instead of redirecting
      const accessError = gymStatus === 'PENDING_APPROVAL'
        ? `Gym "${gymName || 'Unknown'}" is pending approval. Please wait for approval to access workouts.`
        : gymStatus === 'SUSPENDED'
          ? `Gym "${gymName || 'Unknown'}" is currently suspended. Contact support for assistance.`
          : gymStatus === 'CLOSED'
            ? `Gym "${gymName || 'Unknown'}" is closed. Contact support for more information.`
            : 'You do not have access to this gym.';

      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
          <InlineErrorDisplay
            error={new Error(accessError)}
            level="page"
            onRetry={() => window.location.reload()}
            preserveFilters={false}
            preservePagination={false}
            className="max-w-2xl w-full"
          />
        </div>
      );
    }

    // For non-workout pages, show redirecting message (hook handles actual redirect)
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