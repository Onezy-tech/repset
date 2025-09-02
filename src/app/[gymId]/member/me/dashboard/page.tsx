"use client";

import React from "react";
import { SubscriptionCard } from "@/components/member/SubscriptionCard";
import { ProgressSection, TodayGlance, ClassesSchedule, PaymentsSection, SupportSection,QuickActions } from "@/components/member";

interface MemberDashboardPageProps {
  params: { gymId: string };
}

/**
 * Member Dashboard Page - Pixel-perfect responsive implementation
 * This will be rebuilt with modular client components matching the design mockups
 */
export default function MemberDashboardPage({
  params,
}: MemberDashboardPageProps) {
  const { gymId } = params;

  return (
    <div className="min-h-screen bg-gray-950 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold text-white mb-8">Member Dashboard</h1>

        {/* Test SubscriptionCard component */}
        <div className="max-w-4xl">
          <SubscriptionCard gymId={gymId} />
        </div>
        <div className="max-w-4xl">
          <TodayGlance gymId={gymId} />
        </div>
        <ProgressSection/>
        
        {/* Test ClassesSchedule component */}
        <div className="max-w-4xl">
          <ClassesSchedule gymId={gymId} />
        </div>
        <div className="max-w-4xl">
          <PaymentsSection gymId={gymId} />
        </div>
        <div className="max-w-4xl">
          <QuickActions/>
        </div>
        
        {/* Test SupportSection component */}
        <div className="max-w-4xl">
          <SupportSection />
        </div>
      </div>
    </div>
  );
}
