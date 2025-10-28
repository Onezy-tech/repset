"use client";

import { format } from "date-fns";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Search,
  TrendingUp,
  Upload,
  User,
  XCircle
} from "lucide-react";
import { useRouter } from "next/navigation";
import React, { useState } from "react";

// UI Components
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
    label: "Pending",
    icon: Clock,
    color: "text-yellow-600",
    bgColor: "bg-yellow-100",
    description: "Waiting for review"
  },
  [MigrationStatus.PROCESSING]: {
    label: "Processing",
    icon: Upload,
    color: "text-blue-600",
    bgColor: "bg-blue-100",
    description: "AI is analyzing files"
  },
  [MigrationStatus.REVIEWING]: {
    label: "Reviewing",
    icon: Eye,
    color: "text-purple-600",
    bgColor: "bg-purple-100",
    description: "Under manual review"
  },
  [MigrationStatus.COMPLETED]: {
    label: "Completed",
    icon: CheckCircle2,
    color: "text-green-600",
    bgColor: "bg-green-100",
    description: "Migration finished"
  },
  [MigrationStatus.FAILED]: {
    label: "Failed",
    icon: XCircle,
    color: "text-red-600",
    bgColor: "bg-red-100",
    description: "Migration encountered errors"
  },
  [MigrationStatus.CANCELLED]: {
    label: "Cancelled",
    icon: XCircle,
    color: "text-gray-600",
    bgColor: "bg-gray-100",
    description: "Migration was cancelled"
  },
};

const priorityConfig = {
  LOW: { label: "Low", color: "text-gray-600", bgColor: "bg-gray-100" },
  MEDIUM: { label: "Medium", color: "text-blue-600", bgColor: "bg-blue-100" },
  HIGH: { label: "High", color: "text-orange-600", bgColor: "bg-orange-100" },
  URGENT: { label: "Urgent", color: "text-red-600", bgColor: "bg-red-100" },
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
    const Icon = config.icon;

    return (
      <Badge variant="secondary" className={`${config.bgColor} ${config.color} hover:${config.bgColor}`}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </Badge>
    );
  };

  const PriorityBadge = ({ priority }: { priority: string }) => {
    const config = priorityConfig[priority as keyof typeof priorityConfig] || priorityConfig.MEDIUM;

    return (
      <Badge variant="outline" className={`${config.bgColor} ${config.color}`}>
        {config.label}
      </Badge>
    );
  };

  const StatsCard = ({ title, value, icon: Icon, color, description }: {
    title: string;
    value: number | string;
    icon: any;
    color: string;
    description?: string;
  }) => (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">{title}</p>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            {description && (
              <p className="text-xs text-gray-500 mt-1">{description}</p>
            )}
          </div>
          <div className={`p-3 rounded-lg ${color}`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );

  // Handle errors
  if (statsError || requestsError) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-center items-center h-64">
          <Alert className="max-w-md">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Error loading migration data:</strong><br />
              {statsError?.message || requestsError?.message || "An unexpected error occurred."}
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  if (statsLoading || requestsLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="h-8 bg-gray-200 rounded animate-pulse mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse"></div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded animate-pulse mb-2"></div>
                    <div className="h-8 bg-gray-200 rounded animate-pulse mb-1"></div>
                    <div className="h-3 bg-gray-200 rounded w-2/3 animate-pulse"></div>
                  </div>
                  <div className="w-12 h-12 bg-gray-200 rounded-lg animate-pulse"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(2)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="h-6 bg-gray-200 rounded animate-pulse"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[...Array(3)].map((_, j) => (
                    <div key={j} className="h-16 bg-gray-200 rounded animate-pulse"></div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Migration Management
        </h1>
        <p className="text-gray-600">
          Review and manage gym data migration requests
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="requests">All Requests</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatsCard
              title="Total Requests"
              value={statsData?.totalRequests || 0}
              icon={FileText}
              color="bg-blue-500"
              description="All migration requests"
            />
            <StatsCard
              title="Pending Review"
              value={statsData?.byStatus?.PENDING || 0}
              icon={Clock}
              color="bg-yellow-500"
              description="Awaiting processing"
            />
            <StatsCard
              title="In Progress"
              value={statsData?.byStatus?.PROCESSING || 0}
              icon={Activity}
              color="bg-purple-500"
              description="Being processed"
            />
            <StatsCard
              title="Completed"
              value={statsData?.byStatus?.COMPLETED || 0}
              icon={CheckCircle2}
              color="bg-green-500"
              description={`${statsData?.byStatus?.COMPLETED && statsData?.totalRequests ? ((statsData.byStatus.COMPLETED / statsData.totalRequests) * 100).toFixed(1) : '0.0'}% success rate`}
            />
          </div>

          {/* Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <TrendingUp className="w-5 h-5" />
                  <span>System Overview</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between py-3 border-b border-gray-100">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-yellow-100 rounded-full">
                        <Clock className="w-4 h-4 text-yellow-600" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">Pending requests</p>
                        <p className="text-xs text-gray-500">Awaiting review</p>
                      </div>
                    </div>
                    <span className="font-semibold text-yellow-600">
                      {statsData?.byStatus?.PENDING || 0}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-3 border-b border-gray-100">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-blue-100 rounded-full">
                        <Upload className="w-4 h-4 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">Processing</p>
                        <p className="text-xs text-gray-500">Currently being analyzed</p>
                      </div>
                    </div>
                    <span className="font-semibold text-blue-600">
                      {statsData?.byStatus?.PROCESSING || 0}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-3 border-b border-gray-100">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-green-100 rounded-full">
                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">Completed</p>
                        <p className="text-xs text-gray-500">Successfully migrated</p>
                      </div>
                    </div>
                    <span className="font-semibold text-green-600">
                      {statsData?.byStatus?.COMPLETED || 0}
                    </span>
                  </div>

                  {(statsData?.byStatus?.FAILED ?? 0) > 0 && (
                    <div className="flex items-center justify-between py-3">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-red-100 rounded-full">
                          <AlertTriangle className="w-4 h-4 text-red-600" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">Failed migrations</p>
                          <p className="text-xs text-gray-500">Need attention</p>
                        </div>
                      </div>
                      <span className="font-semibold text-red-600">
                        {statsData?.byStatus?.FAILED ?? 0}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <BarChart3 className="w-5 h-5" />
                  <span>Quick Actions</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <Button
                    className="w-full justify-start"
                    variant="outline"
                    onClick={() => setActiveTab("requests")}
                  >
                    <Clock className="w-4 h-4 mr-2" />
                    Review Pending Requests ({statsData?.byStatus?.PENDING || 0})
                  </Button>

                  <Button
                    className="w-full justify-start"
                    variant="outline"
                    onClick={() => {
                      setActiveTab("requests");
                      setStatusFilter("PROCESSING" as MigrationStatus);
                    }}
                  >
                    <Activity className="w-4 h-4 mr-2" />
                    Monitor Processing ({statsData?.byStatus?.PROCESSING || 0})
                  </Button>

                  {(statsData?.byStatus?.FAILED ?? 0) > 0 && (
                    <Button
                      className="w-full justify-start"
                      variant="outline"
                      onClick={() => {
                        setActiveTab("requests");
                        setStatusFilter("FAILED" as MigrationStatus);
                      }}
                    >
                      <AlertTriangle className="w-4 h-4 mr-2" />
                      Fix Failed Migrations ({statsData?.byStatus?.FAILED ?? 0})
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="requests" className="space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col space-y-4 lg:space-y-0 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex-1 lg:max-w-md">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      placeholder="Search by title, software, admin name or email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 h-10"
                    />
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as MigrationStatus | "all")}>
                    <SelectTrigger className="w-full sm:w-44 h-10">
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      {Object.entries(statusConfig).map(([status, config]) => (
                        <SelectItem key={status} value={status}>
                          <div className="flex items-center space-x-2">
                            <config.icon className="w-3 h-3" />
                            <span>{config.label}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={priorityFilter} onValueChange={(value) => setPriorityFilter(value)}>
                    <SelectTrigger className="w-full sm:w-44 h-10">
                      <SelectValue placeholder="Filter by priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Priorities</SelectItem>
                      {Object.entries(priorityConfig).map(([priority, config]) => (
                        <SelectItem key={priority} value={priority}>
                          <span className={config.color}>{config.label}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Requests Table */}
          {filteredRequests.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <div className="max-w-md mx-auto">
                  <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No migration requests found
                  </h3>
                  <p className="text-gray-600 mb-6">
                    {requestsData?.requests.length === 0
                      ? "No migration requests have been submitted yet. When gym admins submit migration requests, they will appear here."
                      : "Try adjusting your search query or filter criteria to find the requests you're looking for."
                    }
                  </p>
                  {requestsData?.requests.length === 0 && (
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                      <Button variant="outline" onClick={() => setActiveTab("overview")}>
                        <BarChart3 className="w-4 h-4 mr-2" />
                        View Overview
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader className="pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                  <CardTitle className="text-lg font-semibold">
                    Migration Requests ({requestsData?.totalCount || 0})
                  </CardTitle>
                  <div className="flex items-center space-x-2 mt-2 sm:mt-0">
                    <Badge variant="outline" className="text-xs">
                      Page {currentPage} of {requestsData?.totalPages || 1}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {/* Mobile Card View */}
                <div className="block lg:hidden">
                  <div className="divide-y divide-gray-200">
                    {filteredRequests.map((request) => (
                      <div key={request.id} className="p-4 hover:bg-gray-50 transition-colors">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-gray-900 truncate">
                              {request.title || 'Untitled'}
                            </h4>
                            {request.previousSoftwareName && (
                              <p className="text-sm text-gray-500">
                                From: {request.previousSoftwareName}
                              </p>
                            )}
                            {request.gym && (
                              <p className="text-sm text-gray-500">
                                Gym: {request.gym.name}
                              </p>
                            )}
                          </div>
                          <StatusBadge status={request.status} />
                        </div>

                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-4 text-sm text-gray-600">
                            <div className="flex items-center space-x-1">
                              <User className="w-4 h-4" />
                              <span>{request.requester?.user?.name || 'Unknown'}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <FileText className="w-4 h-4" />
                              <span>{request.uploadedFiles?.length ?? 0}</span>
                            </div>
                          </div>
                          <PriorityBadge priority={request.priority || 'MEDIUM'} />
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="text-xs text-gray-500">
                            {request.createdAt ? format(new Date(request.createdAt), 'MMM d, yyyy h:mm a') : 'N/A'}
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewRequest(request.id)}
                            className="ml-2"
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            Review
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Desktop Table View */}
                <div className="hidden lg:block overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[300px]">Request</TableHead>
                        <TableHead className="w-[200px]">Admin</TableHead>
                        <TableHead className="w-[140px]">Status</TableHead>
                        <TableHead className="w-[100px]">Priority</TableHead>
                        <TableHead className="w-[80px]">Files</TableHead>
                        <TableHead className="w-[120px]">Created</TableHead>
                        <TableHead className="w-[100px]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRequests.map((request) => (
                        <TableRow key={request.id}>
                          <TableCell>
                            <div className="max-w-xs">
                              <div className="font-medium text-gray-900 truncate">
                                {request.title || 'Untitled'}
                              </div>
                              {request.previousSoftwareName && (
                                <div className="text-sm text-gray-500 truncate">
                                  From: {request.previousSoftwareName}
                                </div>
                              )}
                              {request.gym && (
                                <div className="text-sm text-gray-500 truncate">
                                  Gym: {request.gym.name}
                                </div>
                              )}
                            </div>
                          </TableCell>

                          <TableCell>
                            <div className="max-w-xs">
                              <div className="font-medium text-gray-900 truncate">
                                {request.requester?.user?.name || 'Unknown'}
                              </div>
                              <div className="text-sm text-gray-500 truncate">
                                {request.requester?.user?.email || 'No email'}
                              </div>
                            </div>
                          </TableCell>

                          <TableCell>
                            <StatusBadge status={request.status} />
                            <div className="text-xs text-gray-500 mt-1">
                              {statusConfig[request.status as keyof typeof statusConfig].description}
                            </div>
                          </TableCell>

                          <TableCell>
                            <PriorityBadge priority={request.priority || 'MEDIUM'} />
                          </TableCell>

                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <FileText className="w-4 h-4 text-gray-400" />
                              <span className="text-sm">
                                {request.uploadedFiles?.length ?? 0} file{(request.uploadedFiles?.length ?? 0) !== 1 ? 's' : ''}
                              </span>
                            </div>
                          </TableCell>

                          <TableCell>
                            <div className="text-sm text-gray-900">
                              {request.createdAt ? format(new Date(request.createdAt), 'MMM d, yyyy') : 'N/A'}
                            </div>
                            <div className="text-xs text-gray-500">
                              {request.createdAt ? format(new Date(request.createdAt), 'h:mm a') : 'N/A'}
                            </div>
                          </TableCell>

                          <TableCell>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewRequest(request.id)}
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Review
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                {requestsData && (requestsData.totalPages ?? 0) > 1 && (
                  <div className="border-t border-gray-200 px-6 py-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
                      <div className="text-sm text-gray-600">
                        Showing <span className="font-medium">{((currentPage - 1) * 15) + 1}</span> to{' '}
                        <span className="font-medium">{Math.min(currentPage * 15, requestsData.totalCount ?? 0)}</span> of{' '}
                        <span className="font-medium">{requestsData.totalCount ?? 0}</span> requests
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                          disabled={currentPage === 1}
                          className="h-8"
                        >
                          Previous
                        </Button>
                        <div className="flex items-center space-x-1">
                          {Array.from({ length: Math.min(5, requestsData.totalPages ?? 0) }, (_, i) => {
                            const pageNum = i + 1;
                            return (
                              <Button
                                key={pageNum}
                                variant={currentPage === pageNum ? "default" : "outline"}
                                size="sm"
                                onClick={() => setCurrentPage(pageNum)}
                                className="h-8 w-8 p-0"
                              >
                                {pageNum}
                              </Button>
                            );
                          })}
                          {(requestsData.totalPages ?? 0) > 5 && (
                            <React.Fragment key="pagination-end">
                              <span className="text-gray-400">...</span>
                              <Button
                                variant={currentPage === (requestsData.totalPages ?? 0) ? "default" : "outline"}
                                size="sm"
                                onClick={() => setCurrentPage(requestsData.totalPages ?? 0)}
                                className="h-8 w-8 p-0"
                              >
                                {requestsData.totalPages ?? 0}
                              </Button>
                            </React.Fragment>
                          )}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(prev => Math.min(requestsData.totalPages ?? 0, prev + 1))}
                          disabled={currentPage === (requestsData.totalPages ?? 0)}
                          className="h-8"
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* High Priority Alert */}
      {statsData && ((statsData?.byStatus?.PENDING ?? 0) > 5 || ((statsData?.byStatus?.PROCESSING ?? 0) > 0 && (statsData?.byStatus?.FAILED ?? 0) > 0)) && (
        <Alert className="mt-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Action Required:</strong>
            {(statsData?.byStatus?.PENDING ?? 0) > 5 && ` ${statsData?.byStatus?.PENDING} requests are pending review.`}
            {(statsData?.byStatus?.FAILED ?? 0) > 0 && ` ${statsData?.byStatus?.FAILED} migrations have failed and need attention.`}
            Consider prioritizing these to maintain good service levels.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}