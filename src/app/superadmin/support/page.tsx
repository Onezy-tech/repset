"use client";

import { useRouter } from "next/navigation";
import TicketList from "@/components/support/TicketList";
import SupportErrorBoundary from "@/components/support/SupportErrorBoundary";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertCircle,
  CheckCircle,
  Clock,
  MessageCircle,
  XCircle,
} from "lucide-react";
import { TicketStatus, TicketPriority, GymRole } from "@/types/support";
import { api } from "@/trpc/provider";

export default function SuperAdminSupportPage() {
  const router = useRouter();

  // Fetch tickets using tRPC
  const { data: ticketsData, isLoading } =
    api.support.superAdmin.getDashboard.useQuery({
      page: 1,
      limit: 50,
    });

  const tickets = ticketsData?.data?.tickets || [];
  const pagination = ticketsData?.data?.pagination;

  // Calculate statistics from tickets
  const stats = {
    total: tickets.length,
    open: tickets.filter((t) => t.status === TicketStatus.OPEN).length,
    pending: tickets.filter((t) => t.status === TicketStatus.PENDING).length,
    resolved: tickets.filter((t) => t.status === TicketStatus.RESOLVED).length,
    closed: tickets.filter((t) => t.status === TicketStatus.CLOSED).length,
  };

  return (
    <SupportErrorBoundary>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Super Admin Support Dashboard
          </h1>
          <p className="text-gray-600 mt-2">
            Manage and respond to support tickets from all platform users across
            all roles
          </p>
        </div>

        {/* Statistics Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Tickets
              </CardTitle>
              <MessageCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Open</CardTitle>
              <AlertCircle className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">
                {stats.open}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">
                {stats.pending}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Resolved</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {stats.resolved}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Closed</CardTitle>
              <XCircle className="h-4 w-4 text-gray-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-600">
                {stats.closed}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tickets List with Role Context */}
        <TicketList
          tickets={tickets.map((ticket) => ({
            id: ticket.id,
            ticketNumber: ticket.ticketNumber,
            subject: ticket.subject,
            status: ticket.status as TicketStatus,
            priority: ticket.priority as TicketPriority,
            createdAt: new Date(ticket.createdAt),
            updatedAt: new Date(ticket.updatedAt),
            lastMessageAt: ticket.lastMessageAt
              ? new Date(ticket.lastMessageAt)
              : undefined,
            originatingRole: ticket.originatingRole as GymRole,
            dashboardContext: ticket.dashboardContext,
            createdBy: {
              name: ticket.createdByUser?.name || "Unknown",
              email: ticket.createdByUser?.email || "unknown@example.com",
            },
            messageCount: ticket._count.messages,
          }))}
          isLoading={isLoading}
          showCreateButton={false}
          emptyStateMessage="No tickets found"
          emptyStateDescription="No support tickets have been created yet across all platform roles."
          dashboardContext="superadmin"
          showRoleContext={true}
          onTicketClick={(ticketId) =>
            router.push(`/superadmin/support/${ticketId}`)
          }
        />
      </div>
    </SupportErrorBoundary>
  );
}
