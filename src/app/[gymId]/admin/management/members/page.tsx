'use client';

import MemberProfile from '@/components/admin/management/members/MemberProfile';
import MembersDirectory from '@/components/admin/management/members/MembersDirectory';
import MembersFilters from '@/components/admin/management/members/MembersFilters';
import { motion } from 'framer-motion';
import { useParams } from 'next/navigation';
import { useState } from 'react';

export default function MembersPage() {
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const params = useParams();
  const gymId = params.gymId as string;

  // Filters state
  const [filters, setFilters] = useState({
    search: '',
    plan: '',
    status: '',
    joinDateRange: { start: '', end: '' },
    lastCheckIn: '',
    hasMeasurements: '',
    hasDietRoutine: '',
    segment: ''
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="space-y-6">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4"
          >
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Members</h1>
              <p className="text-gray-400">Manage your gym members and subscriptions</p>
            </div>

          </motion.div>

          {/* Main Content */}
          <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
            {/* Left Column - Filters & Directory */}
            <div className="xl:col-span-4 space-y-6">
              {/* Filters */}
              <MembersFilters
                filters={filters}
                onFiltersChange={setFilters}
              />

              {/* Directory */}
              <MembersDirectory
                filters={filters}
                onMemberSelect={setSelectedMemberId}
                selectedMemberId={selectedMemberId}
              />
            </div>
          </div>
        </div>

        {/* Member Profile Drawer */}
        {selectedMemberId && (
          <MemberProfile
            memberId={selectedMemberId}
            isOpen={!!selectedMemberId}
            onClose={() => setSelectedMemberId(null)}
          />
        )}
      </div>
    </div>
  );
}