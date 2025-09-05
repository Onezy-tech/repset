
'use client';

import MemberLayout from '@/components/member/MemberLayout';
import ProfileHeader from '@/components/member/profile/ProfileHeader';
import PersonalInfo from '@/components/member/profile/PersonalInfo';
import FitnessProfile from '@/components/member/profile/FitnessProfile';
import MembershipDetails from '@/components/member/profile/MembershipDetails';
import Preferences from '@/components/member/profile/Preferences';
import AccountSecurity from '@/components/member/profile/AccountSecurity';
import NotificationSettings from '@/components/member/profile/NotificationSettings';

export default function ProfilePage() {
  return (
    <MemberLayout>
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-950">
        <div className="space-y-8 p-6">
          <ProfileHeader />
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <PersonalInfo />
              <FitnessProfile />
              <Preferences />
            </div>
            
            <div className="space-y-6">
              <MembershipDetails />
              <AccountSecurity />
              <NotificationSettings />
            </div>
          </div>
        </div>
      </div>
    </MemberLayout>
  );
}
