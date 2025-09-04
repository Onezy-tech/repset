"use client";

import TicketDetailsPage from "@/components/simple-support/TicketDetailsPage";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api";
import { SendMessageInput } from "@/types/simple-support";
import { useUser } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

export default function MemberTicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useUser();
  const ticketId = params.ticketId as string;
  const gymId = params.gymId as string;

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

  const handleSendMessage = async (messageData: SendMessageInput) => {
    await sendMessageMutation.mutateAsync(messageData);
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
      ticket={ticketData.ticket as any}
      currentUserId={ticketData.currentUserId}
      currentUserName={user.fullName || user.firstName || 'Member'}
      currentUserRole="MEMBER"
      isSupportUser={false} // Members can't change ticket status, only super admins can
      onSendMessage={handleSendMessage}
      onRefreshTicket={refetch}
      backUrl={`/${gymId}/member/support`}
    />
  );
}
