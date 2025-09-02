'use client';

import { Achievements } from './Achievements';
import { MemberAchievements } from '@/types/member';

const mockAchievements: MemberAchievements = {
  total: 8,
  recent: [
    {
      id: '1',
      type: 'STREAK',
      title: '10-Day Streak',
      description: 'Completed workouts for 10 consecutive days',
      completedAt: '2025-01-28T10:00:00Z',
      icon: 'trophy'
    },
    {
      id: '2',
      type: 'GOAL',
      title: 'Weight Loss Goal',
      description: 'Lost 5 pounds in your first month',
      completedAt: '2025-01-25T15:30:00Z',
      icon: 'medal'
    },
    {
      id: '3',
      type: 'MILESTONE',
      title: 'First Class',
      description: 'Attended your first group fitness class',
      completedAt: '2025-01-20T09:00:00Z',
      icon: 'star'
    }
  ]
};

const emptyAchievements: MemberAchievements = {
  total: 0,
  recent: []
};

export function AchievementsDemo() {
  return (
    <div className="min-h-screen bg-gray-950 p-8">
      <div className="max-w-md mx-auto space-y-8">
        <div>
          <h2 className="text-2xl font-bold text-white mb-4">Achievements Component</h2>
          <Achievements achievements={mockAchievements} />
        </div>
        
        <div>
          <h2 className="text-2xl font-bold text-white mb-4">Empty State</h2>
          <Achievements achievements={emptyAchievements} />
        </div>
        
        <div>
          <h2 className="text-2xl font-bold text-white mb-4">Loading State</h2>
          <Achievements achievements={null} />
        </div>
      </div>
    </div>
  );
}