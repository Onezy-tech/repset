"use client";

import { useRouter, useParams } from "next/navigation";
import { api } from "@/lib/api";
import TicketCreateForm from "@/components/simple-support/TicketCreateForm";
import { CreateTicketInput } from "@/types/simple-support";

export default function AdminCreateTicketPage() {
  const router = useRouter();
  const params = useParams();
  const gymId = params.gymId as string;
  
  // API mutation for creating tickets
  const createTicketMutation = api.simpleSupport.tickets.create.useMutation({
    onSuccess: (data) => {
      // Redirect to the new ticket's detail page
      router.push(`/${gymId}/admin/support/${data.ticket.id}`);
    },
    onError: (error) => {
      console.error("Failed to create ticket:", error);
    },
  });

  const handleCreateTicket = async (ticketData: CreateTicketInput) => {
    // Add gym context
    await createTicketMutation.mutateAsync({
      ...ticketData,
      gymId,
    });
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Create Admin Support Ticket
        </h1>
        <p className="text-gray-600">
          Need help with admin operations? Create a support ticket and our team will assist you.
        </p>
      </div>

      <TicketCreateForm
        onSubmit={handleCreateTicket}
        isLoading={createTicketMutation.isPending}
        gymId={gymId}
      />
    </div>
  );
}
