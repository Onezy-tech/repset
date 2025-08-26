"use client";

import { useUser } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import TicketList from "@/components/support/TicketList";
import TicketStats from "@/components/support/TicketStats";
import SupportErrorBoundary from "@/components/support/SupportErrorBoundary";
import { api } from "@/trpc/provider";
import { TicketStatus, TicketPriority, GymRole } from "@/types/support";

// Loading component for the staff support page
function StaffSupportPageSkeleton() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="mb-8">
        <div className="h-8 bg-gray-200 rounded w-48 mb-2 animate-pulse"></div>
        <div className="h-4 bg-gray-200 rounded w-96 animate-pulse"></div>
      </div>
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-8">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <div className="h-6 bg-gray-200 rounded w-32 animate-pulse"></div>
              <div className="h-4 bg-gray-200 rounded w-24 animate-pulse"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-gray-200 rounded w-16 animate-pulse"></div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="h-5 bg-gray-200 rounded w-64 mb-2 animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded w-48 animate-pulse"></div>
                </div>
                <div className="h-6 bg-gray-200 rounded w-16 animate-pulse"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// Main staff support page content
function StaffSupportPageContent() {
  const { user, isLoaded } = useUser();
  const params = useParams();
  const gymId = params.gymId as string;

  if (!isLoaded) {
    return <StaffSupportPageSkeleton />;
  }

  if (!user) {
    redirect("/sign-in");
  }

  // Fetch tickets using tRPC
  const { data: ticketsData, isLoading: ticketsLoading } = api.support.tickets.list.useQuery({
    page: 1,
    limit: 20,
    dashboardContext: "staff",
  });

  const tickets = ticketsData?.data?.tickets || [];
  
  // Calculate statistics from tickets
  const ticketStats = {
    total: tickets.length,
    open: tickets.filter((t: any) => t.status === "OPEN").length,
    pending: tickets.filter((t: any) => t.status === "PENDING").length,
    resolved: tickets.filter((t: any) => t.status === "RESOLVED").length,
    closed: tickets.filter((t: any) => t.status === "CLOSED").length,
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Staff Support</h1>
        <p className="text-gray-600">
          Get help with staff operations, report issues, or ask questions. Our support team is here to help.
        </p>
      </div>

      {/* Quick Actions */}
      <div className="mb-8">
        <Link href={`/${gymId}/staff/support/new`}>
          <Button size="lg" className="bg-red-600 hover:bg-red-700">
            <Plus className="w-5 h-5 mr-2" />
            Create New Ticket
          </Button>
        </Link>
      </div>

      {/* Ticket Statistics */}
      <div className="mb-8">
        <TicketStats stats={ticketStats} />
      </div>

      {/* Recent Tickets */}
      <TicketList 
        tickets={tickets.map((ticket: any) => ({
          id: ticket.id,
          ticketNumber: ticket.ticketNumber,
          subject: ticket.subject,
          status: ticket.status as TicketStatus,
          priority: ticket.priority as TicketPriority,
          createdAt: new Date(ticket.createdAt),
          updatedAt: new Date(ticket.updatedAt),
          lastMessageAt: ticket.lastMessageAt ? new Date(ticket.lastMessageAt) : undefined,
          originatingRole: ticket.originatingRole as GymRole,
          dashboardContext: ticket.dashboardContext,
          createdBy: {
            name: ticket.createdByUser?.name || "Unknown",
            email: ticket.createdByUser?.email || "unknown@example.com",
          },
          messageCount: ticket._count.messages,
        }))}
        isLoading={ticketsLoading}
        showCreateButton={true}
        emptyStateMessage="No tickets yet"
        emptyStateDescription="You haven't created any support tickets. Create your first ticket to get help with staff operations."
        dashboardContext="staff"
        gymId={gymId}
      />
    </div>
  );
}

export default function StaffSupportPage() {
  return (
    <SupportErrorBoundary>
      <Suspense fallback={<StaffSupportPageSkeleton />}>
        <StaffSupportPageContent />
      </Suspense>
    </SupportErrorBoundary>
  );
}