"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Users, AlertCircle, Clock, CheckCircle, XCircle } from "lucide-react";
import { api } from "@/lib/api";
import TicketList from "@/components/simple-support/TicketList";
import { SimpleSupportStatus, SimpleSupportPriority } from "@/types/simple-support";

export default function SuperAdminSupportPage() {
  const [statusFilter, setStatusFilter] = useState<SimpleSupportStatus | "all">("all");
  const [priorityFilter, setPriorityFilter] = useState<SimpleSupportPriority | "all">("all");

  // Fetch all tickets (super admin access)
  const {
    data: ticketsData,
    isLoading,
    refetch,
  } = api.simpleSupport.tickets.getAllTickets.useQuery({
    status: statusFilter === "all" ? undefined : statusFilter,
    priority: priorityFilter === "all" ? undefined : priorityFilter,
    limit: 50,
    offset: 0,
  });

  const handleRefresh = () => {
    refetch();
  };

  const tickets = ticketsData?.tickets || [];
  const total = ticketsData?.total || 0;

  // Calculate statistics
  const stats = {
    total,
    open: tickets.filter((t: { status: any; }) => t.status === SimpleSupportStatus.OPEN).length,
    pending: tickets.filter((t: { status: any; }) => t.status === SimpleSupportStatus.PENDING).length,
    resolved: tickets.filter((t: { status: any; }) => t.status === SimpleSupportStatus.RESOLVED).length,
    closed: tickets.filter((t: { status: any; }) => t.status === SimpleSupportStatus.CLOSED).length,
    urgent: tickets.filter((t: { priority: any; }) => t.priority === SimpleSupportPriority.URGENT).length,
    high: tickets.filter((t: { priority: any; }) => t.priority === SimpleSupportPriority.HIGH).length,
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Support Management Dashboard
          </h1>
          <p className="text-gray-600">
            Manage all support tickets across all gyms
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <Users className="h-4 w-4" />
              Total Tickets
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-green-600" />
              Open
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.open}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <Clock className="h-4 w-4 text-yellow-600" />
              Pending
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-blue-600" />
              Resolved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.resolved}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              High Priority
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.high}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Urgent
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.urgent}</div>
            {stats.urgent > 0 && (
              <Badge variant="destructive" className="text-xs mt-1">
                Needs Attention
              </Badge>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4 mb-6">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">
            Status:
          </label>
          <Select
            value={statusFilter}
            onValueChange={(value: SimpleSupportStatus | "all") => setStatusFilter(value)}
          >
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value={SimpleSupportStatus.OPEN}>Open</SelectItem>
              <SelectItem value={SimpleSupportStatus.PENDING}>Pending</SelectItem>
              <SelectItem value={SimpleSupportStatus.RESOLVED}>Resolved</SelectItem>
              <SelectItem value={SimpleSupportStatus.CLOSED}>Closed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">
            Priority:
          </label>
          <Select
            value={priorityFilter}
            onValueChange={(value: SimpleSupportPriority | "all") => setPriorityFilter(value)}
          >
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value={SimpleSupportPriority.URGENT}>Urgent</SelectItem>
              <SelectItem value={SimpleSupportPriority.HIGH}>High</SelectItem>
              <SelectItem value={SimpleSupportPriority.MEDIUM}>Medium</SelectItem>
              <SelectItem value={SimpleSupportPriority.LOW}>Low</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Quick Actions for Urgent Tickets */}
      {stats.urgent > 0 && (
        <Card className="mb-6 border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="text-red-800 flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Urgent Tickets Require Immediate Attention
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-red-700 text-sm mb-3">
              There are {stats.urgent} urgent tickets that need immediate response.
            </p>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                setStatusFilter("all");
                setPriorityFilter(SimpleSupportPriority.URGENT);
              }}
            >
              View Urgent Tickets
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Tickets List */}
      <TicketList
        tickets={tickets}
        isLoading={isLoading}
        userRole="support"
      />

      {/* Support Instructions */}
      {!isLoading && tickets.length === 0 && (
        <Card className="mt-8">
          <CardContent className="text-center py-12">
            <div className="text-gray-500">
              <CheckCircle className="h-16 w-16 mx-auto mb-4 text-green-400" />
              <h3 className="text-lg font-semibold mb-2">
                All Caught Up!
              </h3>
              <p>
                {statusFilter === "all" && priorityFilter === "all"
                  ? "No support tickets to manage at the moment."
                  : "No tickets match the current filters."
                }
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
