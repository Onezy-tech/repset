"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/trpc";
import Loader from "@/components/ui/Loader";

const AdminRedirectPage = () => {
  const router = useRouter();

  // Fetch gyms associated with the current user
  const { data: gymsResponse, isLoading, error } = api.gym.my.getMyGyms.useQuery();

  useEffect(() => {
    // Don't redirect while loading
    if (isLoading) return;

    // If there's an error, redirect to gym registration as fallback
    if (error) {
      router.push("/gym/register");
      return;
    }

    // Check if user has any gyms
    const gyms = gymsResponse?.data || [];

    if (gyms.length > 0) {
      // User has gyms, redirect to dashboard
      router.push(`/admin/${gyms[0].id}/dashboard`);
    } else {
      // User has no gyms, redirect to gym registration
      router.push("/gym/register");
    }
  }, [gymsResponse, isLoading, error, router]);

  // Show loading state while determining redirect
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mx-auto mb-4"></div>
        <Loader />
      </div>
    </div>
  );
};

export default AdminRedirectPage;
