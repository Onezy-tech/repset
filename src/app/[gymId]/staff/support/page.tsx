"use client";

import CreateTicketModal from "@/components/new-support/CreateTicketModal";
import SupportFilters from "@/components/new-support/SupportFilters";
import SupportHeader from "@/components/new-support/SupportHeader";
import SupportKPICards from "@/components/new-support/SupportKPICards";
import SupportTicketList from "@/components/new-support/SupportTicketList";
import { api } from "@/lib/api";
import { CreateTicketInput, SimpleSupportStatus } from "@/types/simple-support";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

export default function StaffSupportPage() {
  const params = useParams();
  const router = useRouter();
  const gymId = params.gymId as string;
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [filters, setFilters] = useState({
    status: "ALL",
    priority: "ALL",
    search: "",
    category: "ALL"
  });

  // Fetch staff's tickets with enhanced filtering
  const {
    data: ticketsData,
    isLoading,
    refetch,
  } = api.simpleSupport.tickets.getUserTickets.useQuery({
    status: filters.status === "ALL" ? undefined : (filters.status as SimpleSupportStatus),
    limit: 20,
    offset: 0,
  });

  // Create ticket mutation
  const createTicketMutation = api.simpleSupport.tickets.create.useMutation({
    onSuccess: (data) => {
      router.push(`/${gymId}/staff/support/${data.ticket.id}`);
      setIsCreateModalOpen(false);
    },
    onError: (error) => {

    },
  });

  const handleRefresh = () => {
    refetch();
  };

  const handleNewTicket = () => {
    setIsCreateModalOpen(true);
  };

  const handleCreateTicket = async (ticketData: CreateTicketInput) => {
    await createTicketMutation.mutateAsync({
      ...ticketData,
      gymId,
    });
  };

  const tickets = ticketsData?.tickets || [];

  // Filter tickets based on search and other filters
  const filteredTickets = tickets.filter(ticket => {
    const matchesSearch = !filters.search ||
      ticket.subject.toLowerCase().includes(filters.search.toLowerCase()) ||
      ticket.description.toLowerCase().includes(filters.search.toLowerCase()) ||
      ticket.createdByUser?.name?.toLowerCase().includes(filters.search.toLowerCase()) ||
      ticket.createdByUser?.email?.toLowerCase().includes(filters.search.toLowerCase());

    const matchesPriority = filters.priority === "ALL" || ticket.priority === filters.priority;

    return matchesSearch && matchesPriority;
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
          userRole="staff"
          onNewTicket={handleNewTicket}
        />

        {/* Create Ticket Modal */}
        <CreateTicketModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSubmit={handleCreateTicket}
          isLoading={createTicketMutation.isPending}
          gymId={gymId}
        />
      </div>
    </div>
  );
}