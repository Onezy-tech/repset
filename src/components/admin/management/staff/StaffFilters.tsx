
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
}

export default function StaffFilters({
  searchTerm,
  onSearchChange,
  filters,
  onFiltersChange,
  staff
}: StaffFiltersProps) {
  // Enhanced role filtering using enum-based system
  const roles = Array.from(new Set(staff.map(s => s.role)));
  const enhancedRoles = Object.values(StaffRoleType);
  const statuses = Array.from(new Set(staff.map(s => s.status)));
  const enhancedStatuses = Object.values(StaffStatus);
  const locations = Array.from(new Set(staff.flatMap(s => s.locations || [])));
  const departments = Array.from(new Set(staff.map(s => s.department).filter((dept): dept is string => Boolean(dept))));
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
      className="bg-gray-900/80 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6 sticky top-4 z-30 shadow-lg"
    >
      {/* Search */}
      <div className="flex flex-col lg:flex-row gap-4 mb-4">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Search staff by name, email, or role..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full px-4 py-3 pl-12 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
          />
          <i className="ri-search-line absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500"></i>
          {searchTerm && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 w-6 h-6 flex items-center justify-center text-gray-400 hover:text-white bg-gray-700 hover:bg-gray-600 rounded-full transition-all duration-200"
            >
              <i className="ri-close-line text-sm"></i>
            </button>
          )}
        </div>

        {activeFiltersCount > 0 && (
          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={clearFilters}
            className="px-4 py-3 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg border border-red-500/30 transition-all duration-200 whitespace-nowrap"
          >
            <i className="ri-close-line mr-2"></i>
            Clear Filters ({activeFiltersCount})
          </motion.button>
        )}
      </div>

      {/* Filter Controls */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8 gap-4">
        {/* Role Filter */}
        <div>
          <label className="block text-white font-medium mb-2 text-sm">Role</label>
          <select
            value={filters.role}
            onChange={(e) => onFiltersChange({ ...filters, role: e.target.value })}
            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm pr-8"
          >
            <option value="all">All Roles</option>
            {roles.map(role => (
              <option key={role} value={role}>{getRoleDisplayName(role)}</option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <label className="block text-white font-medium mb-2 text-sm">Status</label>
          <select
            value={filters.status}
            onChange={(e) => onFiltersChange({ ...filters, status: e.target.value })}
            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm pr-8"
          >
            <option value="all">All Status</option>
            {statuses.map(status => (
              <option key={status} value={status}>{getStatusDisplayName(status)}</option>
            ))}
          </select>
        </div>

        {/* Location Filter */}
        <div>
          <label className="block text-white font-medium mb-2 text-sm">Location</label>
          <select
            value={filters.location}
            onChange={(e) => onFiltersChange({ ...filters, location: e.target.value })}
            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm pr-8"
          >
            <option value="all">All Locations</option>
            {locations.map(location => (
              <option key={location} value={location}>{location}</option>
            ))}
          </select>
        </div>

        {/* Shift Filter */}
        <div>
          <label className="block text-white font-medium mb-2 text-sm">Today's Shift</label>
          <select
            value={filters.shift}
            onChange={(e) => onFiltersChange({ ...filters, shift: e.target.value })}
            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm pr-8"
          >
            <option value="all">All Shifts</option>
            <option value="scheduled">Scheduled Today</option>
            <option value="off">Off Today</option>
          </select>
        </div>

        {/* Department Filter */}
        <div>
          <label className="block text-white font-medium mb-2 text-sm">Department</label>
          <select
            value={filters.department}
            onChange={(e) => onFiltersChange({ ...filters, department: e.target.value })}
            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm pr-8"
          >
            <option value="all">All Departments</option>
            {departments.map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>

        {/* Contract Type Filter */}
        <div>
          <label className="block text-white font-medium mb-2 text-sm">Contract Type</label>
          <select
            value={filters.contractType}
            onChange={(e) => onFiltersChange({ ...filters, contractType: e.target.value })}
            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm pr-8"
          >
            <option value="all">All Contracts</option>
            {contractTypes.map(type => (
              <option key={type} value={type}>{CONTRACT_TYPE_LABELS[type]}</option>
            ))}
          </select>
        </div>

        {/* Attendance Status Filter */}
        <div>
          <label className="block text-white font-medium mb-2 text-sm">Attendance Today</label>
          <select
            value={filters.attendanceStatus}
            onChange={(e) => onFiltersChange({ ...filters, attendanceStatus: e.target.value })}
            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm pr-8"
          >
            <option value="all">All Status</option>
            {attendanceStatuses.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        {/* Certification Filter */}
        <div>
          <label className="block text-white font-medium mb-2 text-sm">Certifications</label>
          <select
            value={filters.certification}
            onChange={(e) => onFiltersChange({ ...filters, certification: e.target.value })}
            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm pr-8"
          >
            <option value="all">All Certs</option>
            <option value="expiring">Expiring Soon</option>
            <option value="expired">Expired</option>
          </select>
        </div>
      </div>

      {/* Quick Filter Buttons */}
      <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-gray-800/50">
        <span className="text-gray-400 text-sm font-medium mr-2">Quick filters:</span>

        {[
          { label: 'Active Staff', filters: { status: 'active' }, icon: 'ri-user-check-line' },
          { label: 'Pending Invites', filters: { status: 'pending' }, icon: 'ri-user-add-line' },
          { label: 'Present Today', filters: { attendanceStatus: AttendanceStatus.PRESENT }, icon: 'ri-calendar-check-line' },
          { label: 'Absent Today', filters: { attendanceStatus: AttendanceStatus.ABSENT }, icon: 'ri-calendar-close-line' },
          { label: 'Full Time', filters: { contractType: ContractType.FULL_TIME }, icon: 'ri-briefcase-line' },
          { label: 'Part Time', filters: { contractType: ContractType.PART_TIME }, icon: 'ri-briefcase-2-line' },
          { label: 'Personal Trainers', filters: { role: StaffRoleType.PERSONAL_TRAINER }, icon: 'ri-user-star-line' },
          { label: 'Front Desk', filters: { role: StaffRoleType.FRONT_DESK_ASSOCIATE }, icon: 'ri-customer-service-line' },
          { label: 'Gym Managers', filters: { role: StaffRoleType.GYM_MANAGER }, icon: 'ri-user-settings-line' },
          { label: 'Nutritionists', filters: { role: StaffRoleType.NUTRITIONIST }, icon: 'ri-heart-pulse-line' },
          { label: 'Physiotherapists', filters: { role: StaffRoleType.PHYSIOTHERAPIST }, icon: 'ri-health-book-line' }
        ].map((quickFilter, index) => (
          <motion.button
            key={quickFilter.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 * index }}
            onClick={() => onFiltersChange({ ...filters, ...quickFilter.filters })}
            className="px-3 py-1.5 bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 hover:text-white rounded-lg border border-gray-700 hover:border-gray-600 transition-all duration-200 text-sm whitespace-nowrap"
          >
            <i className={`${quickFilter.icon} mr-1.5`}></i>
            {quickFilter.label}
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}
