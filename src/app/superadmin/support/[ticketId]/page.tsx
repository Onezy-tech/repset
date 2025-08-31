"use client";

import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { toast } from "sonner";
import TicketDetailsPage from "@/components/simple-support/TicketDetailsPage";
import { SendMessageInput, UpdateTicketStatusInput } from "@/types/simple-support";
import { useUser } from "@clerk/nextjs";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

export default function SuperAdminTicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useUser();
  const ticketId = params.ticketId as string;

  // Fetch ticket details
  const {
    data: ticketData,
    isLoading,
    refetch
  } = api.simpleSupport.tickets.getById.useQuery(
    { ticketId },
    { enabled: !!ticketId }
  );

  // Send message mutation
  const sendMessageMutation = api.simpleSupport.messages.send.useMutation({
    onSuccess: () => {
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to send message");
    },
  });

  // Update status mutation (only super admins can change ticket status)
  const updateStatusMutation = api.simpleSupport.tickets.updateStatus.useMutation({
    onSuccess: () => {
      refetch();
      toast.success("Ticket status updated successfully");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update ticket status");
    },
  });

  const handleSendMessage = async (messageData: SendMessageInput) => {
    await sendMessageMutation.mutateAsync(messageData);
  };

  const handleUpdateTicketStatus = async (statusData: UpdateTicketStatusInput) => {
    await updateStatusMutation.mutateAsync(statusData);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-2">Loading ticket details...</span>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!ticketData?.ticket || !user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-gray-500">Ticket not found or access denied.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <TicketDetailsPage
      ticket={ticketData.ticket}
      currentUserId={ticketData.currentUserId}
      currentUserName={user.fullName || user.firstName || 'Support'}
      currentUserRole="SUPERADMIN"
      isSupportUser={true} // Super admins can change ticket status
      onSendMessage={handleSendMessage}
      onUpdateTicketStatus={handleUpdateTicketStatus}
      onRefreshTicket={refetch}
      backUrl="/superadmin/simple-support"
    />
  );
}
