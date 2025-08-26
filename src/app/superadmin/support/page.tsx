"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import TicketList from "@/components/support/TicketList";
import SupportErrorBoundary from "@/components/support/SupportErrorBoundary";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AlertCircle,
  CheckCircle,
  Clock,
  MessageCircle,
  XCircle,
} from "lucide-react";
import {
  TicketSummary,
  TicketStatus,
  TicketPriority,
  GymRole,
} from "@/types/support";

export default function SuperAdminSupportPage() {
  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Mock data for now
  useEffect(() => {
    const loadTickets = async () => {
      try {
        // TODO: Replace with actual tRPC query
        await new Promise((resolve) => setTimeout(resolve, 1000));

        const mockTickets: TicketSummary[] = [
          {
            id: "ticket-1",
            ticketNumber: "TKT-000001",
            subject: "Unable to access gym dashboard",
            status: TicketStatus.OPEN,
            priority: TicketPriority.HIGH,
            createdAt: new Date(Date.now() - 3600000),
            updatedAt: new Date(Date.now() - 1800000),
            lastMessageAt: new Date(Date.now() - 1800000),
            originatingRole: GymRole.ADMIN,
            dashboardContext: "admin",
            createdBy: {
              name: "John Smith",
              email: "john@example.com",
            },
            messageCount: 3,
          },
          {
            id: "ticket-2",
            ticketNumber: "TKT-000002",
            subject: "Payment processing error",
            status: TicketStatus.PENDING,
            priority: TicketPriority.URGENT,
            createdAt: new Date(Date.now() - 7200000),
            updatedAt: new Date(Date.now() - 3600000),
            lastMessageAt: new Date(Date.now() - 3600000),
            originatingRole: GymRole.MEMBER,
            dashboardContext: "member",
            createdBy: {
              name: "Sarah Johnson",
              email: "sarah@example.com",
            },
            messageCount: 5,
          },
          {
            id: "ticket-3",
            ticketNumber: "TKT-000003",
            subject: "Feature request: Dark mode",
            status: TicketStatus.RESOLVED,
            priority: TicketPriority.LOW,
            createdAt: new Date(Date.now() - 86400000),
            updatedAt: new Date(Date.now() - 43200000),
            lastMessageAt: new Date(Date.now() - 43200000),
            originatingRole: GymRole.STAFF,
            dashboardContext: "staff",
            createdBy: {
              name: "Mike Wilson",
              email: "mike@example.com",
            },
            messageCount: 2,
          },
        ];

        setTickets(mockTickets);
      } catch (error) {
        console.error("Error loading tickets:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadTickets();
  }, []);

  // Calculate statistics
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
          tickets={tickets}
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
