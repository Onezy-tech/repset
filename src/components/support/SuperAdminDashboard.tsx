"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search, 
  MessageCircle, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  User,
  Calendar,
  Users,
  TrendingUp,
  Activity,
  Settings,
  FileText,
} from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { TicketStatus, TicketPriority, GymRole } from "@/types/support";

interface TicketSummary {
  id: string;
  ticketNumber: string;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  createdAt: Date;
  updatedAt: Date;
  lastMessageAt?: Date;
  originatingRole?: GymRole;
  dashboardContext?: string;
  createdBy: {
    name: string | null;
    email: string;
  };
  messageCount: number;
  assignedTo?: {
    id: string;
    name: string;
    imageUrl?: string;
  };
}

interface SuperAdminDashboardProps {
  tickets: TicketSummary[];
  isLoading?: boolean;
  onSearch?: (query: string) => void;
  onStatusFilter?: (status: string) => void;
  onPriorityFilter?: (priority: string) => void;
  onRoleFilter?: (role: string) => void;
  onSort?: (sortBy: string) => void;
  onAssignTicket?: (ticketId: string, assigneeId: string) => void;
  onUpdateStatus?: (ticketId: string, status: TicketStatus) => void;
  onAddInternalNote?: (ticketId: string, note: string) => void;
}

export default function SuperAdminDashboard({
  tickets,
  isLoading = false,
  onSearch,
  onStatusFilter,
  onPriorityFilter,
  onRoleFilter,
  onSort,
  onAssignTicket,
  onUpdateStatus,
  onAddInternalNote,
}: SuperAdminDashboardProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [selectedTickets, setSelectedTickets] = useState<string[]>([]);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    onSearch?.(value);
  };

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
    onStatusFilter?.(value);
  };

  const handlePriorityChange = (value: string) => {
    setPriorityFilter(value);
    onPriorityFilter?.(value);
  };

  const handleRoleChange = (value: string) => {
    setRoleFilter(value);
    onRoleFilter?.(value);
  };

  const handleSortChange = (value: string) => {
    setSortBy(value);
    onSort?.(value);
  };

  const getStatusColor = (status: TicketStatus) => {
    switch (status) {
      case TicketStatus.OPEN:
        return "bg-green-100 text-green-800";
      case TicketStatus.PENDING:
        return "bg-yellow-100 text-yellow-800";
      case TicketStatus.RESOLVED:
        return "bg-blue-100 text-blue-800";
      case TicketStatus.CLOSED:
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getPriorityColor = (priority: TicketPriority) => {
    switch (priority) {
      case TicketPriority.LOW:
        return "bg-green-100 text-green-800";
      case TicketPriority.MEDIUM:
        return "bg-yellow-100 text-yellow-800";
      case TicketPriority.HIGH:
        return "bg-orange-100 text-orange-800";
      case TicketPriority.URGENT:
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getRoleColor = (role: GymRole) => {
    switch (role) {
      case GymRole.MEMBER:
        return "bg-blue-100 text-blue-800";
      case GymRole.STAFF:
        return "bg-purple-100 text-purple-800";
      case GymRole.ADMIN:
        return "bg-orange-100 text-orange-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status: TicketStatus) => {
    switch (status) {
      case TicketStatus.OPEN:
        return <AlertCircle className="w-4 h-4" />;
      case TicketStatus.PENDING:
        return <Clock className="w-4 h-4" />;
      case TicketStatus.RESOLVED:
        return <CheckCircle className="w-4 h-4" />;
      case TicketStatus.CLOSED:
        return <XCircle className="w-4 h-4" />;
      default:
        return <MessageCircle className="w-4 h-4" />;
    }
  };

  // Calculate role-based statistics
  const roleStats = {
    member: tickets.filter(t => t.originatingRole === GymRole.MEMBER).length,
    staff: tickets.filter(t => t.originatingRole === GymRole.STAFF).length,
    admin: tickets.filter(t => t.originatingRole === GymRole.ADMIN).length,
  };

  const priorityStats = {
    urgent: tickets.filter(t => t.priority === TicketPriority.URGENT).length,
    high: tickets.filter(t => t.priority === TicketPriority.HIGH).length,
    medium: tickets.filter(t => t.priority === TicketPriority.MEDIUM).length,
    low: tickets.filter(t => t.priority === TicketPriority.LOW).length,
  };

  const statusStats = {
    open: tickets.filter(t => t.status === TicketStatus.OPEN).length,
    pending: tickets.filter(t => t.status === TicketStatus.PENDING).length,
    resolved: tickets.filter(t => t.status === TicketStatus.RESOLVED).length,
    closed: tickets.filter(t => t.status === TicketStatus.CLOSED).length,
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="h-4 bg-gray-200 rounded w-20"></div>
                <div className="h-4 w-4 bg-gray-200 rounded"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded w-12"></div>
              </CardContent>
            </Card>
          ))}
        </div>
        
        <Card>
          <CardHeader>
            <div className="h-6 bg-gray-200 rounded w-32 mb-2 animate-pulse"></div>
            <div className="h-4 bg-gray-200 rounded w-48 animate-pulse"></div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between p-4 border rounded-lg animate-pulse">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                    <div>
                      <div className="h-4 bg-gray-200 rounded w-48 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-32"></div>
                    </div>
                  </div>
                  <div className="h-6 bg-gray-200 rounded w-16"></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Role-based Statistics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Member Tickets</CardTitle>
            <Users className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{roleStats.member}</div>
            <p className="text-xs text-muted-foreground">From member dashboards</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Staff Tickets</CardTitle>
            <Activity className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{roleStats.staff}</div>
            <p className="text-xs text-muted-foreground">From staff dashboards</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Admin Tickets</CardTitle>
            <Settings className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{roleStats.admin}</div>
            <p className="text-xs text-muted-foreground">From admin dashboards</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Urgent Priority</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{priorityStats.urgent}</div>
            <p className="text-xs text-muted-foreground">Requires immediate attention</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Dashboard */}
      <Tabs defaultValue="tickets" className="space-y-4">
        <TabsList>
          <TabsTrigger value="tickets">All Tickets</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="internal">Internal Notes</TabsTrigger>
        </TabsList>
        
        <TabsContent value="tickets" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Support Tickets
                <Badge variant="outline">Super Admin View</Badge>
              </CardTitle>
              <CardDescription>
                View and manage all support tickets across all platform roles with full context visibility
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* Enhanced Filters */}
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      placeholder="Search tickets, users, or content..."
                      value={searchQuery}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                
                <Select value={roleFilter} onValueChange={handleRoleChange}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    <SelectItem value="MEMBER">Member</SelectItem>
                    <SelectItem value="STAFF">Staff</SelectItem>
                    <SelectItem value="ADMIN">Admin</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select value={statusFilter} onValueChange={handleStatusChange}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="OPEN">Open</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="RESOLVED">Resolved</SelectItem>
                    <SelectItem value="CLOSED">Closed</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select value={priorityFilter} onValueChange={handlePriorityChange}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Priority</SelectItem>
                    <SelectItem value="URGENT">Urgent</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="LOW">Low</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select value={sortBy} onValueChange={handleSortChange}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest</SelectItem>
                    <SelectItem value="oldest">Oldest</SelectItem>
                    <SelectItem value="updated">Last Updated</SelectItem>
                    <SelectItem value="priority">Priority</SelectItem>
                    <SelectItem value="role">Role</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Enhanced Tickets List */}
              <div className="space-y-4">
                {tickets.length === 0 ? (
                  <div className="text-center py-12">
                    <MessageCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No tickets found</h3>
                    <p className="text-gray-600">
                      {searchQuery || statusFilter !== "all" || priorityFilter !== "all" || roleFilter !== "all"
                        ? "Try adjusting your filters to see more tickets."
                        : "No support tickets have been created yet across all platform roles."}
                    </p>
                  </div>
                ) : (
                  tickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center space-x-4 flex-1">
                        <Avatar className="w-10 h-10">
                          <AvatarFallback>
                            <User className="w-5 h-5" />
                          </AvatarFallback>
                        </Avatar>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 mb-1 flex-wrap">
                            <span className="text-sm font-mono text-gray-500">
                              {ticket.ticketNumber}
                            </span>
                            <Link
                              href={`/superadmin/support/${ticket.id}`}
                              className="text-lg font-medium text-gray-900 hover:text-red-600 transition-colors truncate"
                            >
                              {ticket.subject}
                            </Link>
                            <Badge className={getPriorityColor(ticket.priority)}>
                              {ticket.priority}
                            </Badge>
                            {ticket.originatingRole && (
                              <Badge variant="outline" className={getRoleColor(ticket.originatingRole)}>
                                {ticket.originatingRole}
                              </Badge>
                            )}
                          </div>
                          
                          <div className="flex items-center space-x-4 text-sm text-gray-600 flex-wrap">
                            <span>
                              by {ticket.createdBy.name || ticket.createdBy.email}
                            </span>
                            <span>•</span>
                            <span className="flex items-center">
                              <Calendar className="w-3 h-3 mr-1" />
                              {format(ticket.createdAt, "MMM d, yyyy")}
                            </span>
                            <span>•</span>
                            <span className="flex items-center">
                              <MessageCircle className="w-3 h-3 mr-1" />
                              {ticket.messageCount} messages
                            </span>
                            {ticket.lastMessageAt && (
                              <>
                                <span>•</span>
                                <span>
                                  Last reply {format(ticket.lastMessageAt, "MMM d 'at' h:mm a")}
                                </span>
                              </>
                            )}
                            {ticket.dashboardContext && (
                              <>
                                <span>•</span>
                                <span className="capitalize">
                                  {ticket.dashboardContext} dashboard
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-4">
                        <Badge className={`${getStatusColor(ticket.status)} flex items-center`}>
                          {getStatusIcon(ticket.status)}
                          <span className="ml-1">{ticket.status}</span>
                        </Badge>
                        
                        <Link href={`/superadmin/support/${ticket.id}`}>
                          <Button variant="outline" size="sm">
                            Manage
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="analytics" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Status Distribution
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Open</span>
                    <span className="font-medium">{statusStats.open}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pending</span>
                    <span className="font-medium">{statusStats.pending}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Resolved</span>
                    <span className="font-medium">{statusStats.resolved}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Closed</span>
                    <span className="font-medium">{statusStats.closed}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Role Distribution
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Member Tickets</span>
                    <span className="font-medium">{roleStats.member}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Staff Tickets</span>
                    <span className="font-medium">{roleStats.staff}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Admin Tickets</span>
                    <span className="font-medium">{roleStats.admin}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="internal" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Internal Notes Management
              </CardTitle>
              <CardDescription>
                Add and view internal notes for coordination between super admins
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Internal notes functionality will be available when viewing individual tickets.
                Click "Manage" on any ticket to add internal notes that are only visible to super admins.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}