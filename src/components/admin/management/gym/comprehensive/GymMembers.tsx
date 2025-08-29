/**
 * Gym members management component
 * Provides comprehensive member list with subscription status and payment tracking
 */

import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Filter,
  MoreVertical,
  Activity,
  Clock,
  Edit,
  UserPlus,
  Download,
  Eye,
  MessageCircle,
  CheckCircle,
  XCircle,
  Users,
  TrendingUp,
  DollarSign,
  AlertCircle,
} from "lucide-react";
import { api } from "@/trpc";
import { toast } from "sonner";
import { FilterState, ModalState } from "./types";
import { staggerItem, staggerContainer } from "@/lib/motion-config";
import { GymPlan } from "@/types/types";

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
    createdAt: Date;
    updatedAt: Date;
  };
  gymId: string;
  joinDate: Date;
  status: string;
  avatar: string | null;
  lastCheckIn: Date | null;
  totalVisits: number;
  renewalDate: Date | null;
  paymentStatus: string;
  monthlyVisits: number;
  averageSessionDuration: number;
  plan: {
    id: string;
    name: string;
    price: number;
    gymId: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    benefits: string[];
  } | null;
  subscription: {
    id: string;
    memberId: string;
    planId: string;
    status: string;
    startDate: Date;
    endDate: Date | null;
    autoRenew: boolean;
    createdAt: Date;
    updatedAt: Date;
  } | null;
  createdAt: Date;
  updatedAt: Date;
}

const GymMembers: React.FC<GymMembersProps> = ({ gymId }) => {
  const [filters, setFilters] = useState<FilterState>({
    search: "",
    status: [],
    plan: [],
    sortBy: "name",
    sortOrder: "asc",
  });
  const [showFilters, setShowFilters] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [modal, setModal] = useState<ModalState>({ isOpen: false });

  // Fetch members data
  const {
    data: membersResponse,
    isLoading,
    refetch,
  } = api.gym.members.getMembers.useQuery(
    {
      gymId,
      search: filters.search || undefined,
      status: filters.status?.length ? filters.status : undefined,
      planIds: filters.plan?.length ? filters.plan : undefined,
      sortBy: filters.sortBy as any,
      sortOrder: filters.sortOrder,
      limit: 50,
      offset: 0,
    },
    {
      enabled: !!gymId,
      refetchOnWindowFocus: false,
    }
  );

  // Fetch member statistics
  const { data: statsResponse } = api.gym.members.getMemberStats.useQuery(
    { gymId },
    {
      enabled: !!gymId,
      refetchOnWindowFocus: false,
    }
  );

  // Fetch gym plans for filter options
  const { data: plansResponse } = api.gym.plans.getAll.useQuery(gymId, {
    enabled: !!gymId,
    refetchOnWindowFocus: false,
  });

  const members = membersResponse?.data?.members || [];
  const stats = statsResponse?.data;
  const plans = plansResponse?.plans || [];

  // Filter and sort members (additional client-side filtering if needed)
  const filteredMembers = useMemo(() => {
    return members; // Server-side filtering is already applied
  }, [members]);

  const handleInviteMember = () => {
    setModal({ isOpen: true, type: "invite" });
    // TODO: Implement member invitation modal
  };

  const handleEditMember = (member: Member) => {
    setModal({ isOpen: true, type: "edit", data: member });
    // TODO: Implement member editing modal
  };

  const handleViewMember = (member: Member) => {
    setModal({ isOpen: true, type: "view", data: member });
    // TODO: Implement member details modal
  };

  const handleContactMember = (member: Member) => {
    console.log("Contact member:", member.user.email);
    toast.info(`Contacting ${member.user.name || member.user.email}`);
    // TODO: Implement member communication
  };

  const handleBulkAction = (action: string) => {
    console.log(`Bulk action: ${action} for members:`, selectedMembers);
    toast.info(`${action} action for ${selectedMembers.length} members`);
    // TODO: Implement bulk actions
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800";
      case "expired":
        return "bg-red-100 text-red-800";
      case "suspended":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getPaymentStatusIcon = (status: string) => {
    switch (status) {
      case "paid":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "pending":
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case "failed":
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <AlertCircle className="w-4 h-4 text-gray-500" />;
    }
  };

  const getDaysUntilRenewal = (renewalDate?: Date | null) => {
    if (!renewalDate) return null;
    const today = new Date();
    const renewal = new Date(renewalDate);
    const diffTime = renewal.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getInitials = (name: string | null) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  return (
    <motion.div
      className="space-y-6"
      variants={staggerContainer}
      initial="initial"
      animate="animate"
    >
      {/* Header */}
      <motion.div
        className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
        variants={staggerItem}
      >
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Member Management
          </h2>
          <p className="text-gray-600">
            Manage your gym members, subscriptions, and communications
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => handleBulkAction("export")}
            className="flex items-center gap-2 px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
          <button
            onClick={handleInviteMember}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            Add Member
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
              placeholder="Search members by name, email, or plan..."
              value={filters.search}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, search: e.target.value }))
              }
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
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
                    <option value="expired">Expired</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Plan
                  </label>
                  <select
                    multiple
                    value={filters.plan || []}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        plan: Array.from(
                          e.target.selectedOptions,
                          (option) => option.value
                        ),
                      }))
                    }
                    className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500"
                  >
                    {plans.map((plan: GymPlan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name}
                      </option>
                    ))}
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
                    <option value="joinDate">Join Date</option>
                    <option value="lastCheckIn">Last Check-in</option>
                    <option value="totalVisits">Total Visits</option>
                    <option value="plan">Plan</option>
                  </select>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Bulk Actions */}
      {selectedMembers.length > 0 && (
        <motion.div
          className="bg-blue-50 border border-blue-200 rounded-lg p-4"
          variants={staggerItem}
        >
          <div className="flex items-center justify-between">
            <span className="text-blue-800 font-medium">
              {selectedMembers.length} member
              {selectedMembers.length > 1 ? "s" : ""} selected
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleBulkAction("email")}
                className="px-3 py-1 text-blue-700 bg-blue-100 rounded hover:bg-blue-200 transition-colors"
              >
                Send Email
              </button>
              <button
                onClick={() => handleBulkAction("suspend")}
                className="px-3 py-1 text-yellow-700 bg-yellow-100 rounded hover:bg-yellow-200 transition-colors"
              >
                Suspend
              </button>
              <button
                onClick={() => handleBulkAction("export")}
                className="px-3 py-1 text-gray-700 bg-gray-100 rounded hover:bg-gray-200 transition-colors"
              >
                Export
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Members List */}
      <motion.div
        className="bg-white rounded-lg border border-gray-200 overflow-hidden"
        variants={staggerItem}
      >
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading members...</p>
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="p-8 text-center">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No members found
            </h3>
            <p className="text-gray-600 mb-4">
              {filters.search || filters.status?.length || filters.plan?.length
                ? "Try adjusting your search or filters"
                : "Get started by adding your first member"}
            </p>
            {!filters.search &&
              !filters.status?.length &&
              !filters.plan?.length && (
                <button
                  onClick={handleInviteMember}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                  Add Member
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
                      checked={
                        selectedMembers.length === filteredMembers.length &&
                        filteredMembers.length > 0
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedMembers(
                            filteredMembers.map((m: Member) => m.id)
                          );
                        } else {
                          setSelectedMembers([]);
                        }
                      }}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Member
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Plan & Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Activity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Payment
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Renewal
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredMembers.map((member: Member, index: number) => (
                  <motion.tr
                    key={member.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedMembers.includes(member.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedMembers((prev) => [...prev, member.id]);
                          } else {
                            setSelectedMembers((prev) =>
                              prev.filter((id) => id !== member.id)
                            );
                          }
                        }}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          {member.user.imageUrl ? (
                            <img
                              className="h-10 w-10 rounded-full object-cover"
                              src={member.user.imageUrl}
                              alt={member.user.name || "Member"}
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                              <span className="text-sm font-medium text-gray-700">
                                {getInitials(member.user.name)}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {member.user.name || "Unknown"}
                          </div>
                          <div className="text-sm text-gray-500">
                            {member.user.email}
                          </div>
                          <div className="text-xs text-gray-400">
                            Joined{" "}
                            {new Date(member.joinDate).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="text-sm font-medium text-gray-900">
                          {member.plan?.name || "No Plan"}
                        </div>
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                            member.status
                          )}`}
                        >
                          {member.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Activity className="w-3 h-3" />
                          {member.totalVisits} visits
                        </div>
                        <div className="text-xs text-gray-500">
                          {member.monthlyVisits}/month
                        </div>
                        {member.lastCheckIn && (
                          <div className="text-xs text-gray-400">
                            Last:{" "}
                            {new Date(member.lastCheckIn).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {getPaymentStatusIcon(member.paymentStatus)}
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            ${member.plan?.price || 0}
                          </div>
                          <div className="text-xs text-gray-500 capitalize">
                            {member.paymentStatus}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {member.renewalDate && (
                        <div className="text-sm">
                          <div className="text-gray-900">
                            {new Date(member.renewalDate).toLocaleDateString()}
                          </div>
                          <div
                            className={`text-xs ${
                              getDaysUntilRenewal(member.renewalDate)! <= 7
                                ? "text-red-600"
                                : getDaysUntilRenewal(member.renewalDate)! <= 30
                                ? "text-yellow-600"
                                : "text-gray-500"
                            }`}
                          >
                            {getDaysUntilRenewal(member.renewalDate)} days
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleContactMember(member)}
                          className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                          title="Contact Member"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleViewMember(member)}
                          className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEditMember(member)}
                          className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                          title="Edit Member"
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
              <p className="text-sm text-gray-600">Total Members</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.totalMembers || 0}
              </p>
            </div>
            <Users className="w-8 h-8 text-blue-600" />
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Members</p>
              <p className="text-2xl font-bold text-green-600">
                {stats?.activeMembers || 0}
              </p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Monthly Revenue</p>
              <p className="text-2xl font-bold text-blue-600">
                ${(stats?.monthlyRevenue || 0).toLocaleString()}
              </p>
            </div>
            <DollarSign className="w-8 h-8 text-blue-600" />
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Avg. Visits/Month</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.avgVisitsPerMonth || 0}
              </p>
            </div>
            <TrendingUp className="w-8 h-8 text-gray-600" />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default GymMembers;
