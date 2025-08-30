"use client";

import { useState, useCallback } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  MessageSquare,
  Search,
  BarChart3,
  Settings,
  Filter,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TicketSearch, type TicketSearchFilters } from "./TicketSearch";
import { SupportAnalytics, SupportAnalyticsWidget } from "./SupportAnalytics";
import { UnifiedChatInterface } from "./UnifiedChatInterface";
import { UnreadBadge } from "./UnreadBadge";
import { useUnreadMessagesList } from "@/hooks/useUnreadMessages";
import { getStatusColor, getPriorityColor } from "@/lib/support/utils";
import { api } from "@/trpc/provider";

interface SupportDashboardProps {
  dashboardContext: string;
  gymId?: string;
  userRole: string;
  currentUser: {
    id: string;
    name: string;
    email: string;
    imageUrl?: string;
    role: "SUPERADMIN" | "ADMIN" | "STAFF" | "MEMBER";
  };
  className?: string;
}

export function SupportDashboard({
  dashboardContext,
  gymId,
  userRole,
  currentUser,
  className,
}: SupportDashboardProps) {
  const [activeTab, setActiveTab] = useState("tickets");
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [searchFilters, setSearchFilters] = useState<TicketSearchFilters>({});
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Fetch tickets
  const { data: ticketsData, refetch: refetchTickets } =
    api.support.tickets.list.useQuery({
      dashboardContext,
      ...searchFilters,
    });

  const tickets = ticketsData?.success ? ticketsData.data.tickets : [];
  const ticketIds = tickets.map((t) => t.id);

  // Track unread messages
  const { unreadCounts, totalUnreadCount } = useUnreadMessagesList(ticketIds);

  const handleTicketSelect = useCallback((ticketId: string) => {
    setSelectedTicketId(ticketId);
    setActiveTab("chat");
  }, []);

  const handleTicketCreate = useCallback(() => {
    setShowCreateForm(true);
  }, []);

  const handleTicketCreated = useCallback(() => {
    setShowCreateForm(false);
    refetchTickets();
  }, [refetchTickets]);

  const handleSearch = useCallback((filters: TicketSearchFilters) => {
    setSearchFilters(filters);
  }, []);

  const handleClearSearch = useCallback(() => {
    setSearchFilters({});
  }, []);

  const getDashboardTitle = () => {
    switch (dashboardContext) {
      case "member":
        return "Member Support";
      case "staff":
        return "Staff Support";
      case "admin":
        return "Admin Support";
      case "superadmin":
        return "All Support Tickets";
      default:
        return "Support";
    }
  };

  const getDashboardDescription = () => {
    switch (dashboardContext) {
      case "member":
        return "Get help with your membership and gym services";
      case "staff":
        return "Staff support and assistance";
      case "admin":
        return "Administrative support and system help";
      case "superadmin":
        return "Manage all support tickets across all roles";
      default:
        return "Support tickets and assistance";
    }
  };

  const canCreateTickets = dashboardContext !== "superadmin";
  const canViewAnalytics =
    userRole === "SUPERADMIN" || dashboardContext === "superadmin";

  return (
    <div className={cn("h-full flex flex-col", className)}>
      {/* Header */}
      <div className="border-b bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">{getDashboardTitle()}</h1>
            <p className="text-gray-600">{getDashboardDescription()}</p>
          </div>

          <div className="flex items-center gap-2">
            {canCreateTickets && (
              <Button onClick={handleTicketCreate}>
                <Plus className="h-4 w-4 mr-2" />
                New Ticket
              </Button>
            )}

            {totalUnreadCount > 0 && (
              <div className="flex items-center gap-2">
                <UnreadBadge count={totalUnreadCount} />
                <span className="text-sm text-gray-600">unread</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Sidebar - Ticket List */}
        <div className="w-1/3 border-r bg-white flex flex-col">
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="flex-1 flex flex-col"
          >
            <TabsList className="grid w-full grid-cols-3 m-4 mb-0">
              <TabsTrigger value="tickets" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Tickets
                {tickets.length > 0 && (
                  <Badge variant="secondary">{tickets.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="search">
                <Search className="h-4 w-4" />
              </TabsTrigger>
              {canViewAnalytics && (
                <TabsTrigger value="analytics">
                  <BarChart3 className="h-4 w-4" />
                </TabsTrigger>
              )}
            </TabsList>

            <div className="flex-1 flex flex-col min-h-0">
              <TabsContent value="tickets" className="flex-1 flex flex-col m-0">
                <div className="p-4 border-b">
                  <TicketSearch
                    onSearch={handleSearch}
                    onClear={handleClearSearch}
                    defaultFilters={searchFilters}
                  />
                </div>

                <div className="flex-1 overflow-hidden">
                  <TicketList
                    tickets={tickets}
                    selectedTicketId={selectedTicketId}
                    onTicketSelect={handleTicketSelect}
                    unreadCounts={unreadCounts}
                    className="h-full"
                  />
                </div>
              </TabsContent>

              <TabsContent value="search" className="flex-1 m-0 p-4">
                <TicketSearch
                  onSearch={handleSearch}
                  onClear={handleClearSearch}
                  defaultFilters={searchFilters}
                />
              </TabsContent>

              {canViewAnalytics && (
                <TabsContent value="analytics" className="flex-1 m-0 p-4">
                  <SupportAnalyticsWidget dashboardContext={dashboardContext} />
                </TabsContent>
              )}
            </div>
          </Tabs>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col">
          {selectedTicketId ? (
            <div className="h-full flex flex-col">
              <div className="flex items-center justify-between p-4 border-b">
                <h2 className="text-lg font-semibold">Support Conversation</h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedTicketId(null)}
                >
                  Back to Tickets
                </Button>
              </div>
              <div className="flex-1">
                <UnifiedChatInterface
                  ticketId={selectedTicketId}
                  currentUser={currentUser}
                  dashboardContext={dashboardContext}
                  gymId={gymId}
                  className="h-full border-0"
                />
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-gray-50">
              <div className="text-center">
                <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Select a ticket to start chatting
                </h3>
                <p className="text-gray-600 mb-4">
                  Choose a ticket from the list to view the conversation
                </p>
                {canCreateTickets && (
                  <Button onClick={handleTicketCreate}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create New Ticket
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create Ticket Modal/Form would go here */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">Create New Ticket</h2>
            {/* TicketCreateForm component would go here */}
            <div className="flex justify-end gap-2 mt-6">
              <Button
                variant="outline"
                onClick={() => setShowCreateForm(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleTicketCreated}>Create Ticket</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Full-page analytics view
export function SupportAnalyticsPage({
  dashboardContext,
  className,
}: {
  dashboardContext?: string;
  className?: string;
}) {
  return (
    <div className={cn("container mx-auto py-6", className)}>
      <SupportAnalytics dashboardContext={dashboardContext} />
    </div>
  );
}

// Ticket list component
export function TicketList({
  tickets,
  selectedTicketId,
  onTicketSelect,
  unreadCounts = {},
  className,
}: {
  tickets: any[];
  selectedTicketId?: string | null;
  onTicketSelect: (ticketId: string) => void;
  unreadCounts?: Record<string, number>;
  className?: string;
}) {
  if (tickets.length === 0) {
    return (
      <div className={cn("flex items-center justify-center h-full", className)}>
        <div className="text-center">
          <MessageSquare className="h-8 w-8 text-gray-400 mx-auto mb-2" />
          <p className="text-gray-600">No tickets found</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("overflow-y-auto", className)}>
      <div className="divide-y">
        {tickets.map((ticket) => (
          <div
            key={ticket.id}
            onClick={() => onTicketSelect(ticket.id)}
            className={cn(
              "p-4 cursor-pointer hover:bg-gray-50 transition-colors",
              selectedTicketId === ticket.id &&
                "bg-blue-50 border-r-2 border-blue-500"
            )}
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="font-medium text-sm">
                  {ticket.ticketNumber}
                </span>
                <Badge
                  className={getStatusColor(ticket.status)}
                  variant="secondary"
                >
                  {ticket.status}
                </Badge>
                <Badge
                  className={getPriorityColor(ticket.priority)}
                  variant="secondary"
                >
                  {ticket.priority}
                </Badge>
              </div>

              {unreadCounts[ticket.id] > 0 && (
                <UnreadBadge count={unreadCounts[ticket.id]} size="sm" />
              )}
            </div>

            <h4 className="font-medium text-gray-900 mb-1 line-clamp-1">
              {ticket.subject}
            </h4>

            <p className="text-sm text-gray-600 mb-2 line-clamp-2">
              {ticket.description}
            </p>

            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>
                by {ticket.createdBy?.name || ticket.createdBy?.email}
              </span>
              <span>{new Date(ticket.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
