"use client";

import TicketDetailPage from "@/components/new-support/TicketDetailPage";
import { api } from "@/lib/api";
import { SendMessageInput, UpdateTicketStatusInput } from "@/types/simple-support";
import { useUser } from "@clerk/nextjs";
import { useParams } from "next/navigation";
import { toast } from "sonner";

export default function AdminTicketDetailPage() {
  const params = useParams();
  const { user } = useUser();
  const ticketId = params?.ticketId as string;
  const gymId = params?.gymId as string;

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

  // Update status mutation (admin users can't change status, only super admins)
  const updateStatusMutation = api.simpleSupport.tickets.updateStatus.useMutation({
    onSuccess: () => {
      refetch();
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
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading ticket details...</p>
        </div>
      </div>
    );
  }

  if (!ticketData?.ticket || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="ri-error-warning-line text-2xl text-white"></i>
          </div>
          <p className="text-white text-lg">Ticket not found or access denied.</p>
        </div>
      </div>
    );
  }

  return (
    <TicketDetailPage
      ticket={ticketData.ticket as any}
      currentUserId={ticketData.currentUserId}
      currentUserName={user.fullName || user.firstName || 'Admin'}
      currentUserRole="ADMIN"
      isSupportUser={false} // Admins have limited status management (can reopen closed tickets or mark as resolved)
      onSendMessage={handleSendMessage}
      onUpdateTicketStatus={handleUpdateTicketStatus}
      onRefreshTicket={refetch}
      backUrl={`/${gymId}/admin/support`}
    />
  );
}
