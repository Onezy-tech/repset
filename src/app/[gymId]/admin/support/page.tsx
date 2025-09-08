"use client";

import CreateTicketModal from "@/components/new-support/CreateTicketModal";
import SupportFilters from "@/components/new-support/SupportFilters";
import SupportHeader from "@/components/new-support/SupportHeader";
import SupportKPICards from "@/components/new-support/SupportKPICards";
import SupportTicketList from "@/components/new-support/SupportTicketList";
import { api } from "@/lib/api";
import { SimpleSupportPriority, SimpleSupportStatus, type CreateTicketInput } from "@/types/simple-support";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

export default function AdminSupportPage() {
  const params = useParams();
  const router = useRouter();
  const gymId = params.gymId as string;

  // State for filters and modal
  const [filters, setFilters] = useState({
    status: "ALL",
    priority: "ALL",
    search: "",
    category: "ALL"
  });
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Build query parameters from filters
  const queryParams = {
    status: filters.status !== "ALL" ? (filters.status as SimpleSupportStatus) : undefined,
    priority: filters.priority !== "ALL" ? (filters.priority as SimpleSupportPriority) : undefined,
    search: filters.search || undefined,
    limit: 20,
    offset: 0,
  };

  // Fetch admin's tickets
  const {
    data: ticketsData,
    isLoading,
    refetch,
  } = api.simpleSupport.tickets.getUserTickets.useQuery(queryParams);

  // Create ticket mutation
  const createTicketMutation = api.simpleSupport.tickets.create.useMutation({
    onSuccess: (data) => {
      toast.success("Support ticket created successfully!");
      refetch();
      router.push(`/${gymId}/admin/support/${data.ticket.id}`);
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create support ticket");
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
      gymId
    });
  };

  const tickets = ticketsData?.tickets || [];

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
          tickets={tickets as any}
          loading={isLoading}
        />

        {/* Filters */}
        <SupportFilters
          filters={filters}
          onFiltersChange={setFilters}
        />

        {/* Tickets List */}
        <SupportTicketList
          tickets={tickets as any}
          loading={isLoading}
          userRole="admin"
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