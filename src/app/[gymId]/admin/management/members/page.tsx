'use client';

import BiometricEnrollmentModal from '@/components/admin/dashboard/modals/BiometricEnrollmentModal';
import InviteMemberModal from '@/components/admin/dashboard/modals/InviteMemberModal';
import QueryMemberModal from '@/components/admin/dashboard/modals/QueryMemberModal';
import MemberProfile from '@/components/admin/management/members/MemberProfile';
import MembersDirectory from '@/components/admin/management/members/MembersDirectory';
import MembersFilters from '@/components/admin/management/members/MembersFilters';
import QueriedMembersTab from '@/components/admin/management/members/QueriedMembersTab';
import { api } from '@/trpc';
import { motion } from 'framer-motion';
import { useParams } from 'next/navigation';
import { useState } from 'react';

export default function MembersPage() {
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showQueryModal, setShowQueryModal] = useState(false);
  const [showBiometricModal, setShowBiometricModal] = useState(false);
  const [selectedMemberForBiometric, setSelectedMemberForBiometric] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'members' | 'queried'>('members');
  const params = useParams();
  const gymId = params?.gymId as string;

  // Filters state
  const [filters, setFilters] = useState({
    search: '',
    plan: '',
    status: '',
    joinDateRange: { start: '', end: '' },
    lastCheckIn: '',
    hasMeasurements: '',
    hasDietRoutine: '',
    segment: '',
    outstandingAmount: '',
    inviteStatus: ''
  });

  // Fetch member stats with error handling and auto-refresh
  const { data: memberStats, error: statsError, isLoading: statsLoading } = api.gym.members.getMemberStats.useQuery(
    { gymId },
    {
      enabled: !!gymId,
      retry: 3,
      retryDelay: 1000,
      refetchInterval: 30000, // Refetch every 30 seconds to catch new check-ins
      staleTime: 10000, // Consider data stale after 10 seconds
    }
  );

  const handleInviteSuccess = () => {
    // Refresh member stats after successful invite
    // The modal will handle closing itself
  };

  const handleClearFilters = () => {
    setFilters({
      search: '',
      plan: '',
      status: '',
      joinDateRange: { start: '', end: '' },
      lastCheckIn: '',
      hasMeasurements: '',
      hasDietRoutine: '',
      segment: '',
      outstandingAmount: '',
      inviteStatus: ''
    });
  };

  const handleBiometricEnroll = (memberId: string) => {
    setSelectedMemberForBiometric(memberId);
    setShowBiometricModal(true);
  };

  const handleCloseBiometricModal = () => {
    setShowBiometricModal(false);
    setSelectedMemberForBiometric(null);
  };

  return (

    <div className="min-h-screen">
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

            {/* Quick Actions */}
            <div className="flex items-center gap-3">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowQueryModal(true)}
                className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-lg text-sm transition-all duration-200 whitespace-nowrap"
              >
                <i className="ri-question-line mr-2"></i>
                Add Query
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowInviteModal(true)}
                className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg text-sm transition-all duration-200 whitespace-nowrap"
              >
                <i className="ri-user-add-line mr-2"></i>
                Invite Member
              </motion.button>
            </div>
          </motion.div>

          {/* Stats Cards */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          >
            {/* Stats Error Handling */}
            {statsError && (
              <div className="col-span-full bg-red-500/10 border border-red-500/20 rounded-2xl p-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center">
                    <i className="ri-error-warning-line text-2xl text-red-400"></i>
                  </div>
                  <div>
                    <div className="text-red-400 font-medium">Error Loading Statistics</div>
                    <div className="text-gray-400 text-sm">Unable to load member statistics. Some data may be unavailable.</div>
                  </div>
                </div>
              </div>
            )}
            {/* Total Members */}
            <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                  <i className="ri-group-line text-2xl text-blue-400"></i>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">
                    {statsLoading ? (
                      <div className="w-12 h-8 bg-gray-700 rounded animate-pulse"></div>
                    ) : statsError ? (
                      <span className="text-red-400 text-lg">--</span>
                    ) : (
                      memberStats?.data?.totalMembers || 0
                    )}
                  </div>
                  <div className="text-gray-400 text-sm">Total Members</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-gray-400 text-sm">
                  <i className="ri-bar-chart-line"></i>
                  {statsLoading ? (
                    <div className="w-8 h-4 bg-gray-700 rounded animate-pulse inline-block ml-1"></div>
                  ) : statsError ? (
                    <span className="text-red-400">--</span>
                  ) : (
                    `${memberStats?.data?.activeMembers || 0} active`
                  )}
                </div>
                <div className="text-gray-500 text-sm">members</div>
              </div>
            </div>

            {/* Active Members */}
            <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                  <i className="ri-user-heart-line text-2xl text-green-400"></i>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">
                    {statsLoading ? (
                      <div className="w-12 h-8 bg-gray-700 rounded animate-pulse"></div>
                    ) : statsError ? (
                      <span className="text-red-400 text-lg">--</span>
                    ) : (
                      memberStats?.data?.activeMembers || 0
                    )}
                  </div>
                  <div className="text-gray-400 text-sm">Active Members</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-gray-400 text-sm">
                  <i className="ri-user-unfollow-line"></i>
                  {statsLoading ? (
                    <div className="w-8 h-4 bg-gray-700 rounded animate-pulse inline-block ml-1"></div>
                  ) : statsError ? (
                    <span className="text-red-400">--</span>
                  ) : (
                    `${memberStats?.data?.expiredMembers || 0} expired`
                  )}
                </div>
                <div className="text-gray-500 text-sm">members</div>
              </div>
            </div>

            {/* Monthly Revenue */}
            <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-yellow-500/20 rounded-xl flex items-center justify-center">
                  <i className="ri-money-rupee-circle-line text-2xl text-yellow-400"></i>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">
                    {statsLoading ? (
                      <div className="w-16 h-8 bg-gray-700 rounded animate-pulse"></div>
                    ) : statsError ? (
                      <span className="text-red-400 text-lg">₹--</span>
                    ) : (
                      `₹${(memberStats?.data?.monthlyRevenue || 0).toLocaleString()}`
                    )}
                  </div>
                  <div className="text-gray-400 text-sm">Monthly Revenue</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-gray-400 text-sm">
                  <i className="ri-calendar-line"></i>
                  Current month
                </div>
                <div className="text-gray-500 text-sm">payments</div>
              </div>
            </div>

            {/* Average Visits */}
            <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
                  <i className="ri-calendar-check-line text-2xl text-purple-400"></i>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">
                    {statsLoading ? (
                      <div className="w-12 h-8 bg-gray-700 rounded animate-pulse"></div>
                    ) : statsError ? (
                      <span className="text-red-400 text-lg">--</span>
                    ) : (
                      memberStats?.data?.avgVisitsPerMonth || 0
                    )}
                  </div>
                  <div className="text-gray-400 text-sm">Avg Visits/Month</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-gray-400 text-sm">
                  <i className="ri-user-location-line"></i>
                  Per member
                </div>
                <div className="text-gray-500 text-sm">average</div>
              </div>
            </div>

            {/* Outstanding Amount */}
            <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center">
                  <i className="ri-money-rupee-circle-line text-2xl text-red-400"></i>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">
                    {statsLoading ? (
                      <div className="w-16 h-8 bg-gray-700 rounded animate-pulse"></div>
                    ) : statsError ? (
                      <span className="text-red-400 text-lg">₹--</span>
                    ) : (
                      `₹${(memberStats?.data?.totalOutstandingAmount || 0).toLocaleString()}`
                    )}
                  </div>
                  <div className="text-gray-400 text-sm">Outstanding Amount</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-gray-400 text-sm">
                  <i className="ri-alert-line"></i>
                  {statsLoading ? (
                    <div className="w-8 h-4 bg-gray-700 rounded animate-pulse inline-block ml-1"></div>
                  ) : statsError ? (
                    <span className="text-red-400">--</span>
                  ) : (
                    `${memberStats?.data?.membersWithOutstanding || 0} members`
                  )}
                </div>
                <div className="text-gray-500 text-sm">with dues</div>
              </div>
            </div>

            {/* Inactive Members */}
            <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-orange-500/20 rounded-xl flex items-center justify-center">
                  <i className="ri-user-unfollow-line text-2xl text-orange-400"></i>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">
                    {statsLoading ? (
                      <div className="w-12 h-8 bg-gray-700 rounded animate-pulse"></div>
                    ) : statsError ? (
                      <span className="text-red-400 text-lg">--</span>
                    ) : (
                      memberStats?.data?.suspendedMembers || 0
                    )}
                  </div>
                  <div className="text-gray-400 text-sm">Inactive Members</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-gray-400 text-sm">
                  <i className="ri-user-forbid-line"></i>
                  {statsLoading ? (
                    <div className="w-8 h-4 bg-gray-700 rounded animate-pulse inline-block ml-1"></div>
                  ) : statsError ? (
                    <span className="text-red-400">--</span>
                  ) : (
                    `${memberStats?.data?.expiredMembers || 0} expired`
                  )}
                </div>
                <div className="text-gray-500 text-sm">invites</div>
              </div>
            </div>

            {/* Queries This Month */}
            <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-orange-500/20 rounded-xl flex items-center justify-center">
                  <i className="ri-question-line text-2xl text-orange-400"></i>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">
                    {statsLoading ? (
                      <div className="w-12 h-8 bg-gray-700 rounded animate-pulse"></div>
                    ) : statsError ? (
                      <span className="text-red-400 text-lg">--</span>
                    ) : (
                      memberStats?.data?.queriesThisMonth || 0
                    )}
                  </div>
                  <div className="text-gray-400 text-sm">Queries This Month</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-gray-400 text-sm">
                  <i className="ri-calendar-line"></i>
                  Member inquiries
                </div>
                <div className="text-gray-500 text-sm">tracked</div>
              </div>
            </div>
          </motion.div>

          {/* Main Content */}
          <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
            {/* Left Column - Filters & Directory */}
            <div className="xl:col-span-4 space-y-6">
              {/* Tabs */}
              <div className="flex items-center gap-4 border-b border-gray-800">
                <button
                  onClick={() => setActiveTab('members')}
                  className={`px-6 py-3 font-medium transition-all duration-200 border-b-2 ${activeTab === 'members'
                    ? 'text-red-500 border-red-500'
                    : 'text-gray-400 border-transparent hover:text-gray-300'
                    }`}
                >
                  <i className="ri-group-line mr-2"></i>
                  Members
                </button>
                <button
                  onClick={() => setActiveTab('queried')}
                  className={`px-6 py-3 font-medium transition-all duration-200 border-b-2 ${activeTab === 'queried'
                    ? 'text-red-500 border-red-500'
                    : 'text-gray-400 border-transparent hover:text-gray-300'
                    }`}
                >
                  <i className="ri-question-line mr-2"></i>
                  Queried Members
                </button>
              </div>

              {/* Tab Content */}
              {activeTab === 'members' ? (
                <>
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
                    onClearFilters={handleClearFilters}
                    onBiometricEnroll={handleBiometricEnroll}
                  />
                </>
              ) : (
                <QueriedMembersTab />
              )}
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

        {/* Invite Member Modal */}
        <InviteMemberModal
          isOpen={showInviteModal}
          onClose={() => setShowInviteModal(false)}
          onSuccess={handleInviteSuccess}
        />

        {/* Query Member Modal */}
        <QueryMemberModal
          isOpen={showQueryModal}
          onClose={() => setShowQueryModal(false)}
          onSuccess={handleInviteSuccess}
        />

        {/* Biometric Enrollment Modal */}
        <BiometricEnrollmentModal
          isOpen={showBiometricModal}
          onClose={handleCloseBiometricModal}
          gymId={gymId}
          preSelectedUserId={selectedMemberForBiometric}
        />
      </div>
    </div>

  );
}
