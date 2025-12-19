"use client";

import CreateTicketModal from "@/components/new-support/CreateTicketModal";
import SupportFilters from "@/components/new-support/SupportFilters";
import SupportHeader from "@/components/new-support/SupportHeader";
import SupportKPICards from "@/components/new-support/SupportKPICards";
import SupportTicketList from "@/components/new-support/SupportTicketList";
import { api } from "@/lib/api";
import { SimpleSupportPriority, SimpleSupportStatus } from "@/types/simple-support";
import { useState } from "react";

export default function SuperAdminSupportPage() {
  const [filters, setFilters] = useState({
    status: "ALL",
    priority: "ALL",
    search: "",
    category: "ALL"
  });
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Convert filters for API call
  const statusFilter = filters.status === "ALL" ? undefined : filters.status as SimpleSupportStatus;
  const priorityFilter = filters.priority === "ALL" ? undefined : filters.priority as SimpleSupportPriority;

  // Fetch all tickets (super admin access)
  const {
    data: ticketsData,
    isLoading,
    refetch,
  } = api.simpleSupport.tickets.getAllTickets.useQuery({
    status: statusFilter,
    priority: priorityFilter,
    limit: 50,
    offset: 0,
  });

  const handleRefresh = () => {
    refetch();
  };

  const handleNewTicket = () => {
    setIsCreateModalOpen(true);
  };

  const tickets = ticketsData?.tickets || [];

  // Filter tickets by search term if provided
  const filteredTickets = tickets.filter((ticket: any) => {
    if (!filters.search) return true;
    const searchTerm = filters.search.toLowerCase();
    return (
      ticket.subject?.toLowerCase().includes(searchTerm) ||
      ticket.description?.toLowerCase().includes(searchTerm) ||
      ticket.createdByUser?.name?.toLowerCase().includes(searchTerm) ||
      ticket.createdByUser?.email?.toLowerCase().includes(searchTerm) ||
      ticket.ticketNumber?.toString().includes(searchTerm)
    );
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <SupportHeader
          onNewTicket={handleNewTicket}
          onRefresh={handleRefresh}
        />

        {/* KPI Cards */}
        <SupportKPICards
          tickets={filteredTickets as any}
          loading={isLoading}
        />

        {/* Filters */}
        <SupportFilters
          filters={filters}
          onFiltersChange={setFilters}
        />

        {/* Tickets List */}
        <SupportTicketList
          tickets={filteredTickets as any}
          loading={isLoading}
          userRole="support"
          onNewTicket={handleNewTicket}
        />

        {/* Create Ticket Modal */}
        <CreateTicketModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSubmit={async () => {
            // Super admin can create tickets but typically wouldn't
            // This is here for completeness but may not be used
            throw new Error("Super admins typically don't create tickets");
          }}
        />
      </div>
    </div>
  );
}