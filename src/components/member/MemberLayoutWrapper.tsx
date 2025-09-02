"use client";

import React from "react";
import { useParams } from "next/navigation";
import { useProfileCompletion } from "@/hooks/useProfileCompletion";
import { MemberLayout } from "./MemberLayout";

interface MemberLayoutWrapperProps {
  children: React.ReactNode;
}

export function MemberLayoutWrapper({ children }: MemberLayoutWrapperProps) {
  const params = useParams();
  const gymId = params.gymId as string;
  
  const { isLoading, shouldRedirect } = useProfileCompletion({ 
    gymId,
    enabled: true 
  });

  // Show loading state while checking profile completion
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-rose-600 mx-auto"></div>
          <p className="mt-4 text-lg">Checking profile status...</p>
        </div>
      </div>
    );
  }

  // Show redirecting state if profile is incomplete
  if (shouldRedirect) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg">Redirecting to profile completion...</p>
        </div>
      </div>
    );
  }

  // Wrap children with responsive MemberLayout
  return (
    <MemberLayout>
      {children}
    </MemberLayout>
  );
}