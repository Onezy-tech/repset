
'use client';

import MembersFilters from '@/components/staff/members/MembersFilters';
import MembersHeader from '@/components/staff/members/MembersHeader';
import MembersStats from '@/components/staff/members/MembersStats';
import MembersTable from '@/components/staff/members/MembersTable';

export default function StaffMembersPage() {
  return (
    <div>
      <div className="space-y-6">
        <MembersHeader />
        <MembersStats />

        <div className="bg-gray-800 rounded-xl p-6">
          <MembersFilters />
          <MembersTable />
        </div>
      </div>
    </div>
  );
}
