
'use client';

import InviteStaffModal from '@/components/admin/dashboard/modals/InviteStaffModal';
import BulkActionsBar from '@/components/admin/management/staff/BulkActionsBar';
import EnhancedStaffProfileDrawer from '@/components/admin/management/staff/EnhancedStaffProfileDrawer';
import ImportStaffModal from '@/components/admin/management/staff/ImportStaffModal';
import StaffFilters from '@/components/admin/management/staff/StaffFilters';
import StaffStats from '@/components/admin/management/staff/StaffStats';
import StaffTable from '@/components/admin/management/staff/StaffTable';
import { GymRole } from '@prisma/client';
import { AnimatePresence, motion } from 'framer-motion';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { StaffMember } from '../../../../../components/admin/management/gym/comprehensive';
import { api } from '../../../../../trpc';

export default function AdminStaffPage() {
  const params = useParams();
  const gymId = params.gymId as string;

  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    role: 'all',
    status: 'all',
    location: 'all',
    shift: 'all',
    certification: 'all',
    contractType: 'all',
    attendanceStatus: 'all',
    department: 'all'
  });
  const [selectedStaff, setSelectedStaff] = useState<string[]>([]);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedStaffProfileId, setSelectedStaffProfileId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'name' | 'role' | 'startDate' | 'salary'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Fetch staff data from API
  const {
    data: staffResponse,
    isLoading: staffLoading,
    error: staffError,
    refetch: refetchStaff
  } = api.gym.staff.getStaff.useQuery(
    {
      gymId,
      search: searchTerm || undefined,
      sortBy,
      sortOrder,
      limit: 100
    },
    {
      enabled: !!gymId,
      retry: 3,
      retryDelay: 1000,
    }
  );

  // Fetch staff statistics
  const {
    data: statsResponse,
    isLoading: statsLoading,
    error: statsError
  } = api.gym.staff.getStaffStats.useQuery(
    { gymId },
    {
      enabled: !!gymId,
      retry: 3,
      retryDelay: 1000,
    }
  );

  // Extract staff data from API response
  const staff = (staffResponse?.data?.staff || []) as StaffMember[];
  const staffStats = statsResponse?.data || null;

  // Handle API errors
  useEffect(() => {
    if (staffError) {
      console.error('Failed to fetch staff data:', staffError);
      toast.error('Failed to load staff data', {
        description: 'Please try refreshing the page or contact support if the issue persists.',
        duration: 5000,
      });
    }
  }, [staffError]);

  useEffect(() => {
    if (statsError) {
      console.error('Failed to fetch staff statistics:', statsError);
      toast.error('Failed to load staff statistics', {
        description: 'Statistics may not be up to date.',
        duration: 3000,
      });
    }
  }, [statsError]);

  const filteredAndSortedStaff = staff
    .filter(member => {
      const matchesSearch =
        (member.user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false) ||
        member.user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        member.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (member.roleDefinition?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false) ||
        (member.department?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);

      const matchesRole = filters.role === 'all' || member.role === filters.role.toUpperCase() as GymRole;
      const matchesStatus = filters.status === 'all' || member.status === filters.status;
      const matchesDepartment = filters.department === 'all' || member.department === filters.department;

      // Mock contract type filtering - in real implementation, this would come from member.employmentDetails
      const matchesContractType = filters.contractType === 'all'; // Always true for now since we don't have real data

      // Mock attendance status filtering - in real implementation, this would come from today's attendance record
      const matchesAttendanceStatus = filters.attendanceStatus === 'all'; // Always true for now since we don't have real data

      // For now, skip location and shift filtering since the API data structure is different
      // These can be implemented when location and shift data is available in the API
      const matchesLocation = filters.location === 'all'; // Always true for now
      const matchesShift = filters.shift === 'all'; // Always true for now
      const matchesCertification = filters.certification === 'all'; // Always true for now

      return matchesSearch && matchesRole && matchesStatus && matchesDepartment && matchesContractType && matchesAttendanceStatus && matchesLocation && matchesShift && matchesCertification;
    });

  const handleBulkAction = (action: string) => {
    console.log(`Performing ${action} on`, selectedStaff);
    // Handle bulk actions here
    setSelectedStaff([]);
  };

  const handleStaffUpdate = (updatedStaff: StaffMember) => {
    // Since we're using API data, we should refetch instead of local state updates
    refetchStaff();
    toast.success('Staff updated', {
      description: 'Staff information has been updated successfully.',
      duration: 3000,
    });
  };

  const handleViewAttendance = (staff: StaffMember) => {
    // TODO: Navigate to attendance tracking for this staff member
    toast.info('Attendance tracking', {
      description: `Opening attendance records for ${staff.user.name || staff.user.email}`,
      duration: 3000,
    });
  };

  const handleViewPayroll = (staff: StaffMember) => {
    // TODO: Navigate to payroll management for this staff member
    toast.info('Payroll management', {
      description: `Opening payroll records for ${staff.user.name || staff.user.email}`,
      duration: 3000,
    });
  };

  const handleEditEmployment = (staff: StaffMember) => {
    // TODO: Open employment details edit modal
    toast.info('Employment details', {
      description: `Opening employment details for ${staff.user.name || staff.user.email}`,
      duration: 3000,
    });
  };

  return (
    <div>
      <div className="space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4"
        >
          <div>
            <h1 className="text-3xl font-black text-white mb-2">Team</h1>
            <p className="text-gray-400">Manage staff across all your gym locations</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowImportModal(true)}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg border border-gray-700 transition-all duration-200 whitespace-nowrap"
            >
              <i className="ri-upload-line mr-2"></i>
              Import CSV
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowInviteModal(true)}
              className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 whitespace-nowrap"
            >
              <i className="ri-user-add-line mr-2"></i>
              Invite Staff
            </motion.button>
          </div>
        </motion.div>

        {/* Header with info */}
        <div className="bg-gray-800/30 rounded-xl p-4 mb-6">
          <div className="flex items-start gap-3">
            <i className="ri-information-line text-blue-400 text-lg mt-0.5"></i>
            <div>
              <h3 className="text-white font-semibold mb-1">Simplified Staff Management</h3>
              <p className="text-gray-300 text-sm">
                This system focuses on essential staff management features: basic info, attendance tracking, and manual payment records.
              </p>
              <p className="text-gray-400 text-xs mt-1">
                Advanced payroll automation and leave management will be added in future updates.
              </p>
            </div>
          </div>
        </div>

        {/* Stats */}
            <StaffStats
              staff={staff}
              stats={staffStats}
              loading={statsLoading}
              error={!!statsError}
              onRetry={() => window.location.reload()}
            />

            {/* Error State */}
            {staffError && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-900/20 border border-red-500/30 rounded-lg p-4 mb-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <i className="ri-error-warning-line text-red-400 text-xl"></i>
                    <div>
                      <h3 className="text-red-400 font-semibold">Failed to load staff data</h3>
                      <p className="text-red-300/80 text-sm">
                        {staffError.message || 'An error occurred while fetching staff information.'}
                      </p>
                    </div>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => refetchStaff()}
                    className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                  >
                    <i className="ri-refresh-line mr-2"></i>
                    Retry
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* Filters - Fixed positioning to prevent overlap */}
            <div className="relative z-20">
              <StaffFilters
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                filters={filters}
                onFiltersChange={setFilters}
                staff={staff}
              />
            </div>

            {/* Bulk Actions Bar */}
            <AnimatePresence>
              {selectedStaff.length > 0 && (
                <BulkActionsBar
                  selectedCount={selectedStaff.length}
                  onBulkAction={handleBulkAction}
                  onClear={() => setSelectedStaff([])}
                />
              )}
            </AnimatePresence>

            {/* Staff Table */}
            <StaffTable
              staff={filteredAndSortedStaff}
              loading={staffLoading}
              selectedStaff={selectedStaff}
              onSelectionChange={setSelectedStaff}
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={(field) => {
                if (sortBy === field) {
                  setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                } else {
                  setSortBy(field as 'name' | 'role' | 'startDate' | 'salary');
                  setSortOrder('asc');
                }
              }}
              onStaffClick={(staff) => {
                console.log('Staff clicked:', {
                  id: staff.id,
                  staffProfileId: staff.staffProfileId,
                  userId: staff.user?.id,
                  name: staff.user?.name || staff.user?.email,
                  role: staff.role,
                  status: staff.status
                });
                
                // Try to open profile using staffProfileId first, then fallback to userId
                if (staff.staffProfileId) {
                  console.log('Using staffProfileId:', staff.staffProfileId);
                  setSelectedStaffProfileId(staff.staffProfileId);
                } else if (staff.user?.id) {
                  // Use userId as fallback - the service will handle creating missing profiles
                  console.log('Using userId as fallback:', staff.user.id);
                  setSelectedStaffProfileId(staff.user.id);
                } else {
                  // No valid ID available
                  toast.error('Unable to Open Profile', {
                    description: `Could not open profile for ${staff.user?.name || staff.user?.email}. Missing user information.`,
                    duration: 5000
                  });
                  console.log('No valid ID available for staff:', staff.user?.email);
                }
              }}
              onStaffUpdate={handleStaffUpdate}
              onViewAttendance={handleViewAttendance}
              onViewPayroll={handleViewPayroll}
              onEditEmployment={handleEditEmployment}
            />

            {/* Modals & Drawers */}
            <InviteStaffModal
              isOpen={showInviteModal}
              onClose={() => setShowInviteModal(false)}
              onSuccess={() => {
                // Refresh staff data after successful invitation
                refetchStaff();
                toast.success('Staff data refreshed', {
                  description: 'The staff list has been updated with the new invitation.',
                  duration: 3000,
                });
              }}
            />

            <ImportStaffModal
              isOpen={showImportModal}
              onClose={() => setShowImportModal(false)}
            />

            <EnhancedStaffProfileDrawer
              staffId={selectedStaffProfileId}
              isOpen={!!selectedStaffProfileId}
              onClose={() => setSelectedStaffProfileId(null)}
              onUpdate={() => {
                refetchStaff();
                toast.success('Staff profile updated successfully');
              }}
            />
      </div>
    </div>
  );
}
