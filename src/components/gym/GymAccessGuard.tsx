"use client";

import { useGymAccess } from "@/hooks/useGymAccess";
import { FullscreenLoader } from "@/components/ui/UnifiedLoader";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { GymStatus } from "@prisma/client";

interface GymAccessGuardProps {
  gymId: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  // New prop to control redirection behavior
  allowRedirection?: boolean;
}

export function GymAccessGuard({
  gymId,
  children,
  fallback,
  allowRedirection = false
}: GymAccessGuardProps) {
  const router = useRouter();
  const [userDismissedError, setUserDismissedError] = useState(false);
  
  const { isLoading, hasAccess, error, gymStatus, gymName } = useGymAccess({
    gymId,
    redirectOnDenied: allowRedirection,
    preventRedirection: !allowRedirection
  });

  // Automatically redirect pending gyms to the pending page
  useEffect(() => {
    if (!isLoading && !hasAccess && gymStatus === GymStatus.PENDING_APPROVAL && !userDismissedError) {
      router.push(`/gym/pending?gymId=${gymId}`);
    }
  }, [isLoading, hasAccess, gymStatus, gymId, router, userDismissedError]);

  // Show loading state
  if (isLoading) {
    return (
      fallback || (
        <FullscreenLoader 
          customText="Checking gym access..."
          textType="loading"
          duration={0}
        />
      )
    );
  }

  // Show loading state for pending gyms being redirected
  if (!hasAccess && gymStatus === GymStatus.PENDING_APPROVAL && !userDismissedError) {
    return (
      <FullscreenLoader 
        customText="Redirecting to pending page..."
        textType="loading"
        duration={0}
      />
    );
  }

  // Show error state with user controls
  if (error && !userDismissedError) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center p-6">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 max-w-md w-full text-center">
          <div className="mb-4">
            <i className="ri-error-warning-line text-red-400 text-4xl mb-3"></i>
            <h3 className="text-xl font-semibold text-white mb-2">Access Error</h3>
            <p className="text-red-400 mb-4">Unable to verify gym access</p>
            <p className="text-gray-400 text-sm mb-6">{error}</p>
          </div>
          
          <div className="space-y-3">
            <button
              onClick={() => window.location.reload()}
              className="w-full px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
            >
              <i className="ri-refresh-line mr-2"></i>
              Retry
            </button>
            
            <button
              onClick={() => setUserDismissedError(true)}
              className="w-full px-4 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
            >
              Continue Anyway
            </button>
            
            <button
              onClick={() => {
                if (gymStatus === GymStatus.PENDING_APPROVAL) {
                  router.push(`/gym/pending?gymId=${gymId}`);
                } else {
                  router.push('/dashboard');
                }
              }}
              className="w-full px-4 py-3 border border-gray-700 hover:bg-gray-800 text-gray-400 rounded-lg transition-colors text-sm"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Show access denied state with user controls (but skip for pending gyms as they auto-redirect)
  if (!hasAccess && !userDismissedError && gymStatus !== GymStatus.PENDING_APPROVAL) {
    const getStatusMessage = () => {
      switch (gymStatus as GymStatus) {
        case GymStatus.PENDING_APPROVAL:
          return 'This gym is pending approval';
        case GymStatus.SUSPENDED:
          return 'This gym is currently suspended';
        case GymStatus.CLOSED:
          return 'This gym is closed';
        default:
          return 'Access to this gym is restricted';
      }
    };

    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center p-6">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 max-w-md w-full text-center">
          <div className="mb-4">
            <i className="ri-lock-line text-yellow-400 text-4xl mb-3"></i>
            <h3 className="text-xl font-semibold text-white mb-2">Access Restricted</h3>
            <p className="text-yellow-400 mb-2">{getStatusMessage()}</p>
            {gymName && <p className="text-gray-400 text-sm mb-6">Gym: {gymName}</p>}
          </div>
          
          <div className="space-y-3">
            <button
              onClick={() => window.location.reload()}
              className="w-full px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
            >
              <i className="ri-refresh-line mr-2"></i>
              Retry
            </button>
            
            <button
              onClick={() => setUserDismissedError(true)}
              className="w-full px-4 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
            >
              Continue Anyway
            </button>
            
            <button
              onClick={() => {
                if ((gymStatus as GymStatus) === GymStatus.PENDING_APPROVAL) {
                  router.push(`/gym/pending?gymId=${gymId}`);
                } else {
                  router.push('/dashboard');
                }
              }}
              className="w-full px-4 py-3 border border-gray-700 hover:bg-gray-800 text-gray-400 rounded-lg transition-colors text-sm"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}