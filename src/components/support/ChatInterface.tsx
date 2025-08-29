"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, User, RefreshCw, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { api } from "@/trpc/provider";
import { toast } from "sonner";
import { TicketDetailHeader } from "./TicketDetailHeader";
import { MessageList } from "./MessageList";
import {
  TicketStatus,
  TicketPriority,
  GymRole,
  MessageType,
} from "@/types/support";
import type {
  TicketStatus as PrismaTicketStatus,
  TicketPriority as PrismaTicketPriority,
  GymRole as PrismaGymRole,
  MessageType as PrismaMessageType,
} from "@prisma/client";

interface Message {
  id: string;
  content: string;
  senderId: string;
  sender: {
    id: string;
    name: string | null;
    email: string;
    imageUrl?: string | null;
  };
  createdAt: Date;
  messageType: PrismaMessageType;
  editedAt?: Date | null;
  editedBy?: string | null;
  replyToId?: string | null;
  attachments?: Array<{
    id: string;
    fileName: string;
    fileUrl: string;
    fileSize: number;
    mimeType: string;
  }>;
  reactions?: Array<{
    id: string;
    emoji: string;
    userId: string;
    user: {
      id: string;
      name: string | null;
    };
  }>;
}

interface Ticket {
  id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  status: PrismaTicketStatus;
  priority: PrismaTicketPriority;
  category?: string | null;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
  originatingRole: PrismaGymRole;
  dashboardContext: string;
  createdByUser: {
    name: string | null;
    email: string;
  };
  satisfactionScore?: number | null;
  messages?: Message[];
}

interface ChatInterfaceProps {
  ticketId: string;
  currentUser: {
    id: string;
    name?: string | null;
    email: string;
    imageUrl?: string | null;
    platformRoles: string;
  };
  dashboardContext: "member" | "staff" | "admin" | "superadmin";
  gymId?: string;
  onTicketUpdate?: () => void;
  refreshInterval?: number; // Auto-refresh interval in milliseconds
}

export function ChatInterface({
  ticketId,
  currentUser,
  dashboardContext,
  gymId,
  onTicketUpdate,
  refreshInterval = 5000, // Default 5 seconds
}: ChatInterfaceProps) {
  const [newMessage, setNewMessage] = useState("");
  const [isAutoRefreshEnabled, setIsAutoRefreshEnabled] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch ticket data
  const {
    data: ticketData,
    isLoading: isLoadingTicket,
    error: ticketError,
    refetch: refetchTicket,
  } = api.support.tickets.getById.useQuery(
    { ticketId },
    {
      refetchOnWindowFocus: false,
      refetchInterval: isAutoRefreshEnabled ? refreshInterval : false,
    }
  );

  // Fetch messages
  const {
    data: messagesData,
    isLoading: isLoadingMessages,
    error: messagesError,
    refetch: refetchMessages,
  } = api.support.messages.list.useQuery(
    { ticketId, limit: 100 },
    {
      refetchOnWindowFocus: false,
      refetchInterval: isAutoRefreshEnabled ? refreshInterval : false,
      enabled: !!ticketId,
    }
  );

  // Send message mutation
  const sendMessageMutation = api.support.messages.send.useMutation({
    onSuccess: () => {
      setNewMessage("");
      refetchMessages();
      refetchTicket();
      onTicketUpdate?.();
      toast.success("Message sent successfully");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to send message");
    },
  });

  // Update ticket mutation
  const updateTicketMutation = api.support.tickets.update.useMutation({
    onSuccess: () => {
      refetchTicket();
      onTicketUpdate?.();
      toast.success("Ticket updated successfully");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update ticket");
    },
  });

  // Mark messages as read when component mounts or messages change
  const markAsReadMutation = api.support.messages.markAsRead.useMutation();

  useEffect(() => {
    if (messagesData?.data?.messages?.length) {
      markAsReadMutation.mutate({ ticketId });
    }
  }, [messagesData?.data?.messages?.length, ticketId]);

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (messagesData?.data?.messages?.length) {
      scrollToBottom();
    }
  }, [messagesData?.data?.messages?.length, scrollToBottom]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
    }
  }, [newMessage]);

  // Handle manual refresh
  const handleRefresh = useCallback(() => {
    refetchTicket();
    refetchMessages();
  }, [refetchTicket, refetchMessages]);

  // Handle sending messages
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newMessage.trim() || sendMessageMutation.isPending) return;

    sendMessageMutation.mutate({
      ticketId,
      content: newMessage.trim(),
      messageType: MessageType.TEXT,
    });
  };

  // Handle ticket updates
  const handleTicketUpdate = async (updates: {
    subject?: string;
    description?: string;
    status?: PrismaTicketStatus;
    priority?: PrismaTicketPriority;
    category?: string | null;
    tags?: string[];
    satisfactionScore?: number | null;
  }) => {
    // Convert Prisma enums to custom enums for tRPC
    const convertedUpdates: {
      subject?: string;
      description?: string;
      status?: TicketStatus;
      priority?: TicketPriority;
      category?: string;
      tags?: string[];
      satisfactionScore?: number;
    } = {
      // Copy non-enum fields directly, converting null to undefined
      subject: updates.subject,
      description: updates.description,
      category: updates.category ?? undefined,
      tags: updates.tags,
      satisfactionScore: updates.satisfactionScore ?? undefined,
    };

    // Convert status if provided
    if (updates.status) {
      convertedUpdates.status = updates.status as TicketStatus;
    }

    // Convert priority if provided
    if (updates.priority) {
      convertedUpdates.priority = updates.priority as TicketPriority;
    }

    updateTicketMutation.mutate({
      ticketId,
      ...convertedUpdates,
    });
  };

  // Determine permissions
  const ticket = ticketData?.data;
  const messages = messagesData?.data?.messages || [];
  const isCreator = ticket && currentUser.id === ticket.createdByUser.email;
  const isSuperAdmin = currentUser.platformRoles === "SUPERADMIN";
  const canEdit = isCreator || isSuperAdmin;
  const canChangeStatus = isSuperAdmin;
  const isTicketClosed = ticket?.status === "CLOSED";

  // Loading state
  if (isLoadingTicket) {
    return (
      <div className="space-y-6">
        <Card className="animate-pulse">
          <div className="p-6">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </Card>
        <Card className="h-[600px]">
          <div className="p-6">
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse">
                  <div className="flex space-x-3">
                    <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                      <div className="h-16 bg-gray-200 rounded"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    );
  }

  // Error state
  if (ticketError || messagesError) {
    return (
      <Card className="p-6">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Error Loading Ticket
          </h3>
          <p className="text-gray-600 mb-4">
            {ticketError?.message ||
              messagesError?.message ||
              "Something went wrong"}
          </p>
          <Button onClick={handleRefresh} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </Button>
        </div>
      </Card>
    );
  }

  if (!ticket) {
    return (
      <Card className="p-6">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Ticket Not Found
          </h3>
          <p className="text-gray-600">
            The ticket you're looking for doesn't exist or you don't have access
            to it.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Ticket Header */}
      <TicketDetailHeader
        ticket={ticket}
        currentUser={currentUser}
        onUpdate={handleTicketUpdate}
        isUpdating={updateTicketMutation.isPending}
        canEdit={canEdit}
        canChangeStatus={canChangeStatus}
      />

      {/* Chat Interface */}
      <Card className="h-[600px] flex flex-col">
        {/* Chat Header with Controls */}
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">Conversation</h3>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isLoadingMessages}
            >
              <RefreshCw
                className={`w-4 h-4 ${isLoadingMessages ? "animate-spin" : ""}`}
              />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAutoRefreshEnabled(!isAutoRefreshEnabled)}
              className={
                isAutoRefreshEnabled ? "bg-green-50 text-green-700" : ""
              }
            >
              {isAutoRefreshEnabled ? "Auto-refresh ON" : "Auto-refresh OFF"}
            </Button>
          </div>
        </div>

        {/* Messages */}
        <CardContent className="flex-1 flex flex-col p-0">
          <MessageList
            messages={messages}
            currentUser={currentUser}
            isLoading={isLoadingMessages}
            onRefresh={handleRefresh}
          />
          <div ref={messagesEndRef} />

          {/* Message Input */}
          <div className="border-t p-4">
            <form onSubmit={handleSendMessage} className="flex space-x-2">
              <Textarea
                ref={textareaRef}
                placeholder={
                  isTicketClosed
                    ? "This ticket is closed"
                    : "Type your message..."
                }
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage(e);
                  }
                }}
                className="flex-1 min-h-[40px] max-h-[120px] resize-none"
                disabled={sendMessageMutation.isPending || isTicketClosed}
              />
              <Button
                type="submit"
                disabled={
                  !newMessage.trim() ||
                  sendMessageMutation.isPending ||
                  isTicketClosed
                }
                className="bg-red-600 hover:bg-red-700"
              >
                {sendMessageMutation.isPending ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </form>
            {isTicketClosed && (
              <p className="text-sm text-gray-500 mt-2">
                This ticket is closed. You cannot send new messages.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
