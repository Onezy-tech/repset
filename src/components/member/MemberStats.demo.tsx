'use client';

import { MemberStats } from './MemberStats';
import { MemberStats as MemberStatsType } from '@/types/member';

const mockMemberStats: MemberStatsType = {
  memberSince: 'Jan 2023',
  totalWorkouts: 127,
  classesAttended: 45,
  currentStreak: 12,
  favoriteClass: 'HIIT Training'
};

export function MemberStatsDemo() {
  return (
    <div className="min-h-screen bg-gray-950 p-8">
      <div className="max-w-md mx-auto space-y-8">
        <div>
          <h2 className="text-2xl font-bold text-white mb-4">MemberStats Component</h2>
          <MemberStats stats={mockMemberStats} />
        </div>
        
        <div>
          <h2 className="text-2xl font-bold text-white mb-4">Loading State</h2>
          <MemberStats stats={null} />
        </div>
      </div>
    </div>
  );
}