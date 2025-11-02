'use client';

import GymComponentErrorBoundaryWrapper from '@/components/ui/error-boundaries/GymComponentErrorBoundary';
import { ErrorDisplay } from '@/components/ui/error-states';
import MembersEmptyState from '@/components/ui/error-states/MembersEmptyState';
import MemberRowSkeleton from '@/components/ui/skeletons/MemberRowSkeleton';
import StatCardSkeleton from '@/components/ui/skeletons/StatCardSkeleton';
import { useGymMembers, useGymMemberStats, type MemberFilters } from '@/hooks/useGymMembers';
import { motion } from 'framer-motion';
import { useState } from 'react';

interface GymMembersProps {
  gymId: string;
}

interface Member {
  id: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    imageUrl: string | null;
  };
  joinDate: Date | string;
  plan: {
    id: string;
    name: string;
    price: number;
  } | null;
  status: string;
  avatar: string | null;
  lastCheckIn: Date | string | null;
  totalVisits: number;
  renewalDate: Date | string | null;
  paymentStatus: string;
}

export default function GymMembers({ gymId }: GymMembersProps) {
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filters: MemberFilters = {
    searchTerm,
    filterStatus,
  };

  // Fetch members data using tRPC
  const {
    data: membersData,
    isLoading: membersLoading,
    error: membersError,
    refetch: refetchMembers
  } = useGymMembers(gymId, filters);

  // Fetch member statistics using tRPC
  const {
    data: statsData,
    isLoading: statsLoading,
    error: statsError,
    refetch: refetchStats
  } = useGymMemberStats(gymId);

  const members = membersData?.data?.members || [];
  const stats = statsData?.data || {
    totalMembers: 0,
    activeMembers: 0,
    expiredMembers: 0,
    suspendedMembers: 0,
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'expired': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'suspended': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'text-green-400';
      case 'pending': return 'text-yellow-400';
      case 'failed': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const formatDate = (dateInput: string | Date | null) => {
    if (!dateInput) return 'N/A';
    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatDateTime = (dateInput: string | Date | null) => {
    if (!dateInput) return 'Never';
    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else {
      return formatDate(date);
    }
  };

  // Calculate pending payments from current members data
  const pendingPayments = members.filter(m => m.paymentStatus === 'pending').length;

  return (
    <GymComponentErrorBoundaryWrapper
      componentName="GymMembers"
      onRetry={() => {
        refetchMembers();
        refetchStats();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6"
      >
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-center lg:items-center gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-group-line text-green-400"></i>
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Members</h3>
              <p className="text-gray-400 text-sm">{members.length} of {stats.totalMembers} members</p>
            </div>
          </div>
          <div className="flex flex-col items-baseline sm:flex-row gap-3 w-full lg:w-auto">
            {/* Search */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search members..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full sm:w-64 px-4 py-2 pl-10 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm"
              />
            </div>
            {/* Status Filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
              <option value="suspended">Suspended</option>
            </select>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 text-sm whitespace-nowrap"
            >
              <i className="ri-user-add-line mr-2"></i>
              Invite Member
            </motion.button>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {statsLoading ? (
            <>
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
            </>
          ) : statsError ? (
            <div className="col-span-4">
              <ErrorDisplay
                title="Failed to Load Statistics"
                error={statsError}
                onRetry={refetchStats}
                className="p-4"
              />
            </div>
          ) : (
            <>
              <div className="bg-gray-800/30 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
                    <i className="ri-user-check-line text-green-400 text-sm"></i>
                  </div>
                  <div>
                    <div className="text-white font-bold">{stats.activeMembers}</div>
                    <div className="text-gray-400 text-xs">Active</div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-800/30 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-red-500/20 rounded-lg flex items-center justify-center">
                    <i className="ri-user-unfollow-line text-red-400 text-sm"></i>
                  </div>
                  <div>
                    <div className="text-white font-bold">{stats.expiredMembers}</div>
                    <div className="text-gray-400 text-xs">Expired</div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-800/30 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                    <i className="ri-user-forbid-line text-yellow-400 text-sm"></i>
                  </div>
                  <div>
                    <div className="text-white font-bold">{stats.suspendedMembers}</div>
                    <div className="text-gray-400 text-xs">Suspended</div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-800/30 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-orange-500/20 rounded-lg flex items-center justify-center">
                    <i className="ri-wallet-line text-orange-400 text-sm"></i>
                  </div>
                  <div>
                    <div className="text-white font-bold">{pendingPayments}</div>
                    <div className="text-gray-400 text-xs">Pending Payment</div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Members List */}
        <div className="space-y-4">
          {membersLoading ? (
            // Show skeleton loaders while loading
            Array.from({ length: 5 }).map((_, index) => (
              <MemberRowSkeleton key={index} />
            ))
          ) : membersError ? (
            // Show error state
            <ErrorDisplay
              title="Failed to Load Members"
              error={membersError}
              onRetry={refetchMembers}
              showReload={true}
            />
          ) : members.length === 0 ? (
            // Show empty state
            <MembersEmptyState
              hasFilters={searchTerm !== '' || filterStatus !== 'all'}
              searchTerm={searchTerm}
              filterStatus={filterStatus}
              onClearFilters={() => {
                setFilterStatus('all');
                setSearchTerm('');
              }}
              onAddMember={() => {
                // TODO: Implement add member functionality
              }}
            />
          ) : (
            // Show members list
            members.map((member, index) => (
              <motion.div
                key={member.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-gray-800/30 rounded-xl p-5 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200 group"
              >
                <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                  {/* Member Info */}
                  <div className="flex items-center gap-4 flex-1">
                    <img
                      src={member.user.imageUrl || member.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.user.name || 'Member')}&background=374151&color=fff`}
                      alt={member.user.name || 'Member'}
                      className="w-12 h-12 rounded-xl object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <h4 className="text-white font-bold">{member.user.name || 'Unknown Member'}</h4>
                        <div className={`px-2 py-0.5 rounded-full border text-xs font-medium ${getStatusColor(member.status)}`}>
                          {member.status}
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-sm text-gray-400">
                        <span className="truncate">{member.user.email}</span>
                      </div>
                    </div>
                  </div>

                  {/* Plan & Payment */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 lg:gap-6">
                    <div className="text-center sm:text-left">
                      <div className="text-white font-medium text-sm">{member.plan?.name || 'No Plan'}</div>
                      <div className="text-gray-400 text-xs">Joined {formatDate(member.joinDate)}</div>
                    </div>
                    <div className="text-center sm:text-left">
                      <div className="flex items-center gap-2">
                        <i className={`ri-wallet-line ${getPaymentStatusColor(member.paymentStatus)}`}></i>
                        <span className={`text-sm font-medium ${getPaymentStatusColor(member.paymentStatus)}`}>
                          {member.paymentStatus}
                        </span>
                      </div>
                      <div className="text-gray-400 text-xs">
                        {member.renewalDate ? `Renews ${formatDate(member.renewalDate)}` : 'No renewal date'}
                      </div>
                    </div>
                    <div className="text-center sm:text-left">
                      <div className="text-white font-bold text-sm">{member.totalVisits}</div>
                      <div className="text-gray-400 text-xs">Total visits</div>
                    </div>
                    <div className="text-center sm:text-left">
                      <div className="text-gray-300 text-sm">
                        {member.lastCheckIn ? formatDateTime(member.lastCheckIn) : 'Never'}
                      </div>
                      <div className="text-gray-400 text-xs">Last check-in</div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 lg:ml-4">
                    <button className="opacity-0 group-hover:opacity-100 px-3 py-1.5 bg-gray-700/50 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 text-xs whitespace-nowrap">
                      <i className="ri-eye-line mr-1"></i>
                      View
                    </button>
                    <button className="opacity-0 group-hover:opacity-100 px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg transition-all duration-200 text-xs whitespace-nowrap">
                      <i className="ri-mail-line mr-1"></i>
                      Contact
                    </button>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </motion.div>
    </GymComponentErrorBoundaryWrapper>
  );
}