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

export default function MemberSupportPage() {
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

  // Fetch member's tickets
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
      refetch();
      router.push(`/${gymId}/member/support/${data.ticket.id}`);
    },
    onError: (error) => {
      // Error handling is done in the CreateTicketModal component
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 p-8">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <SupportHeader
          onNewTicket={handleNewTicket}
          onRefresh={handleRefresh}
        />

        {/* KPI Cards */}
        <div className="mb-8">
          <SupportKPICards
            tickets={tickets as any}
            loading={isLoading}
          />
        </div>

        {/* Filters */}
        <div className="mb-8">
          <SupportFilters
            filters={filters}
            onFiltersChange={setFilters}
          />
        </div>

        {/* Tickets List */}
        <SupportTicketList
          tickets={tickets as any}
          loading={isLoading}
          userRole="member"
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