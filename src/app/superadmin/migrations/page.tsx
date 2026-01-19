"use client";

import { format } from "date-fns";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  Eye,
  Upload,
  XCircle
} from "lucide-react";
import { useRouter } from "next/navigation";
import React, { useState } from "react";

// UI Components
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// tRPC
import { api } from "@/trpc/provider";

// Types - Define enum since it's not in Prisma schema yet
enum MigrationStatus {
  PENDING = "PENDING",
  PROCESSING = "PROCESSING",
  REVIEWING = "REVIEWING",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
  CANCELLED = "CANCELLED"
}

const statusConfig = {
  [MigrationStatus.PENDING]: {
    label: "Pending Review",
    icon: Clock,
    color: "text-yellow-400",
    bgColor: "bg-yellow-500/20",
    iconClass: "ri-time-line",
    description: "Submitted and waiting for superadmin review"
  },
  [MigrationStatus.PROCESSING]: {
    label: "AI Processing",
    icon: Upload,
    color: "text-blue-400",
    bgColor: "bg-blue-500/20",
    iconClass: "ri-robot-line",
    description: "AI is analyzing your uploaded files"
  },
  [MigrationStatus.REVIEWING]: {
    label: "Plan Review",
    icon: Eye,
    color: "text-purple-400",
    bgColor: "bg-purple-500/20",
    iconClass: "ri-eye-line",
    description: "Superadmin is reviewing the migration plan"
  },
  [MigrationStatus.COMPLETED]: {
    label: "Completed",
    icon: CheckCircle2,
    color: "text-green-400",
    bgColor: "bg-green-500/20",
    iconClass: "ri-check-double-line",
    description: "Migration completed successfully"
  },
  [MigrationStatus.FAILED]: {
    label: "Failed",
    icon: XCircle,
    color: "text-red-400",
    bgColor: "bg-red-500/20",
    iconClass: "ri-close-circle-line",
    description: "Migration encountered errors"
  },
  [MigrationStatus.CANCELLED]: {
    label: "Cancelled",
    icon: XCircle,
    color: "text-gray-400",
    bgColor: "bg-gray-500/20",
    iconClass: "ri-close-line",
    description: "Migration request was cancelled"
  },
};

const priorityConfig = {
  LOW: { label: "Low", color: "text-gray-400", bgColor: "bg-gray-500/20" },
  MEDIUM: { label: "Medium", color: "text-blue-400", bgColor: "bg-blue-500/20" },
  NORMAL: { label: "Normal", color: "text-yellow-400", bgColor: "bg-yellow-500/20" },
  HIGH: { label: "High", color: "text-orange-400", bgColor: "bg-orange-500/20" },
  URGENT: { label: "Urgent", color: "text-red-400", bgColor: "bg-red-500/20" },
};

export default function SuperAdminMigrationsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("overview");
  const [statusFilter, setStatusFilter] = useState<MigrationStatus | "all">("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // Queries
  const { data: statsData, isLoading: statsLoading, error: statsError } = api.migration.getStats.useQuery();
  const { data: requestsData, isLoading: requestsLoading, error: requestsError } = api.migration.getAllRequests.useQuery({
    status: statusFilter === "all" ? undefined : statusFilter,
    // priority: priorityFilter === "all" ? undefined : priorityFilter, // TODO: Add priority filter to API
    page: currentPage,
    limit: 15,
  });

  const handleViewRequest = (requestId: string) => {
    router.push(`/superadmin/migrations/${requestId}`);
  };

  const filteredRequests = requestsData?.requests?.filter(request =>
    searchQuery === "" ||
    request.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    request.previousSoftwareName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    request.requester?.user?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    request.requester?.user?.email?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const StatusBadge = ({ status }: { status: string }) => {
    const config = statusConfig[status as keyof typeof statusConfig];

    return (
      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${config.bgColor} ${config.color} border border-current/20`}>
        <i className={`${config.iconClass} text-sm`} aria-hidden="true"></i>
        {config.label}
      </div>
    );
  };

  const PriorityBadge = ({ priority }: { priority: string }) => {
    const config = priorityConfig[priority as keyof typeof priorityConfig] || priorityConfig.MEDIUM;

    return (
      <div className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium ${config.bgColor} ${config.color} border border-current/20`}>
        {config.label}
      </div>
    );
  };

  // Handle errors
  if (statsError || requestsError) {
    return (
      <div className="min-h-screen bg-gray-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          <div className="flex justify-center items-center h-64">
            <div className="bg-red-900/20 border border-red-500/30 rounded-xl p-6 max-w-md">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-red-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                  <i className="ri-alert-line text-red-400 text-xl" aria-hidden="true"></i>
                </div>
                <div>
                  <h3 className="text-red-400 font-semibold mb-2">Error loading migration data</h3>
                  <p className="text-gray-300 text-sm">{statsError?.message || requestsError?.message || "An unexpected error occurred."}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (statsLoading || requestsLoading) {
    return (
      <div className="min-h-screen bg-gray-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          <div className="flex flex-col items-center justify-center h-64 lg:h-96">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mb-6">
              <div className="w-8 h-8 border-2 border-red-400 border-t-transparent rounded-full animate-spin" aria-hidden="true"></div>
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">Loading Migration Data</h2>
            <p className="text-gray-400 text-center max-w-md">Please wait while we fetch migration requests...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {/* Header */}
        <header className="mb-8 lg:mb-12">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center">
              <i className="ri-database-2-line text-red-400 text-xl" aria-hidden="true"></i>
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-white">Migration Management</h1>
              <p className="text-gray-400 text-sm lg:text-base">Review and manage gym data migration requests</p>
            </div>
          </div>
        </header>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="requests">All Requests</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0 }}
                whileHover={{ y: -4, scale: 1.02 }}
                className="group relative bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6 hover:border-blue-500/30 transition-all duration-300"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-gradient-to-br from-blue-500 to-blue-600 group-hover:scale-110 transition-transform duration-300">
                      <i className="ri-file-list-line text-white text-xl" aria-hidden="true"></i>
                    </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-white mb-1">{statsData?.totalRequests || 0}</div>
                  <div className="text-sm text-gray-400">Total Requests</div>
                  <div className="text-xs text-gray-500 mt-1">All migration requests</div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                whileHover={{ y: -4, scale: 1.02 }}
                className="group relative bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6 hover:border-yellow-500/30 transition-all duration-300"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-gradient-to-br from-yellow-500 to-yellow-600 group-hover:scale-110 transition-transform duration-300">
                      <i className="ri-time-line text-white text-xl" aria-hidden="true"></i>
                    </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-white mb-1">{statsData?.byStatus?.PENDING || 0}</div>
                  <div className="text-sm text-gray-400">Pending Review</div>
                  <div className="text-xs text-gray-500 mt-1">Awaiting processing</div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                whileHover={{ y: -4, scale: 1.02 }}
                className="group relative bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6 hover:border-purple-500/30 transition-all duration-300"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-gradient-to-br from-purple-500 to-purple-600 group-hover:scale-110 transition-transform duration-300">
                      <i className="ri-robot-line text-white text-xl" aria-hidden="true"></i>
                    </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-white mb-1">{statsData?.byStatus?.PROCESSING || 0}</div>
                  <div className="text-sm text-gray-400">In Progress</div>
                  <div className="text-xs text-gray-500 mt-1">Being processed</div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3 }}
                whileHover={{ y: -4, scale: 1.02 }}
                className="group relative bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6 hover:border-green-500/30 transition-all duration-300"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-gradient-to-br from-green-500 to-green-600 group-hover:scale-110 transition-transform duration-300">
                      <i className="ri-check-double-line text-white text-xl" aria-hidden="true"></i>
                    </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-white mb-1">{statsData?.byStatus?.COMPLETED || 0}</div>
                  <div className="text-sm text-gray-400">Completed</div>
                  <div className="text-xs text-gray-500 mt-1">
                    {statsData?.byStatus?.COMPLETED && statsData?.totalRequests ? ((statsData.byStatus.COMPLETED / statsData.totalRequests) * 100).toFixed(1) : '0.0'}% success rate
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* System Overview */}
              <div className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6">
                <div className="flex items-center gap-2 mb-6">
                  <i className="ri-line-chart-line text-red-400 text-xl" aria-hidden="true"></i>
                  <h3 className="text-lg font-semibold text-white">System Overview</h3>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between py-3 border-b border-gray-700/50">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-yellow-500/20 rounded-full flex items-center justify-center">
                        <i className="ri-time-line text-yellow-400 text-lg" aria-hidden="true"></i>
                      </div>
                      <div>
                        <p className="font-medium text-sm text-white">Pending requests</p>
                        <p className="text-xs text-gray-400">Awaiting review</p>
                      </div>
                    </div>
                    <span className="font-semibold text-yellow-400 text-lg">
                      {statsData?.byStatus?.PENDING || 0}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-3 border-b border-gray-700/50">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-500/20 rounded-full flex items-center justify-center">
                        <i className="ri-robot-line text-blue-400 text-lg" aria-hidden="true"></i>
                      </div>
                      <div>
                        <p className="font-medium text-sm text-white">Processing</p>
                        <p className="text-xs text-gray-400">Currently being analyzed</p>
                      </div>
                    </div>
                    <span className="font-semibold text-blue-400 text-lg">
                      {statsData?.byStatus?.PROCESSING || 0}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-3 border-b border-gray-700/50">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center">
                        <i className="ri-check-double-line text-green-400 text-lg" aria-hidden="true"></i>
                      </div>
                      <div>
                        <p className="font-medium text-sm text-white">Completed</p>
                        <p className="text-xs text-gray-400">Successfully migrated</p>
                      </div>
                    </div>
                    <span className="font-semibold text-green-400 text-lg">
                      {statsData?.byStatus?.COMPLETED || 0}
                    </span>
                  </div>

                  {(statsData?.byStatus?.FAILED ?? 0) > 0 && (
                    <div className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-red-500/20 rounded-full flex items-center justify-center">
                          <i className="ri-alert-line text-red-400 text-lg" aria-hidden="true"></i>
                        </div>
                        <div>
                          <p className="font-medium text-sm text-white">Failed migrations</p>
                          <p className="text-xs text-gray-400">Need attention</p>
                        </div>
                      </div>
                      <span className="font-semibold text-red-400 text-lg">
                        {statsData?.byStatus?.FAILED ?? 0}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6">
                <div className="flex items-center gap-2 mb-6">
                  <i className="ri-flashlight-line text-red-400 text-xl" aria-hidden="true"></i>
                  <h3 className="text-lg font-semibold text-white">Quick Actions</h3>
                </div>
                <div className="space-y-3">
                  <button
                    onClick={() => setActiveTab("requests")}
                    className="w-full bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 hover:border-yellow-500/30 rounded-lg p-4 transition-all duration-200 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                        <i className="ri-time-line text-yellow-400 text-lg" aria-hidden="true"></i>
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-white text-sm">Review Pending Requests</p>
                        <p className="text-xs text-gray-400">{statsData?.byStatus?.PENDING || 0} waiting</p>
                      </div>
                      <i className="ri-arrow-right-line text-gray-400" aria-hidden="true"></i>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab("requests");
                      setStatusFilter("PROCESSING" as MigrationStatus);
                    }}
                    className="w-full bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 hover:border-blue-500/30 rounded-lg p-4 transition-all duration-200 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                        <i className="ri-robot-line text-blue-400 text-lg" aria-hidden="true"></i>
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-white text-sm">Monitor Processing</p>
                        <p className="text-xs text-gray-400">{statsData?.byStatus?.PROCESSING || 0} in progress</p>
                      </div>
                      <i className="ri-arrow-right-line text-gray-400" aria-hidden="true"></i>
                    </div>
                  </button>

                  {(statsData?.byStatus?.FAILED ?? 0) > 0 && (
                    <button
                      onClick={() => {
                        setActiveTab("requests");
                        setStatusFilter("FAILED" as MigrationStatus);
                      }}
                      className="w-full bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 hover:border-red-500/30 rounded-lg p-4 transition-all duration-200 text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center">
                          <i className="ri-alert-line text-red-400 text-lg" aria-hidden="true"></i>
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-white text-sm">Fix Failed Migrations</p>
                          <p className="text-xs text-gray-400">{statsData?.byStatus?.FAILED ?? 0} need attention</p>
                        </div>
                        <i className="ri-arrow-right-line text-gray-400" aria-hidden="true"></i>
                      </div>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="requests" className="space-y-6">
            {/* Filters */}
            <div className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6">
              <div className="flex flex-col space-y-4 lg:space-y-0 lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="flex-1 lg:max-w-md">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search by title, software, admin name or email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500/50 hover:border-gray-600 transition-all duration-200"
                    />
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative w-full sm:w-44">
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as MigrationStatus | "all")}
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500/50 hover:border-gray-600 transition-all duration-200 appearance-none pr-10"
                    >
                      <option value="all">All Statuses</option>
                      {Object.entries(statusConfig).map(([status, config]) => (
                        <option key={status} value={status}>
                          {config.label}
                        </option>
                      ))}
                    </select>
                    <i className="ri-arrow-down-s-line absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" aria-hidden="true"></i>
                  </div>

                  <div className="relative w-full sm:w-44">
                    <select
                      value={priorityFilter}
                      onChange={(e) => setPriorityFilter(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500/50 hover:border-gray-600 transition-all duration-200 appearance-none pr-10"
                    >
                      <option value="all">All Priorities</option>
                      {Object.entries(priorityConfig).map(([priority, config]) => (
                        <option key={priority} value={priority}>
                          {config.label}
                        </option>
                      ))}
                    </select>
                    <i className="ri-arrow-down-s-line absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" aria-hidden="true"></i>
                  </div>
                </div>
              </div>
            </div>

            {/* Requests List */}
            {filteredRequests.length === 0 ? (
              <div className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-12 text-center">
                <div className="max-w-md mx-auto">
                  <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6">
                    <i className="ri-file-list-line text-gray-400 text-3xl" aria-hidden="true"></i>
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-3">
                    No migration requests found
                  </h3>
                  <p className="text-gray-400 mb-8">
                    {requestsData?.requests.length === 0
                      ? "No migration requests have been submitted yet. When gym admins submit migration requests, they will appear here."
                      : "Try adjusting your search query or filter criteria to find the requests you're looking for."
                    }
                  </p>
                  {requestsData?.requests.length === 0 && (
                    <button
                      onClick={() => setActiveTab("overview")}
                      className="px-6 py-3 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-white font-medium rounded-lg transition-all duration-200 inline-flex items-center gap-2"
                    >
                      <i className="ri-dashboard-line" aria-hidden="true"></i>
                      View Overview
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl overflow-hidden">
                <div className="p-6 border-b border-gray-800">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                      <i className="ri-list-check-line text-gray-400" aria-hidden="true"></i>
                      Migration Requests ({requestsData?.totalCount || 0})
                    </h3>
                    <div className="inline-flex items-center px-3 py-1.5 bg-gray-800/50 border border-gray-700/50 rounded-lg text-xs text-gray-300">
                      Page {currentPage} of {requestsData?.totalPages || 1}
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  <div className="space-y-4">
                    {filteredRequests.map((request) => (
                      <div
                        key={request.id}
                        className="bg-gray-800/50 rounded-lg p-6 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200 hover:bg-gray-800/70"
                      >
                        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start gap-4">
                              <div className="w-12 h-12 bg-gray-700 rounded-xl flex items-center justify-center flex-shrink-0">
                                <i className="ri-database-2-line text-gray-400 text-xl" aria-hidden="true"></i>
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="text-white font-semibold mb-2 text-lg">{request.title || 'Untitled'}</h4>
                                {request.previousSoftwareName && (
                                  <p className="text-gray-400 text-sm mb-3">From: <span className="text-gray-300 font-medium">{request.previousSoftwareName}</span></p>
                                )}
                                {request.gym && (
                                  <p className="text-gray-400 text-sm mb-3">Gym: <span className="text-gray-300 font-medium">{request.gym.name}</span></p>
                                )}
                                <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500">
                                  <span className="flex items-center gap-1">
                                    <i className="ri-user-line text-xs" aria-hidden="true"></i>
                                    <span className="text-gray-300">{request.requester?.user?.name || 'Unknown'}</span>
                                  </span>
                                  <span>•</span>
                                  <span className="flex items-center gap-1">
                                    <i className="ri-file-line text-xs" aria-hidden="true"></i>
                                    {request.uploadedFiles?.length ?? 0} files
                                  </span>
                                  <span>•</span>
                                  <span className="flex items-center gap-1">
                                    <i className="ri-calendar-line text-xs" aria-hidden="true"></i>
                                    {request.createdAt ? format(new Date(request.createdAt), 'MMM d, yyyy') : 'N/A'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row xl:flex-col xl:items-end gap-4">
                            <div className="flex flex-wrap items-center gap-3">
                              <StatusBadge status={request.status} />
                              <PriorityBadge priority={request.priority || 'MEDIUM'} />
                            </div>

                            <button
                              onClick={() => handleViewRequest(request.id)}
                              className="px-4 py-2.5 bg-gray-700 hover:bg-gray-600 focus:bg-gray-600 focus:ring-2 focus:ring-gray-500/50 text-white font-medium rounded-lg transition-all duration-200 flex items-center gap-2 whitespace-nowrap"
                            >
                              <i className="ri-eye-line" aria-hidden="true"></i>
                              Review
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pagination */}
                {requestsData && (requestsData.totalPages ?? 0) > 1 && (
                  <div className="border-t border-gray-800 px-6 py-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div className="text-sm text-gray-400">
                        Showing <span className="font-medium text-white">{((currentPage - 1) * 15) + 1}</span> to{' '}
                        <span className="font-medium text-white">{Math.min(currentPage * 15, requestsData.totalCount ?? 0)}</span> of{' '}
                        <span className="font-medium text-white">{requestsData.totalCount ?? 0}</span> requests
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                          disabled={currentPage === 1}
                          className="px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-white font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                        >
                          Previous
                        </button>
                        <div className="flex items-center gap-1">
                          {Array.from({ length: Math.min(5, requestsData.totalPages ?? 0) }, (_, i) => {
                            const pageNum = i + 1;
                            return (
                              <button
                                key={pageNum}
                                onClick={() => setCurrentPage(pageNum)}
                                className={`w-10 h-10 rounded-lg font-medium text-sm transition-all duration-200 ${currentPage === pageNum
                                  ? 'bg-red-500 text-white'
                                  : 'bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-300'
                                  }`}
                              >
                                {pageNum}
                              </button>
                            );
                          })}
                          {(requestsData.totalPages ?? 0) > 5 && (
                            <React.Fragment key="pagination-end">
                              <span className="text-gray-400 px-2">...</span>
                              <button
                                onClick={() => setCurrentPage(requestsData.totalPages ?? 0)}
                                className={`w-10 h-10 rounded-lg font-medium text-sm transition-all duration-200 ${currentPage === (requestsData.totalPages ?? 0)
                                  ? 'bg-red-500 text-white'
                                  : 'bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-300'
                                  }`}
                              >
                                {requestsData.totalPages ?? 0}
                              </button>
                            </React.Fragment>
                          )}
                        </div>
                        <button
                          onClick={() => setCurrentPage(prev => Math.min(requestsData.totalPages ?? 0, prev + 1))}
                          disabled={currentPage === (requestsData.totalPages ?? 0)}
                          className="px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-white font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* High Priority Alert */}
        {statsData && ((statsData?.byStatus?.PENDING ?? 0) > 5 || ((statsData?.byStatus?.PROCESSING ?? 0) > 0 && (statsData?.byStatus?.FAILED ?? 0) > 0)) && (
          <div className="mt-6 bg-orange-500/10 border border-orange-500/20 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-orange-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                <i className="ri-alert-line text-orange-400 text-xl" aria-hidden="true"></i>
              </div>
              <div>
                <h4 className="text-orange-400 font-medium mb-1">Action Required</h4>
                <p className="text-gray-300 text-sm">
                  {(statsData?.byStatus?.PENDING ?? 0) > 5 && `${statsData?.byStatus?.PENDING} requests are pending review. `}
                  {(statsData?.byStatus?.FAILED ?? 0) > 0 && `${statsData?.byStatus?.FAILED} migrations have failed and need attention. `}
                  Consider prioritizing these to maintain good service levels.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}