/**
 * Gym staff management component
 * Provides comprehensive staff member display with role management and certifications
 */

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Filter,
  MoreVertical,
  Mail,
  Award,
  DollarSign,
  Clock,
  Edit,
  UserPlus,
  Download,
  Eye,
  Shield,
  Users,
} from "lucide-react";
import { StaffMember, FilterState, ModalState, LoadingState } from "./types";
import { GymRole, RouterOutputs } from "@/types/types";
import { staggerItem, staggerContainer } from "@/lib/motion-config";
import { api } from "@/trpc/provider";

interface GymStaffProps {
  gymId: string;
}

// Type for staff data from tRPC
type StaffData = RouterOutputs["gym"]["staff"]["getStaff"]["data"];
type StaffStats = RouterOutputs["gym"]["staff"]["getStaffStats"]["data"];
type StaffMemberData = NonNullable<StaffData>["staff"][0];

const GymStaff: React.FC<GymStaffProps> = ({ gymId }) => {
  const [filters, setFilters] = useState<FilterState>({
    search: "",
    status: [],
    role: [],
    sortBy: "name",
    sortOrder: "asc",
  });
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<string[]>([]);
  const [modal, setModal] = useState<ModalState>({ isOpen: false });
  const [showRefreshSuccess, setShowRefreshSuccess] = useState(false);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 300);

    return () => clearTimeout(timer);
  }, [filters.search]);

  // tRPC queries
  const {
    data: staffResponse,
    isLoading,
    error: staffError,
    refetch: refetchStaff,
  } = api.gym.staff.getStaff.useQuery({
    gymId,
    search: debouncedSearch || undefined,
    status: filters.status?.length ? filters.status : undefined,
    roles: filters.role?.length ? (filters.role as GymRole[]) : undefined,
    sortBy: filters.sortBy as "name" | "role" | "startDate" | "salary",
    sortOrder: filters.sortOrder,
    limit: 100,
  });

  const { data: statsResponse, isLoading: isLoadingStats } =
    api.gym.staff.getStaffStats.useQuery({
      gymId,
    });

  const staffMembers = staffResponse?.data?.staff || [];
  const staffStats = statsResponse?.data;

  // Since filtering and sorting is handled by the API, we can use the data directly
  const filteredStaff = staffMembers;

  const handleInviteStaff = () => {
    setModal({ isOpen: true, type: "invite" });
  };

  const handleEditStaff = (staff: StaffMemberData) => {
    setModal({ isOpen: true, type: "edit", data: staff });
  };

  const handleViewStaff = (staff: StaffMemberData) => {
    setModal({ isOpen: true, type: "view", data: staff });
  };

  const handleBulkAction = (action: string) => {
    console.log(`Bulk action: ${action} for staff:`, selectedStaff);
    // Implementation for bulk actions
  };

  const handleRefresh = useCallback(async () => {
    try {
      await refetchStaff();
      setShowRefreshSuccess(true);
      setTimeout(() => setShowRefreshSuccess(false), 2000);
    } catch (error) {
      console.error("Failed to refresh staff data:", error);
    }
  }, [refetchStaff]);

  // Helper function to get display name safely
  const getDisplayName = (staff: StaffMemberData) => {
    return staff.user?.name || staff.user?.email || "Unknown User";
  };

  // Helper function to format date safely
  const formatDate = (date: string | Date | null | undefined) => {
    if (!date) return "Unknown";
    try {
      return new Date(date).toLocaleDateString();
    } catch {
      return "Invalid Date";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800";
      case "inactive":
        return "bg-gray-100 text-gray-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getRoleIcon = (role: GymRole) => {
    switch (role) {
      case GymRole.ADMIN:
        return <Shield className="w-4 h-4" />;
      case GymRole.STAFF:
        return <Users className="w-4 h-4" />;
      default:
        return <Users className="w-4 h-4" />;
    }
  };

  return (
    <motion.div
      className="space-y-6"
      variants={staggerContainer}
      initial="initial"
      animate="animate"
    >
      {/* Success notification */}
      <AnimatePresence>
        {showRefreshSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 right-4 z-50 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg"
          >
            Staff data refreshed successfully!
          </motion.div>
        )}
      </AnimatePresence>
      {/* Header */}
      <motion.div
        className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
        variants={staggerItem}
      >
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Staff Management</h2>
          <p className="text-gray-600">
            Manage your gym staff members, roles, and permissions
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="flex items-center gap-2 px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            <motion.div
              animate={isLoading ? { rotate: 360 } : { rotate: 0 }}
              transition={{
                duration: 1,
                repeat: isLoading ? Infinity : 0,
                ease: "linear",
              }}
            >
              <Users className="w-4 h-4" />
            </motion.div>
            Refresh
          </button>
          <button
            onClick={() => handleBulkAction("export")}
            className="flex items-center gap-2 px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
          <button
            onClick={handleInviteStaff}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            Invite Staff
          </button>
        </div>
      </motion.div>

      {/* Search and Filters */}
      <motion.div
        className="bg-white rounded-lg border border-gray-200 p-4"
        variants={staggerItem}
      >
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search staff by name, email, or role..."
              value={filters.search}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, search: e.target.value }))
              }
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={isLoading}
            />
            {isLoading && debouncedSearch !== filters.search && (
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              </div>
            )}
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <Filter className="w-4 h-4" />
            Filters
          </button>
        </div>

        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mt-4 pt-4 border-t border-gray-200"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Status
                  </label>
                  <select
                    multiple
                    value={filters.status || []}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        status: Array.from(
                          e.target.selectedOptions,
                          (option) => option.value
                        ),
                      }))
                    }
                    className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Role
                  </label>
                  <select
                    multiple
                    value={filters.role || []}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        role: Array.from(
                          e.target.selectedOptions,
                          (option) => option.value
                        ),
                      }))
                    }
                    className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500"
                  >
                    <option value={GymRole.ADMIN}>Admin</option>
                    <option value={GymRole.STAFF}>Staff</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Sort By
                  </label>
                  <select
                    value={filters.sortBy}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        sortBy: e.target.value,
                      }))
                    }
                    className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="name">Name</option>
                    <option value="role">Role</option>
                    <option value="startDate">Start Date</option>
                    <option value="salary">Salary</option>
                  </select>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Bulk Actions */}
      {selectedStaff.length > 0 && (
        <motion.div
          className="bg-blue-50 border border-blue-200 rounded-lg p-4"
          variants={staggerItem}
        >
          <div className="flex items-center justify-between">
            <span className="text-blue-800 font-medium">
              {selectedStaff.length} staff member
              {selectedStaff.length > 1 ? "s" : ""} selected
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleBulkAction("email")}
                className="px-3 py-1 text-blue-700 bg-blue-100 rounded hover:bg-blue-200 transition-colors"
              >
                Send Email
              </button>
              <button
                onClick={() => handleBulkAction("deactivate")}
                className="px-3 py-1 text-red-700 bg-red-100 rounded hover:bg-red-200 transition-colors"
              >
                Deactivate
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Staff List */}
      <motion.div
        className="bg-white rounded-lg border border-gray-200 overflow-hidden"
        variants={staggerItem}
      >
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading staff members...</p>
          </div>
        ) : staffError ? (
          <div className="p-8 text-center">
            <div className="text-red-500 mb-4">
              <Users className="w-12 h-12 mx-auto mb-2" />
              <h3 className="text-lg font-medium">Error loading staff</h3>
              <p className="text-sm text-gray-600 mt-1">
                {staffError.message || "Failed to load staff members"}
              </p>
            </div>
            <button
              onClick={handleRefresh}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : filteredStaff.length === 0 ? (
          <div className="p-8 text-center">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No staff members found
            </h3>
            <p className="text-gray-600 mb-4">
              {filters.search || filters.status?.length || filters.role?.length
                ? "Try adjusting your search or filters"
                : "Get started by inviting your first staff member"}
            </p>
            {!filters.search &&
              !filters.status?.length &&
              !filters.role?.length && (
                <button
                  onClick={handleInviteStaff}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                  Invite Staff Member
                </button>
              )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left">
                    <input
                      type="checkbox"
                      checked={selectedStaff.length === filteredStaff.length}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedStaff(
                            filteredStaff.map((s: StaffMemberData) => s.id)
                          );
                        } else {
                          setSelectedStaff([]);
                        }
                      }}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Staff Member
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Role & Department
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Salary
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredStaff.map((staff: StaffMemberData, index: number) => (
                  <motion.tr
                    key={staff.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedStaff.includes(staff.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedStaff((prev) => [...prev, staff.id]);
                          } else {
                            setSelectedStaff((prev) =>
                              prev.filter((id) => id !== staff.id)
                            );
                          }
                        }}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          {staff.avatar || staff.user.imageUrl ? (
                            <img
                              src={
                                (staff.avatar || staff.user.imageUrl) ??
                                undefined
                              }
                              alt={staff.user.name || "Staff member"}
                              className="h-10 w-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                              <span className="text-sm font-medium text-gray-700">
                                {getDisplayName(staff)
                                  .split(" ")
                                  .map((n: string) => n[0])
                                  .join("")
                                  .toUpperCase() || "?"}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {getDisplayName(staff)}
                          </div>
                          <div className="text-sm text-gray-500">
                            Started {formatDate(staff.startDate)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {getRoleIcon(staff.role as GymRole)}
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {staff.roleDefinition || staff.role}
                          </div>
                          <div className="text-sm text-gray-500">
                            {staff.department}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Mail className="w-3 h-3" />
                          {staff.user.email}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Clock className="w-3 h-3" />
                          {staff.workingHours}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                          staff.status
                        )}`}
                      >
                        {staff.status}
                      </span>
                      {staff.certifications &&
                        staff.certifications.length > 0 && (
                          <div className="flex items-center gap-1 mt-1">
                            <Award className="w-3 h-3 text-yellow-500" />
                            <span className="text-xs text-gray-500">
                              {staff.certifications.length} cert
                              {staff.certifications.length > 1 ? "s" : ""}
                            </span>
                          </div>
                        )}
                    </td>
                    <td className="px-6 py-4">
                      {staff.salary && (
                        <div className="flex items-center gap-1 text-sm text-gray-900">
                          <DollarSign className="w-3 h-3" />
                          {staff.salary.toLocaleString()}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleViewStaff(staff)}
                          className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEditStaff(staff)}
                          className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                          title="Edit Staff"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button className="p-1 text-gray-400 hover:text-gray-600 transition-colors">
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* Stats Summary */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-4 gap-4"
        variants={staggerItem}
      >
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Staff</p>
              <p className="text-2xl font-bold text-gray-900">
                {isLoadingStats ? "..." : staffStats?.totalStaff || 0}
              </p>
            </div>
            <Users className="w-8 h-8 text-blue-600" />
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Staff</p>
              <p className="text-2xl font-bold text-green-600">
                {isLoadingStats ? "..." : staffStats?.activeStaff || 0}
              </p>
            </div>
            <Shield className="w-8 h-8 text-green-600" />
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-yellow-600">
                {isLoadingStats ? "..." : staffStats?.pendingStaff || 0}
              </p>
            </div>
            <Clock className="w-8 h-8 text-yellow-600" />
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Avg. Salary</p>
              <p className="text-2xl font-bold text-gray-900">
                {isLoadingStats
                  ? "..."
                  : staffStats?.avgSalary
                  ? `$${staffStats.avgSalary.toLocaleString()}`
                  : "N/A"}
              </p>
            </div>
            <DollarSign className="w-8 h-8 text-gray-600" />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default GymStaff;
