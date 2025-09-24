"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { 
  Users, 
  FileText, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  XCircle, 
  Eye,
  Filter,
  Search,
  Upload,
  Download,
  TrendingUp,
  Activity,
  Zap,
  BarChart3,
  AlertTriangle
} from "lucide-react";

// UI Components
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// tRPC
import { api } from "@/trpc/provider";

// Types
import { MigrationStatus, MigrationPriority } from "@prisma/client";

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
  [MigrationPriority.LOW]: { label: "Low", color: "text-gray-600", bgColor: "bg-gray-100" },
  [MigrationPriority.NORMAL]: { label: "Normal", color: "text-blue-600", bgColor: "bg-blue-100" },
  [MigrationPriority.HIGH]: { label: "High", color: "text-orange-600", bgColor: "bg-orange-100" },
  [MigrationPriority.URGENT]: { label: "Urgent", color: "text-red-600", bgColor: "bg-red-100" },
};

export default function SuperAdminMigrationsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("overview");
  const [statusFilter, setStatusFilter] = useState<MigrationStatus | "all">("all");
  const [priorityFilter, setPriorityFilter] = useState<MigrationPriority | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  
  // Queries
  const { data: statsData, isLoading: statsLoading, error: statsError } = api.migration.getStats.useQuery();
  const { data: requestsData, isLoading: requestsLoading, error: requestsError } = api.migration.getAllRequests.useQuery({
    status: statusFilter === "all" ? undefined : statusFilter,
    priority: priorityFilter === "all" ? undefined : priorityFilter,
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

  const StatusBadge = ({ status }: { status: MigrationStatus }) => {
    const config = statusConfig[status];
    const Icon = config.icon;
    
    return (
      <Badge variant="secondary" className={`${config.bgColor} ${config.color} hover:${config.bgColor}`}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </Badge>
    );
  };

  const PriorityBadge = ({ priority }: { priority: MigrationPriority }) => {
    const config = priorityConfig[priority];
    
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
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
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
              value={statsData?.pendingRequests || 0}
              icon={Clock}
              color="bg-yellow-500"
              description="Awaiting processing"
            />
            <StatsCard
              title="In Progress"
              value={statsData?.processingRequests || 0}
              icon={Activity}
              color="bg-purple-500"
              description="Being processed"
            />
            <StatsCard
              title="Completed"
              value={statsData?.completedRequests || 0}
              icon={CheckCircle2}
              color="bg-green-500"
              description={`${statsData?.completionRate ? statsData.completionRate.toFixed(1) : '0.0'}% success rate`}
            />
          </div>

          {/* Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <TrendingUp className="w-5 h-5" />
                  <span>Recent Activity</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between py-3 border-b">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-green-100 rounded-full">
                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">New requests this week</p>
                        <p className="text-xs text-gray-500">Last 7 days</p>
                      </div>
                    </div>
                    <span className="font-semibold text-green-600">
                      {statsData?.recentRequests || 0}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between py-3 border-b">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-blue-100 rounded-full">
                        <Upload className="w-4 h-4 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">Total files uploaded</p>
                        <p className="text-xs text-gray-500">All time</p>
                      </div>
                    </div>
                    <span className="font-semibold text-blue-600">
                      {statsData?.totalFiles || 0}
                    </span>
                  </div>
                  
                  {(statsData?.failedRequests ?? 0) > 0 && (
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
                        {statsData?.failedRequests ?? 0}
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
                    Review Pending Requests ({statsData?.pendingRequests || 0})
                  </Button>
                  
                  <Button 
                    className="w-full justify-start" 
                    variant="outline"
                    onClick={() => {
                      setActiveTab("requests");
                      setStatusFilter(MigrationStatus.PROCESSING);
                    }}
                  >
                    <Activity className="w-4 h-4 mr-2" />
                    Monitor Processing ({statsData?.processingRequests || 0})
                  </Button>
                  
                  {(statsData?.failedRequests ?? 0) > 0 && (
                    <Button 
                      className="w-full justify-start" 
                      variant="outline"
                      onClick={() => {
                        setActiveTab("requests");
                        setStatusFilter(MigrationStatus.FAILED);
                      }}
                    >
                      <AlertTriangle className="w-4 h-4 mr-2" />
                      Fix Failed Migrations ({statsData?.failedRequests ?? 0})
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
            <CardContent className="p-4">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      placeholder="Search by title, software, admin name or email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as MigrationStatus | "all")}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      {Object.entries(statusConfig).map(([status, config]) => (
                        <SelectItem key={status} value={status}>
                          {config.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <Select value={priorityFilter} onValueChange={(value) => setPriorityFilter(value as MigrationPriority | "all")}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Filter by priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Priorities</SelectItem>
                      {Object.entries(priorityConfig).map(([priority, config]) => (
                        <SelectItem key={priority} value={priority}>
                          {config.label}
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
                <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  No migration requests found
                </h3>
                <p className="text-gray-600">
                  {requestsData?.requests.length === 0 
                    ? "No migration requests have been submitted yet."
                    : "Try adjusting your search query or filter criteria."
                  }
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>
                  Migration Requests ({requestsData?.total || 0})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Request</TableHead>
                        <TableHead>Admin</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>Files</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRequests.map((request) => (
                        <TableRow key={request.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium text-gray-900">
                                {request.title || 'Untitled'}
                              </div>
                              {request.previousSoftwareName && (
                                <div className="text-sm text-gray-500">
                                  From: {request.previousSoftwareName}
                                </div>
                              )}
                              {request.gym && (
                                <div className="text-sm text-gray-500">
                                  Gym: {request.gym.name}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          
                          <TableCell>
                            <div>
                              <div className="font-medium text-gray-900">
                                {request.requester?.user?.name || 'Unknown'}
                              </div>
                              <div className="text-sm text-gray-500">
                                {request.requester?.user?.email || 'No email'}
                              </div>
                            </div>
                          </TableCell>
                          
                          <TableCell>
                            <StatusBadge status={request.status} />
                            <div className="text-xs text-gray-500 mt-1">
                              {statusConfig[request.status].description}
                            </div>
                          </TableCell>
                          
                          <TableCell>
                            <PriorityBadge priority={request.priority} />
                          </TableCell>
                          
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <FileText className="w-4 h-4 text-gray-400" />
                              <span className="text-sm">
                                {request._count?.uploadedFiles ?? 0} file{(request._count?.uploadedFiles ?? 0) !== 1 ? 's' : ''}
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
                {requestsData && (requestsData.pages ?? 0) > 1 && (
                  <div className="flex items-center justify-between mt-6">
                    <div className="text-sm text-gray-600">
                      Showing {((currentPage - 1) * 15) + 1} to {Math.min(currentPage * 15, requestsData.total ?? 0)} of {requestsData.total ?? 0} requests
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                      >
                        Previous
                      </Button>
                      <span className="text-sm text-gray-600">
                        Page {currentPage} of {requestsData.pages ?? 0}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.min(requestsData.pages ?? 0, prev + 1))}
                        disabled={currentPage === (requestsData.pages ?? 0)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* High Priority Alert */}
      {statsData && ((statsData.pendingRequests ?? 0) > 5 || ((statsData.processingRequests ?? 0) > 0 && (statsData.failedRequests ?? 0) > 0)) && (
        <Alert className="mt-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Action Required:</strong> 
            {(statsData.pendingRequests ?? 0) > 5 && ` ${statsData.pendingRequests} requests are pending review.`}
            {(statsData.failedRequests ?? 0) > 0 && ` ${statsData.failedRequests} migrations have failed and need attention.`}
            Consider prioritizing these to maintain good service levels.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}