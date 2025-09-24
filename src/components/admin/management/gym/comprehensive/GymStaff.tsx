'use client';

import EnhancedStaffProfileDrawer from '@/components/admin/management/staff/EnhancedStaffProfileDrawer';
import GymComponentErrorBoundaryWrapper from '@/components/ui/error-boundaries/GymComponentErrorBoundary';
import { ErrorDisplay } from '@/components/ui/error-states';
import StaffEmptyState from '@/components/ui/error-states/StaffEmptyState';
import StaffCardSkeleton from '@/components/ui/skeletons/StaffCardSkeleton';
import StatCardSkeleton from '@/components/ui/skeletons/StatCardSkeleton';
import { useGymPerformanceOptimization } from '@/hooks/useGymPerformanceOptimization';
import { useGymStaff, useGymStaffStats, type StaffFilters } from '@/hooks/useGymStaff';
import { motion } from 'framer-motion';
import { useState } from 'react';

interface GymStaffProps {
  gymId: string;
}



interface StaffStats {
  totalStaff: number;
  activeStaff: number;
  pendingStaff: number;
  inactiveStaff: number;
  avgSalary: number;
  adminCount: number;
  staffCount: number;
}



export default function GymStaff({ gymId }: GymStaffProps) {
  const [filters, setFilters] = useState<StaffFilters>({
    searchTerm: '',
    filterRole: 'all'
  });
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [isProfileDrawerOpen, setIsProfileDrawerOpen] = useState(false);

  // Fetch staff data using tRPC
  const {
    data: staffResponse,
    isLoading: isLoadingStaff,
    error: staffError,
    refetch: refetchStaff
  } = useGymStaff(gymId, filters);

  // Fetch staff statistics using tRPC
  const {
    data: statsResponse,
    isLoading: isLoadingStats,
    error: statsError,
    refetch: refetchStats
  } = useGymStaffStats(gymId);

  // Performance optimization hook
  const { visibilityRef, getCacheStats } = useGymPerformanceOptimization(
    {
      refetchStaff,
      refetchStats,
    },
    {
      gymId,
      enableVisibilityRefetch: true,
      enablePageVisibilityRefetch: true,
      enableWindowFocusRefetch: true,
      enableAutomaticCleanup: true,
      prefetchRelatedData: false, // Disabled to avoid queryFn errors
      cacheInvalidationStrategy: 'conservative',
    }
  );

  const staffMembers = staffResponse?.data?.staff || [];
  const stats: StaffStats = statsResponse?.data || {
    totalStaff: 0,
    activeStaff: 0,
    pendingStaff: 0,
    inactiveStaff: 0,
    avgSalary: 0,
    adminCount: 0,
    staffCount: 0,
  };

  // Handle loading and error states
  if (staffError || statsError) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6"
      >
        <ErrorDisplay
          title="Error Loading Staff Data"
          error={staffError || statsError}
          onRetry={() => {
            refetchStaff();
            refetchStats();
          }}
          showReload={true}
        />
      </motion.div>
    );
  }

  const roles = Array.from(new Set(staffMembers.map(member => member.roleDefinition)));
  const departments = Array.from(new Set(staffMembers.map(member => member.department)));

  // Client-side filtering is already handled by the API, but we keep this for consistency
  const filteredStaff = staffMembers;

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'inactive': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'pending': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'terminated': return 'bg-red-600/20 text-red-300 border-red-600/30';
      case 'suspended': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return 'ri-check-line';
      case 'inactive': return 'ri-close-line';
      case 'pending': return 'ri-time-line';
      case 'terminated': return 'ri-user-unfollow-line';
      case 'suspended': return 'ri-pause-line';
      default: return 'ri-question-line';
    }
  };

  const getRoleColor = (role: string) => {
    return role === 'ADMIN' ? 'text-red-400' : 'text-blue-400';
  };

  const formatSalary = (salary: number | null) => {
    if (!salary) return 'Not set';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(salary);
  };

  const formatDate = (dateString: string | Date) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const handleSearchChange = (value: string) => {
    setFilters(prev => ({ ...prev, searchTerm: value }));
  };

  const handleRoleFilterChange = (value: string) => {
    setFilters(prev => ({ ...prev, filterRole: value }));
  };

  const clearFilters = () => {
    setFilters({
      searchTerm: '',
      filterRole: 'all'
    });
  };

  const handleStaffClick = (staffId: string) => {
    setSelectedStaffId(staffId);
    setIsProfileDrawerOpen(true);
  };

  const handleProfileDrawerClose = () => {
    setIsProfileDrawerOpen(false);
    setSelectedStaffId(null);
  };

  const handleStaffUpdate = () => {
    // Refresh staff data when profile is updated
    refetchStaff();
    refetchStats();
  };

  return (
    <GymComponentErrorBoundaryWrapper
      componentName="GymStaff"
      onRetry={() => {
        refetchStaff();
        refetchStats();
      }}
    >
      <motion.div
        ref={visibilityRef}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6"
      >
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-team-line text-purple-400"></i>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-white">Staff & Roles</h3>
                {(isLoadingStaff || isLoadingStats) && (
                  <div className="w-4 h-4 border-2 border-red-500/30 border-t-red-500 rounded-full animate-spin"></div>
                )}
              </div>
              <p className="text-gray-400 text-sm">
                {filteredStaff.length} of {staffMembers.length} staff members
                {stats.pendingStaff > 0 && (
                  <span className="ml-2 text-yellow-400">
                    • {stats.pendingStaff} pending invitation{stats.pendingStaff !== 1 ? 's' : ''}
                  </span>
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            {/* Search */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search staff..."
                value={filters.searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full sm:w-64 px-4 py-2 pl-10 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm"
              />
              <i className="ri-search-line absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500"></i>
            </div>
            {/* Role Filter */}
            <select
              value={filters.filterRole}
              onChange={(e) => handleRoleFilterChange(e.target.value)}
              className="px-4 py-2 pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm"
            >
              <option value="all">All Roles</option>
              {roles.map(role => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  refetchStaff();
                  refetchStats();
                }}
                disabled={isLoadingStaff || isLoadingStats}
                className="px-3 py-2 bg-gray-700/50 hover:bg-gray-700 text-gray-300 hover:text-white rounded-lg transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                title="Refresh staff data"
              >
                <i className={`ri-refresh-line ${(isLoadingStaff || isLoadingStats) ? 'animate-spin' : ''}`}></i>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 text-sm whitespace-nowrap"
              >
                <i className="ri-user-add-line mr-2"></i>
                Invite Staff
              </motion.button>
            </div>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {isLoadingStats ? (
            <>
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
            </>
          ) : (
            <>
              <div className="bg-gray-800/30 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                    <i className="ri-user-line text-blue-400 text-sm"></i>
                  </div>
                  <div>
                    <div className="text-white font-bold">{stats.activeStaff || 0}</div>
                    <div className="text-gray-400 text-xs">Active Staff</div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-800/30 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-red-500/20 rounded-lg flex items-center justify-center">
                    <i className="ri-user-star-line text-red-400 text-sm"></i>
                  </div>
                  <div>
                    <div className="text-white font-bold">{stats.adminCount || 0}</div>
                    <div className="text-gray-400 text-xs">Admins</div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-800/30 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
                    <i className="ri-building-4-line text-green-400 text-sm"></i>
                  </div>
                  <div>
                    <div className="text-white font-bold">{departments.length}</div>
                    <div className="text-gray-400 text-xs">Departments</div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-800/30 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                    <i className="ri-time-line text-yellow-400 text-sm"></i>
                  </div>
                  <div>
                    <div className="text-white font-bold">{stats.pendingStaff || 0}</div>
                    <div className="text-gray-400 text-xs">Pending</div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Staff Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {isLoadingStaff ? (
            // Show skeleton loaders while loading
            Array.from({ length: 6 }).map((_, index) => (
              <StaffCardSkeleton key={index} />
            ))
          ) : (
            filteredStaff.map((member, index) => (
              <motion.div
                key={member.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                onClick={() => handleStaffClick(member.staffProfileId || member.id)}
                className="bg-gray-800/30 rounded-2xl p-5 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200 group cursor-pointer hover:bg-gray-800/50"
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={member.avatar || member.user.imageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.user.name || member.user.email)}&background=6366f1&color=fff`}
                      alt={member.user.name || member.user.email}
                      className="w-12 h-12 rounded-xl object-cover"
                    />
                    <div>
                      <h4 className="text-white font-bold">{member.user.name || member.user.email}</h4>
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-medium ${getRoleColor(member.role)}`}>
                          {member.roleDefinition}
                        </span>
                        <div className={`px-2 py-0.5 rounded-full border text-xs font-medium flex items-center gap-1 ${getStatusColor(member.status)}`}>
                          <i className={`${getStatusIcon(member.status)} text-xs`}></i>
                          {member.status.charAt(0).toUpperCase() + member.status.slice(1)}
                        </div>
                      </div>
                    </div>
                  </div>
                  <button className="opacity-0 group-hover:opacity-100 w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white bg-gray-700/50 hover:bg-gray-700 rounded-lg transition-all duration-200">
                    <i className="ri-more-line"></i>
                  </button>
                </div>

                {/* Contact Info */}
                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm">
                    <i className="ri-mail-line text-gray-400"></i>
                    <span className="text-gray-300 truncate">{member.user.email}</span>
                  </div>
                  {member.user.phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <i className="ri-phone-line text-gray-400"></i>
                      <span className="text-gray-300">{member.user.phone}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm">
                    <i className="ri-building-line text-gray-400"></i>
                    <span className="text-gray-300">{member.department}</span>
                  </div>
                  {member.employeeId && (
                    <div className="flex items-center gap-2 text-sm">
                      <i className="ri-id-card-line text-gray-400"></i>
                      <span className="text-gray-300 text-xs">ID: {member.employeeId}</span>
                    </div>
                  )}
                </div>

                {/* Employment Details */}
                <div className="space-y-2 mb-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Start Date</span>
                    <span className="text-gray-300">{formatDate(member.startDate)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Salary</span>
                    <span className="text-green-400 font-medium">{formatSalary(member.salary)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Contract</span>
                    <span className="text-gray-300 text-xs">{member.contractType || 'Full-time'}</span>
                  </div>
                  <div className="flex flex-col gap-1 text-sm">
                    <span className="text-gray-400">Working Hours</span>
                    <span className="text-gray-300 text-xs leading-relaxed">{member.workingHours}</span>
                  </div>
                  {member.status === 'pending' && member.invitationStatus && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">Invitation</span>
                      <span className={`text-xs px-2 py-1 rounded-full ${member.invitationStatus === 'SENT' ? 'bg-blue-500/20 text-blue-400' :
                        member.invitationStatus === 'PENDING' ? 'bg-yellow-500/20 text-yellow-400' :
                          'bg-gray-500/20 text-gray-400'
                        }`}>
                        {member.invitationStatus}
                      </span>
                    </div>
                  )}
                  {(member as any).expiresAt && member.status === 'pending' && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">Expires</span>
                      <span className={`text-xs ${new Date((member as any).expiresAt) < new Date() ? 'text-red-400' : 'text-gray-300'
                        }`}>
                        {formatDate((member as any).expiresAt)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Certifications */}
                <div>
                  <div className="text-gray-400 text-xs mb-2">Certifications</div>
                  <div className="flex flex-wrap gap-1">
                    {member.certifications.slice(0, 2).map((cert, certIndex) => (
                      <span
                        key={certIndex}
                        className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded-full text-xs"
                      >
                        {cert}
                      </span>
                    ))}
                    {member.certifications.length > 2 && (
                      <span className="px-2 py-1 bg-gray-700/50 text-gray-400 rounded-full text-xs">
                        +{member.certifications.length - 2}
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* No Results */}
        {!isLoadingStaff && filteredStaff.length === 0 && (
          <StaffEmptyState
            hasFilters={filters.searchTerm !== '' || filters.filterRole !== 'all'}
            searchTerm={filters.searchTerm}
            filterRole={filters.filterRole}
            onClearFilters={clearFilters}
            onInviteStaff={() => {
              // TODO: Implement invite staff functionality
              console.log('Invite staff clicked');
            }}
          />
        )}

        {/* Staff Profile Drawer */}
        <EnhancedStaffProfileDrawer
          staffId={selectedStaffId}
          isOpen={isProfileDrawerOpen}
          onClose={handleProfileDrawerClose}
          onUpdate={handleStaffUpdate}
        />
      </motion.div>
    </GymComponentErrorBoundaryWrapper>
  );
}
