'use client';

import InviteStaffModal from '@/components/admin/dashboard/modals/InviteStaffModal';
import BulkActionsBar from '@/components/admin/management/staff/BulkActionsBar';
import EnhancedStaffProfileDrawer from '@/components/admin/management/staff/EnhancedStaffProfileDrawer';
import ImportStaffModal from '@/components/admin/management/staff/ImportStaffModal';
import StaffFilters from '@/components/admin/management/staff/StaffFilters';
import StaffStats from '@/components/admin/management/staff/StaffStats';
import StaffTable from '@/components/admin/management/staff/StaffTable';
import { GymRole } from "@/lib/prisma/generated/client.js";
import { api } from '@/trpc';
import { AnimatePresence, motion } from 'framer-motion';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { StaffMember } from '../../../../../components/admin/management/gym/comprehensive';

export default function AdminStaffPage() {
  const params = useParams();
  const gymId = params?.gymId as string;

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

  // Fetch gym data to get creator ID
  const { data: gymResponse } = api.gym.byId.getGymById.useQuery(
    { id: gymId },
    { enabled: !!gymId }
  );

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
  const gymCreatorId = gymResponse?.data?.creatorId;
  const gymCreatorUserId = gymResponse?.data?.creator?.user?.id;

  // Handle API errors
  useEffect(() => {
    if (staffError) {
      process.env.NODE_ENV === "development" && console.error('Failed to fetch staff data:', staffError);
      toast.error('Failed to load staff data', {
        description: 'Please try refreshing the page or contact support if the issue persists.',
        duration: 5000,
      });
    }
  }, [staffError]);

  useEffect(() => {
    if (statsError) {
      process.env.NODE_ENV === "development" && console.error('Failed to fetch staff statistics:', statsError);
      toast.error('Failed to load staff statistics', {
        description: 'Statistics may not be up to date.',
        duration: 3000,
      });
    }
  }, [statsError]);

  const filteredAndSortedStaff = staff
    .filter(member => {
      // Exclude gym creator from staff list
      // The gymCreatorUserId is the User.id of the gym creator
      if (gymCreatorUserId && member.user.id === gymCreatorUserId) {
        return false;
      }

      const matchesSearch =
        (member.user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false) ||
        member.user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        member.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (member.roleDefinition?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false) ||
        (member.department?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);

      const matchesRole = filters.role === 'all' || member.role === filters.role.toUpperCase() as GymRole;
      const matchesStatus = filters.status === 'all' || member.status === filters.status;
      const matchesDepartment = filters.department === 'all' || member.department === filters.department;

      // Contract type filter - check employmentDetails
      const memberContractType = (member as any)?.employmentDetails?.contractType;
      const matchesContractType = filters.contractType === 'all' || memberContractType === filters.contractType;

      // Attendance status filter - simplified for now (can be enhanced with real attendance data)
      const matchesAttendanceStatus = filters.attendanceStatus === 'all';

      // Location and shift filters - not implemented yet, always match
      const matchesLocation = filters.location === 'all';
      const matchesShift = filters.shift === 'all';

      // Certification filter - not implemented yet, always match
      const matchesCertification = filters.certification === 'all';

      return matchesSearch && matchesRole && matchesStatus && matchesDepartment && matchesContractType && matchesAttendanceStatus && matchesLocation && matchesShift && matchesCertification;
    });

  const handleBulkAction = () => {
    setSelectedStaff([]);
  };

  const handleStaffUpdate = () => {
    refetchStaff();
    toast.success('Staff updated', {
      description: 'Staff information has been updated successfully.',
      duration: 3000,
    });
  };

  const handleViewAttendance = (staff: StaffMember) => {
    toast.info('Attendance tracking', {
      description: `Opening attendance records for ${staff.user.name || staff.user.email}`,
      duration: 3000,
    });
  };

  const handleViewPayroll = (staff: StaffMember) => {
    toast.info('Payroll management', {
      description: `Opening payroll records for ${staff.user.name || staff.user.email}`,
      duration: 3000,
    });
  };

  const handleEditEmployment = (staff: StaffMember) => {
    toast.info('Employment details', {
      description: `Opening employment details for ${staff.user.name || staff.user.email}`,
      duration: 3000,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4"
      >
        <div>
          <h1 className="text-3xl font-black text-white mb-2">Team Management</h1>
          <p className="text-gray-400">Manage staff across all your gym locations</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowImportModal(true)}
            className="px-4 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg border border-gray-700 transition-all duration-200 whitespace-nowrap font-medium"
          >
            <i className="ri-upload-line mr-2"></i>
            Import CSV
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowInviteModal(true)}
            className="px-4 py-2.5 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 whitespace-nowrap font-medium shadow-lg shadow-red-500/20"
          >
            <i className="ri-user-add-line mr-2"></i>
            Invite Staff
          </motion.button>
        </div>
      </motion.div>

      {/* Info Banner */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-gradient-to-r from-blue-500/10 to-blue-600/10 border border-blue-500/20 rounded-xl p-4"
      >
        <div className="flex items-start gap-3">
          <i className="ri-information-line text-blue-400 text-xl mt-0.5 flex-shrink-0"></i>
          <p className="text-gray-300 text-sm leading-relaxed">
            Manage staff info, attendance, and payments. Advanced payroll features coming soon.
          </p>
        </div>
      </motion.div>

      {/* Stats */}
      <StaffStats
        staff={staff}
        stats={staffStats}
        loading={statsLoading}
        error={!!statsError}
        onRetry={() => window.location.reload()}
        gymCreatorId={gymCreatorId}
      />

      {/* Error State */}
      {staffError && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-900/20 border border-red-500/30 rounded-xl p-4"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <i className="ri-error-warning-line text-red-400 text-xl flex-shrink-0 mt-0.5"></i>
              <div>
                <h3 className="text-red-400 font-semibold mb-1">Failed to load staff data</h3>
                <p className="text-red-300/80 text-sm">
                  {staffError.message || 'An error occurred while fetching staff information.'}
                </p>
              </div>
            </div>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => refetchStaff()}
              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors font-medium whitespace-nowrap"
            >
              <i className="flerefresh-line mr-2"></i>
              Retry
            </motion.button>
          </div>
        </motion.div>
      )}

      {/* Filters */}
      <StaffFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        filters={filters}
        onFiltersChange={setFilters}
        staff={staff}
        gymCreatorId={gymCreatorId}
      />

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
          if (staff.staffProfileId) {
            setSelectedStaffProfileId(staff.staffProfileId);
          } else if (staff.user?.id) {
            setSelectedStaffProfileId(staff.user.id);
          } else {
            toast.error('Unable to Open Profile', {
              description: `Could not open profile for ${staff.user?.name || staff.user?.email}. Missing user information.`,
              duration: 5000
            });
          }
        }}
        onStaffUpdate={handleStaffUpdate}
        onViewAttendance={handleViewAttendance}
        onViewPayroll={handleViewPayroll}
        onEditEmployment={handleEditEmployment}
        gymCreatorId={gymCreatorId}
      />

      {/* Modals & Drawers */}
      <InviteStaffModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        onSuccess={() => {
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
        gymCreatorId={gymCreatorId}
      />
    </div>
  );
}
