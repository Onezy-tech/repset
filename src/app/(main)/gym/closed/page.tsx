// app/gym/closed/page.tsx
import * as React from "react";
import { Suspense } from "react";
import GymClosedClient from "@/components/admin/closed/gym-closed-client";

// Force dynamic rendering to avoid static generation issues with Clerk
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const revalidate = 0;

export default function GymClosedPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
      }
    >
      <GymClosedClient />
    </Suspense>
  );
}
