"use client";

import React from "react";
import { SubscriptionCard } from "@/components/member/SubscriptionCard";
import { ProgressSection, TodayGlance, ClassesSchedule, PaymentsSection, SupportSection, QuickActions, MemberStats, Achievements } from "@/components/member";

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

  // Mock data for testing - will be replaced with TRPC queries
  const mockMemberStats = {
    memberSince: 'Jan 2023',
    totalWorkouts: 127,
    classesAttended: 45,
    currentStreak: 12,
    favoriteClass: 'HIIT Training'
  };

  const mockAchievements = {
    total: 8,
    recent: [
      {
        id: '1',
        type: 'STREAK' as const,
        title: '10-Day Streak',
        description: 'Completed workouts for 10 consecutive days',
        completedAt: '2025-01-28T10:00:00Z',
        icon: 'trophy' as const
      },
      {
        id: '2',
        type: 'GOAL' as const,
        title: 'Weight Loss Goal',
        description: 'Lost 5 pounds in your first month',
        completedAt: '2025-01-25T15:30:00Z',
        icon: 'medal' as const
      },
      {
        id: '3',
        type: 'MILESTONE' as const,
        title: 'First Class',
        description: 'Attended your first group fitness class',
        completedAt: '2025-01-20T09:00:00Z',
        icon: 'star' as const
      }
    ]
  };

  return (
    <div className="min-h-screen bg-gray-950 p-6">
      <div className="max-w-7xl">
        <h1 className="text-2xl font-bold text-white mb-8">Member Dashboard</h1>

        {/* Responsive grid layout matching the design */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8">
          {/* Primary content column */}
          <div className="xl:col-span-8 space-y-6 sm:space-y-8">
            <SubscriptionCard gymId={gymId} />
            <TodayGlance gymId={gymId} />
            <ProgressSection />
            <ClassesSchedule gymId={gymId} />
            <PaymentsSection gymId={gymId} />
          </div>

          {/* Secondary content column (sidebar) */}
          <div className="xl:col-span-4 space-y-6 sm:space-y-8">
            <QuickActions />
            <SupportSection />
            <MemberStats stats={mockMemberStats} />
            <Achievements achievements={mockAchievements} />
          </div>
        </div>
      </div>
    </div>
  );
}
