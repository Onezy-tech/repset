
'use client';

import MemberLayout from '@/components/member/MemberLayout';
import ProgressHeader from '@/components/member/progress/ProgressHeader';
import ProgressOverview from '@/components/member/progress/ProgressOverview';
import WorkoutProgress from '@/components/member/progress/WorkoutProgress';
import BodyProgress from '@/components/member/progress/BodyProgress';
import StrengthProgress from '@/components/member/progress/StrengthProgress';
import GoalsTracking from '@/components/member/progress/GoalsTracking';
import ProgressPhotos from '@/components/member/progress/ProgressPhotos';
import Achievements from '@/components/member/progress/Achievements';

export default function ProgressPage() {
  return (
    <MemberLayout>
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-950">
        <div className="space-y-8 p-6">
          <ProgressHeader />
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <ProgressOverview />
              <WorkoutProgress />
              <BodyProgress />
              <StrengthProgress />
            </div>
            
            <div className="space-y-6">
              <GoalsTracking />
              <ProgressPhotos />
              <Achievements />
            </div>
          </div>
        </div>
      </div>
    </MemberLayout>
  );
}
