"use client";

import { useGymRegistrationAccess } from "@/hooks/useGymRegistrationAccess";
import { Loader2 } from "lucide-react";
import { ReactNode } from "react";

interface GymRegistrationAccessControlProps {
  children: ReactNode;
  redirectPath?: string;
}

/**
 * Access control wrapper for gym registration pages.
 * Checks if user can register gyms based on subscription status and gym limits.
 * Redirects users who don't have permission.
 */
export function GymRegistrationAccessControl({
  children,
  redirectPath = "/dashboard"
}: GymRegistrationAccessControlProps) {
  const { isLoading, canAccess, reason, scenario, isAuthenticated } = useGymRegistrationAccess();

  // Show loading state while checking access
  if (isLoading || scenario === "loading") {
    return (
      <div className="min-h-screen w-full bg-gradient-to-br from-gray-900/90 via-gray-900/80 to-gray-900/60 relative">
        <div className="flex items-center justify-center min-h-screen">
          <div className="flex flex-col items-center space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-red-500" />
            <p className="text-gray-300 text-sm">Verifying registration access...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show error state if there's an error checking access
  if (scenario === "error") {
    return (
      <div className="min-h-screen w-full bg-gradient-to-br from-gray-900/90 via-gray-900/80 to-gray-900/60 relative">
        <div className="flex items-center justify-center min-h-screen">
          <div className="max-w-md mx-auto p-6">
            <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-6 text-center">
              <div className="text-red-400 text-xl font-semibold mb-2">
                Access Verification Failed
              </div>
              <p className="text-gray-300 text-sm mb-4">
                {reason || "Unable to verify access permissions"}
              </p>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md text-sm transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // If user can access registration (authenticated with permission OR unauthenticated guest), render the children
  if (canAccess) {
    return <>{children}</>;
  }

  // If authenticated user cannot access, the hook will handle the redirect
  // This state should rarely be reached due to the redirect logic in the hook
  if (isAuthenticated && !canAccess) {
    return (
      <div className="min-h-screen w-full bg-gradient-to-br from-gray-900/90 via-gray-900/80 to-gray-900/60 relative">
        <div className="flex items-center justify-center min-h-screen">
          <div className="max-w-md mx-auto p-6">
            <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-6 text-center">
              <div className="text-yellow-400 text-xl font-semibold mb-2">
                Redirecting...
              </div>
              <p className="text-gray-300 text-sm">
                {reason || "You will be redirected shortly."}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Fallback - should not reach here with new logic
  return <>{children}</>;
}

/**
 * Higher-order component that adds access control to any component
 */
export function withGymRegistrationAccess<P extends object>(
  Component: React.ComponentType<P>,
  redirectPath?: string
) {
  return function ProtectedComponent(props: P) {
    return (
      <GymRegistrationAccessControl redirectPath={redirectPath}>
        <Component {...props} />
      </GymRegistrationAccessControl>
    );
  };
}