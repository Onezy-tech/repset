"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/trpc/provider";
import { toast } from "sonner";

export default function ProfileCompletePage() {
  const router = useRouter();

  const { data: userRoles, isLoading } = api.user.getUserRoles.useQuery();

  useEffect(() => {
    if (isLoading) return;

    if (userRoles?.data && userRoles.data.length > 0) {
      // Find the first gym where user is a member
      const memberRole = userRoles.data.find((role) => role.role === "MEMBER");

      if (memberRole) {
        // Redirect to gym-specific profile page
        router.push(`/${memberRole.gym.id}/member/me/profile`);
        return;
      }
    }

    // If no member roles found, show error
    toast.error("No gym membership found", {
      description: "Please contact support for assistance.",
    });
  }, [userRoles, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-rose-600 mx-auto"></div>
          <p className="mt-4 text-lg">Finding your gym...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center max-w-md mx-auto p-6">
        <h1 className="text-2xl font-bold mb-4">Complete Your Profile</h1>
        <p className="text-gray-600 mb-6">
          We need to redirect you to your gym's profile page to complete your
          information.
        </p>
        <p className="text-sm text-gray-500">
          If you're seeing this page, please contact support for assistance.
        </p>
      </div>
    </div>
  );
}
