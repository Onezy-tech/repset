
'use client';

import EmploymentDetails from '@/components/staff/profile/EmploymentDetails';
import InvitationHistory from '@/components/staff/profile/InvitationHistory';
import PersonalInfo from '@/components/staff/profile/PersonalInfo';
import ProfileHeader from '@/components/staff/profile/ProfileHeader';
import WorkInfo from '@/components/staff/profile/WorkInfo';
import { api } from '@/trpc';

interface StaffProfilePageProps {
  params: {
    gymId: string;
  };
}

export default function StaffProfilePage({ params }: StaffProfilePageProps) {
  // Fetch current staff profile data
  const { data: profileResponse, isLoading } = api.gym.enhancedStaff.getCurrentStaffProfile.useQuery();
  const profile = profileResponse?.data;

  return (
    <div>
      <div className="space-y-6">
        <ProfileHeader />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="lg:col-span-1">
            <PersonalInfo />
          </div>
          <div className="lg:col-span-1">
            <WorkInfo />
          </div>
          {/* Employment Details - Full width comprehensive section */}
          <div className="lg:col-span-2">
            <EmploymentDetails 
              details={profile?.employmentDetails} 
              isLoading={isLoading}
            />
          </div>
          {/* Invitation History - Full width section */}
          <div className="lg:col-span-2">
            <InvitationHistory staffId={profile?.id} />
          </div>
        </div>
      </div>
    </div>
  );
}
