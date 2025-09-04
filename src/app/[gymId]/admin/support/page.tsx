"use client";

import TicketList from "@/components/simple-support/TicketList";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/lib/api";
import { SimpleSupportStatus } from "@/types/simple-support";
import { Plus, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

export default function AdminSupportPage() {
  const params = useParams();
  const gymId = params.gymId as string;
  const [statusFilter, setStatusFilter] = useState<SimpleSupportStatus | "all">("all");

  // Fetch admin's tickets
  const {
    data: ticketsData,
    isLoading,
    refetch,
  } = api.simpleSupport.tickets.getUserTickets.useQuery({
    status: statusFilter === "all" ? undefined : statusFilter,
    limit: 20,
    offset: 0,
  });

  const handleRefresh = () => {
    refetch();
  };

  const tickets = ticketsData?.tickets || [];
  const total = ticketsData?.total || 0;

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Admin Support
          </h1>
          <p className="text-gray-600">
            Get help with admin operations and platform issues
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
          
          <Link href={`/${gymId}/admin/support/new`}>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Ticket
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Tickets
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{total}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Open Tickets
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {tickets.filter((t: { status: any; }) => t.status === SimpleSupportStatus.OPEN).length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Pending Response
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {tickets.filter((t: { status: any; }) => t.status === SimpleSupportStatus.PENDING).length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Resolved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {tickets.filter((t: { status: any; }) => t.status === SimpleSupportStatus.RESOLVED).length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4 mb-6">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">
            Filter by Status:
          </label>
          <Select
            value={statusFilter}
            onValueChange={(value: SimpleSupportStatus | "all") => setStatusFilter(value)}
          >
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tickets</SelectItem>
              <SelectItem value={SimpleSupportStatus.OPEN}>Open</SelectItem>
              <SelectItem value={SimpleSupportStatus.PENDING}>Pending</SelectItem>
              <SelectItem value={SimpleSupportStatus.RESOLVED}>Resolved</SelectItem>
              <SelectItem value={SimpleSupportStatus.CLOSED}>Closed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tickets List */}
      <TicketList
        tickets={tickets as any}
        isLoading={isLoading}
        userRole="admin"
      />

      {/* Empty State */}
      {!isLoading && tickets.length === 0 && statusFilter === "all" && (
        <Card className="mt-8">
          <CardContent className="text-center py-12">
            <div className="text-gray-500 mb-4">
              <h3 className="text-lg font-semibold mb-2">
                No support tickets yet
              </h3>
              <p className="mb-6">
                Need help with admin operations? Create a support ticket and our team will assist you.
              </p>
              <Link href={`/${gymId}/admin/support/new`}>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Ticket
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
