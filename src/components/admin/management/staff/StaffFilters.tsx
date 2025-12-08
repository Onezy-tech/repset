
'use client';

import { AttendanceStatus } from '@/types/enhanced-staff';
import {
  CONTRACT_TYPE_LABELS,
  ContractType,
  STAFF_ROLE_LABELS,
  STAFF_STATUS_LABELS,
  StaffRoleType,
  StaffStatus
} from '@/types/staff-roles';
import { motion } from 'framer-motion';
import { StaffMember } from '../gym/comprehensive';

interface StaffFiltersProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
  filters: {
    role: string;
    status: string;
    location: string;
    shift: string;
    certification: string;
    contractType: string;
    attendanceStatus: string;
    department: string;
  };
  onFiltersChange: (filters: any) => void;
  staff: StaffMember[];
  gymCreatorId?: string;
}

export default function StaffFilters({
  searchTerm,
  onSearchChange,
  filters,
  onFiltersChange,
  staff,
  gymCreatorId
}: StaffFiltersProps) {
  // Filter out gym creator from filter options
  const filteredStaff = staff.filter(s => !gymCreatorId || s.user.id !== gymCreatorId);

  // Enhanced role filtering using enum-based system
  const roles = Array.from(new Set(filteredStaff.map(s => s.role)));
  const enhancedRoles = Object.values(StaffRoleType);
  const statuses = Array.from(new Set(filteredStaff.map(s => s.status)));
  const enhancedStatuses = Object.values(StaffStatus);
  const locations = Array.from(new Set(filteredStaff.flatMap(s => s.locations || [])));
  const departments = Array.from(new Set(filteredStaff.map(s => s.department).filter((dept): dept is string => Boolean(dept))));
  const contractTypes = Object.values(ContractType);
  const attendanceStatuses = Object.values(AttendanceStatus);

  // Helper function to get role display name
  const getRoleDisplayName = (role: string) => {
    const enhancedRole = Object.values(StaffRoleType).find(
      roleType => roleType === role
    );
    return enhancedRole ? STAFF_ROLE_LABELS[enhancedRole as StaffRoleType] : role;
  };

  // Helper function to get status display name
  const getStatusDisplayName = (status: string) => {
    const enhancedStatus = Object.values(StaffStatus).find(
      statusType => statusType.toLowerCase() === status.toLowerCase()
    );
    return enhancedStatus ? STAFF_STATUS_LABELS[enhancedStatus as StaffStatus] : status;
  };

  const clearFilters = () => {
    onFiltersChange({
      role: 'all',
      status: 'all',
      location: 'all',
      shift: 'all',
      certification: 'all',
      contractType: 'all',
      attendanceStatus: 'all',
      department: 'all'
    });
    onSearchChange('');
  };

  const activeFiltersCount = Object.values(filters).filter(value => value !== 'all').length + (searchTerm ? 1 : 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="bg-gray-900/95 backdrop-blur-xl border border-gray-800/50 rounded-xl p-4 shadow-lg"
    >
      {/* Search */}
      <div className="flex flex-col sm:flex-row items-stretch gap-3 mb-4">
        <div className="relative flex-1">
          <i className="ri-search-line absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
          <input
            type="text"
            placeholder="Search by name, email, or role..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full px-4 py-2.5 pl-11 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
          />
        </div>

        {activeFiltersCount > 0 && (
          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={clearFilters}
            className="px-4 py-2.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg border border-red-500/30 transition-all duration-200 whitespace-nowrap"
          >
            <i className="ri-close-line mr-2"></i>
            Clear ({activeFiltersCount})
          </motion.button>
        )}
      </div>

      {/* Filter Controls */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
        {/* Role Filter */}
        <div>
          <label className="block text-gray-400 font-medium mb-1.5 text-xs">Role</label>
          <select
            value={filters.role}
            onChange={(e) => onFiltersChange({ ...filters, role: e.target.value })}
            className="w-full px-2.5 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:border-red-500 focus:ring-1 focus:ring-red-500/20 transition-all"
          >
            <option value="all">All</option>
            {roles.map(role => (
              <option key={role} value={role}>{getRoleDisplayName(role)}</option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <label className="block text-gray-400 font-medium mb-1.5 text-xs">Status</label>
          <select
            value={filters.status}
            onChange={(e) => onFiltersChange({ ...filters, status: e.target.value })}
            className="w-full px-2.5 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:border-red-500 focus:ring-1 focus:ring-red-500/20 transition-all"
          >
            <option value="all">All</option>
            {statuses.map(status => (
              <option key={status} value={status}>{getStatusDisplayName(status)}</option>
            ))}
          </select>
        </div>

        {/* Department Filter */}
        <div>
          <label className="block text-gray-400 font-medium mb-1.5 text-xs">Department</label>
          <select
            value={filters.department}
            onChange={(e) => onFiltersChange({ ...filters, department: e.target.value })}
            className="w-full px-2.5 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:border-red-500 focus:ring-1 focus:ring-red-500/20 transition-all"
          >
            <option value="all">All</option>
            {departments.map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>

        {/* Contract Type Filter */}
        <div>
          <label className="block text-gray-400 font-medium mb-1.5 text-xs">Contract</label>
          <select
            value={filters.contractType}
            onChange={(e) => onFiltersChange({ ...filters, contractType: e.target.value })}
            className="w-full px-2.5 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:border-red-500 focus:ring-1 focus:ring-red-500/20 transition-all"
          >
            <option value="all">All</option>
            {contractTypes.map(type => (
              <option key={type} value={type}>{CONTRACT_TYPE_LABELS[type]}</option>
            ))}
          </select>
        </div>

        {/* Attendance Status Filter */}
        <div>
          <label className="block text-gray-400 font-medium mb-1.5 text-xs">Attendance</label>
          <select
            value={filters.attendanceStatus}
            onChange={(e) => onFiltersChange({ ...filters, attendanceStatus: e.target.value })}
            className="w-full px-2.5 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:border-red-500 focus:ring-1 focus:ring-red-500/20 transition-all"
          >
            <option value="all">All</option>
            {attendanceStatuses.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        {/* Certification Filter */}
        <div>
          <label className="block text-gray-400 font-medium mb-1.5 text-xs">Certs</label>
          <select
            value={filters.certification}
            onChange={(e) => onFiltersChange({ ...filters, certification: e.target.value })}
            className="w-full px-2.5 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:border-red-500 focus:ring-1 focus:ring-red-500/20 transition-all"
          >
            <option value="all">All</option>
            <option value="expiring">Expiring</option>
            <option value="expired">Expired</option>
          </select>
        </div>
      </div>

      {/* Quick Filter Buttons */}
      <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-gray-800/50">
        <span className="text-gray-400 text-xs font-medium mr-1 self-center">Quick:</span>

        {[
          { label: 'Active', filters: { status: 'active' }, icon: 'ri-user-check-line' },
          { label: 'Pending', filters: { status: 'pending' }, icon: 'ri-user-add-line' },
          { label: 'Present', filters: { attendanceStatus: AttendanceStatus.PRESENT }, icon: 'ri-calendar-check-line' },
          { label: 'Absent', filters: { attendanceStatus: AttendanceStatus.ABSENT }, icon: 'ri-calendar-close-line' },
          { label: 'Full Time', filters: { contractType: ContractType.FULL_TIME }, icon: 'ri-briefcase-line' },
          { label: 'Part Time', filters: { contractType: ContractType.PART_TIME }, icon: 'ri-briefcase-2-line' },
          { label: 'Trainers', filters: { role: StaffRoleType.PERSONAL_TRAINER }, icon: 'ri-user-star-line' },
          { label: 'Front Desk', filters: { role: StaffRoleType.FRONT_DESK_ASSOCIATE }, icon: 'ri-customer-service-line' },
          { label: 'Managers', filters: { role: StaffRoleType.GYM_MANAGER }, icon: 'ri-user-settings-line' }
        ].map((quickFilter, index) => (
          <motion.button
            key={quickFilter.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.05 * index }}
            onClick={() => onFiltersChange({ ...filters, ...quickFilter.filters })}
            className="px-2.5 py-1 bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 hover:text-white rounded-md border border-gray-700 hover:border-gray-600 transition-all duration-200 text-xs whitespace-nowrap"
          >
            <i className={`${quickFilter.icon} mr-1`}></i>
            {quickFilter.label}
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}
