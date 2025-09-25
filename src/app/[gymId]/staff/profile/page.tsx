
'use client';

import PersonalInfo from '@/components/staff/profile/PersonalInfo';
import ProfileHeader from '@/components/staff/profile/ProfileHeader';
import WorkInfo from '@/components/staff/profile/WorkInfo';

export default function StaffProfilePage() {
  return (
    <div>
      <div className="space-y-6">
        <ProfileHeader />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <PersonalInfo />
            <WorkInfo />
          </div>
        </div>
      </div>
    </div>
  );
}
