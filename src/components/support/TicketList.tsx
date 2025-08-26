"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MessageCircle, Clock, User, Plus, Search, AlertCircle } from "lucide-react";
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
  messageCount: number;
  lastMessageAt?: Date;
  originatingRole?: GymRole;
  dashboardContext?: string;
  createdBy: {
    name: string | null;
    email: string;
  };
}

interface TicketListProps {
  tickets: TicketSummary[];
  isLoading?: boolean;
  showCreateButton?: boolean;
  emptyStateMessage?: string;
  emptyStateDescription?: string;
  dashboardContext: "member" | "staff" | "admin" | "superadmin";
  gymId?: string;
  showRoleContext?: boolean;
  onTicketClick?: (ticketId: string) => void;
}

export default function TicketList({
  tickets,
  isLoading = false,
  showCreateButton = true,
  emptyStateMessage = "No tickets yet",
  emptyStateDescription = "You haven't created any support tickets. Create your first ticket to get help.",
  dashboardContext,
  gymId,
  showRoleContext = false,
  onTicketClick,
}: TicketListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<TicketStatus | "ALL">("ALL");
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | "ALL">("ALL");
  const [roleFilter, setRoleFilter] = useState<GymRole | "ALL">("ALL");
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

  const getDashboardTitle = () => {
    switch (dashboardContext) {
      case "member": return "Member Support Tickets";
      case "staff": return "Staff Support Tickets";
      case "admin": return "Admin Support Tickets";
      case "superadmin": return "All Support Tickets";
      default: return "Support Tickets";
    }
  };

  const getDashboardDescription = () => {
    switch (dashboardContext) {
      case "member": return "View and manage your membership support requests";
      case "staff": return "View and manage your staff support requests";
      case "admin": return "View and manage your admin support requests";
      case "superadmin": return "View and manage all support tickets across all roles";
      default: return "View and manage support tickets";
    }
  };

  const filteredTickets = tickets.filter(ticket => {
    const matchesSearch = ticket.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         ticket.ticketNumber.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "ALL" || ticket.status === statusFilter;
    const matchesPriority = priorityFilter === "ALL" || ticket.priority === priorityFilter;
    const matchesRole = roleFilter === "ALL" || ticket.originatingRole === roleFilter;
    
    // For non-superadmin dashboards, only show tickets from the same context
    const matchesContext = dashboardContext === "superadmin" || 
                          ticket.dashboardContext === dashboardContext ||
                          ticket.originatingRole?.toLowerCase() === dashboardContext;
    
    return matchesSearch && matchesStatus && matchesPriority && matchesRole && matchesContext;
  });

  const createTicketUrl = gymId ? `/${gymId}/${dashboardContext}/support/new` : `/${dashboardContext}/support/new`;
  const viewTicketUrl = (ticketId: string) => gymId ? `/${gymId}/${dashboardContext}/support/${ticketId}` : `/${dashboardContext}/support/${ticketId}`;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <div className="h-6 bg-gray-200 rounded w-48 animate-pulse"></div>
            <div className="h-4 bg-gray-200 rounded w-64 animate-pulse"></div>
          </CardHeader>
        </Card>
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-32"></div>
                  <div className="h-6 bg-gray-200 rounded w-64"></div>
                </div>
                <div className="flex gap-2">
                  <div className="h-6 bg-gray-200 rounded w-16"></div>
                  <div className="h-6 bg-gray-200 rounded w-16"></div>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <div className="h-4 bg-gray-200 rounded w-24"></div>
                <div className="h-4 bg-gray-200 rounded w-32"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center gap-2">
                {getDashboardTitle()}
                <Badge variant="outline" className="capitalize">
                  {dashboardContext}
                </Badge>
              </CardTitle>
              <CardDescription>
                {getDashboardDescription()}
              </CardDescription>
            </div>
            {showCreateButton && (
              <Link href={createTicketUrl}>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  New Ticket
                </Button>
              </Link>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search tickets..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={(value: TicketStatus | "ALL") => setStatusFilter(value)}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Status</SelectItem>
                <SelectItem value={TicketStatus.OPEN}>Open</SelectItem>
                <SelectItem value={TicketStatus.PENDING}>Pending</SelectItem>
                <SelectItem value={TicketStatus.RESOLVED}>Resolved</SelectItem>
                <SelectItem value={TicketStatus.CLOSED}>Closed</SelectItem>
              </SelectContent>
            </Select>
            <Select value={priorityFilter} onValueChange={(value: TicketPriority | "ALL") => setPriorityFilter(value)}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Priority</SelectItem>
                <SelectItem value={TicketPriority.LOW}>Low</SelectItem>
                <SelectItem value={TicketPriority.MEDIUM}>Medium</SelectItem>
                <SelectItem value={TicketPriority.HIGH}>High</SelectItem>
                <SelectItem value={TicketPriority.URGENT}>Urgent</SelectItem>
              </SelectContent>
            </Select>
            {showRoleContext && (
              <Select value={roleFilter} onValueChange={(value: GymRole | "ALL") => setRoleFilter(value)}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="Role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Roles</SelectItem>
                  <SelectItem value={GymRole.MEMBER}>Member</SelectItem>
                  <SelectItem value={GymRole.STAFF}>Staff</SelectItem>
                  <SelectItem value={GymRole.ADMIN}>Admin</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tickets List */}
      {filteredTickets.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <MessageCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">{emptyStateMessage}</h3>
            <p className="text-gray-500 mb-6">
              {tickets.length === 0 
                ? `Get started by creating your first ${dashboardContext} support ticket.`
                : "Try adjusting your search or filter criteria."
              }
            </p>
            {showCreateButton && tickets.length === 0 && (
              <Link href={createTicketUrl}>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Ticket
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredTickets.map((ticket) => (
            <Card 
              key={ticket.id} 
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => onTicketClick ? onTicketClick(ticket.id) : window.location.href = viewTicketUrl(ticket.id)}
            >
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className="text-sm font-mono text-gray-500">
                        {ticket.ticketNumber}
                      </span>
                      <Badge variant="outline" className={getStatusColor(ticket.status)}>
                        {ticket.status}
                      </Badge>
                      <Badge variant="outline" className={getPriorityColor(ticket.priority)}>
                        {ticket.priority}
                      </Badge>
                      {showRoleContext && ticket.originatingRole && (
                        <Badge variant="outline" className={getRoleColor(ticket.originatingRole)}>
                          {ticket.originatingRole}
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {ticket.subject}
                    </h3>
                    <div className="flex items-center gap-4 text-sm text-gray-500 flex-wrap">
                      <div className="flex items-center gap-1">
                        <User className="h-4 w-4" />
                        {ticket.createdBy.name || ticket.createdBy.email}
                      </div>
                      <div className="flex items-center gap-1">
                        <MessageCircle className="h-4 w-4" />
                        {ticket.messageCount} messages
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {format(ticket.lastMessageAt || ticket.updatedAt, "MMM d 'at' h:mm a")}
                      </div>
                    </div>
                  </div>
                  {ticket.priority === TicketPriority.URGENT && (
                    <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}