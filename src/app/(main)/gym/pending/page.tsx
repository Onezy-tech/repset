import { Suspense } from "react";
import GymPendingClient from "@/components/admin/pending/gym-pending-client";

// Force dynamic rendering to prevent static generation issues with Clerk
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const revalidate = 0;

export default function GymPendingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-400">Loading gym information...</p>
          </div>
        </div>
      }
    >
      <GymPendingClient />
    </Suspense>
  );
}
