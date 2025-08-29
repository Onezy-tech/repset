"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  Clock,
  User,
  MessageCircle,
  FileText,
  Settings,
  AlertCircle,
  CheckCircle,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { format } from "date-fns";
import { api } from "@/trpc/provider";
import { TicketStatus } from "@/types/support";
import { useRouter } from "next/navigation";

// Import new modular components
import { MessageList } from "@/components/support/MessageList";
import { MessageInput } from "@/components/support/MessageInput";
import { useOptimisticMessages } from "@/hooks/useOptimisticMessages";
import {
  formatTicketData,
  getStatusColor,
  getPriorityColor,
} from "@/utils/supportUtils";

interface Message {
  id: string;
  content: string;
  senderId: string;
  senderName: string;
  senderImageUrl?: string;
  createdAt: string;
  messageType: "TEXT" | "SYSTEM" | "INTERNAL" | "ATTACHMENT";
  attachments?: any[];
}

interface InternalNote {
  id: string;
  content: string;
  authorId: string;
  authorName: string;
  createdAt: string;
}

interface Ticket {
  id: string;
  subject: string;
  status: "OPEN" | "PENDING" | "RESOLVED" | "CLOSED";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  createdAt: string;
  updatedAt: string;
  createdBy: {
    id: string;
    name: string;
    imageUrl?: string;
    role: string;
    email: string;
  };
  messages: Message[];
  internalNotes: InternalNote[];
}

type Props = { ticketId: string };

export default function SuperAdminTicketClient({ ticketId }: Props) {
  const router = useRouter();

  // All state declarations at the top level
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [newInternalNote, setNewInternalNote] = useState("");
  const [activeTab, setActiveTab] = useState("chat");
  const noteTextareaRef = useRef<HTMLTextAreaElement>(null);

  // All hooks declared unconditionally at the top level
  const {
    data: ticketData,
    isLoading,
    error,
  } = api.support.tickets.getById.useQuery({ ticketId });
  const utils = api.useUtils();

  // Get current user ID from the ticket data or context
  const currentUserId = useMemo(() => {
    // For super admin, we can use a consistent identifier
    // In a real app, this would come from auth context
    return "superadmin-user";
  }, []);

  // Use optimistic messages hook
  const {
    allMessages,
    addOptimisticMessage,
    confirmMessage,
    failMessage,
    updateMessages,
  } = useOptimisticMessages(ticket?.messages || []);

  const sendMessage = api.support.messages.send.useMutation({
    onSuccess: (data) => {
      toast.success("Message sent!");
      // Invalidate and refetch to get updated data
      utils.support.tickets.getById.invalidate({ ticketId });
    },
    onError: (e) => {
      toast.error(e.message || "Failed to send message");
    },
  });

  const addInternalNote = api.support.superAdmin.addInternalNote.useMutation({
    onSuccess: () => {
      setNewInternalNote("");
      toast.success("Internal note added!");
      // Invalidate and refetch to get updated data
      utils.support.tickets.getById.invalidate({ ticketId });
    },
    onError: (e) => toast.error(e.message || "Failed to add note"),
  });

  const updateTicket = api.support.tickets.update.useMutation({
    onSuccess: () => {
      toast.success("Ticket updated successfully!");
      // Invalidate and refetch to get updated data
      utils.support.tickets.getById.invalidate({ ticketId });
    },
    onError: (e) => toast.error(e.message || "Failed to update ticket"),
  });

  // Memoized ticket data processing
  const formattedTicket = useMemo(() => {
    return ticketData?.data ? formatTicketData(ticketData.data) : null;
  }, [ticketData?.data]);

  // Event handlers with useCallback optimization
  const handleSendMessage = useCallback(
    async (messageData: { content: string; attachments?: any[] }) => {
      if (!messageData.content.trim() || sendMessage.isPending) return;

      // Add optimistic message
      const tempId = addOptimisticMessage(
        {
          content: messageData.content,
          attachments: messageData.attachments,
          messageType: messageData.attachments?.length ? "ATTACHMENT" : "TEXT",
        },
        currentUserId,
        "You"
      );

      try {
        await sendMessage.mutateAsync({
          ticketId,
          content: messageData.content,
          attachments: messageData.attachments,
        });

        // The success handler will invalidate queries and update the UI
        // Remove the optimistic message since real data will come from the query
        confirmMessage(tempId, {
          id: tempId,
          content: messageData.content,
          senderId: currentUserId,
          senderName: "You",
          createdAt: new Date().toISOString(),
          messageType: messageData.attachments?.length ? "ATTACHMENT" : "TEXT",
          attachments: messageData.attachments,
        });
      } catch (error) {
        failMessage(tempId);
      }
    },
    [
      sendMessage,
      ticketId,
      addOptimisticMessage,
      confirmMessage,
      failMessage,
      currentUserId,
    ]
  );

  const handleAddInternalNote = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmedNote = newInternalNote.trim();
      if (
        !trimmedNote ||
        addInternalNote.isPending ||
        trimmedNote.length > 5000
      )
        return;
      addInternalNote.mutate({ ticketId, content: trimmedNote });
    },
    [newInternalNote, addInternalNote, ticketId]
  );

  const handleStatusChange = useCallback(
    (newStatus: TicketStatus) => {
      if (updateTicket.isPending) return;
      updateTicket.mutate({ ticketId, status: newStatus });
    },
    [updateTicket, ticketId]
  );

  // All useEffect hooks organized
  useEffect(() => {
    if (formattedTicket) {
      setTicket(formattedTicket);
      updateMessages(formattedTicket.messages);
    }
  }, [formattedTicket, updateMessages]);

  useEffect(() => {
    const t = noteTextareaRef.current;
    if (t) {
      t.style.height = "auto";
      t.style.height = `${Math.min(t.scrollHeight, 120)}px`;
    }
  }, [newInternalNote]);

  useEffect(() => {
    if (error) {
      toast.error("Failed to load ticket");
    }
  }, [error]);

  // Loading state management
  const isAnyMutationPending =
    sendMessage.isPending ||
    addInternalNote.isPending ||
    updateTicket.isPending;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-48 mb-6" />
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <div className="h-6 bg-gray-200 rounded w-64 mb-2" />
                  <div className="h-4 bg-gray-200 rounded w-32" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex space-x-3">
                        <div className="w-8 h-8 bg-gray-200 rounded-full" />
                        <div className="flex-1">
                          <div className="h-4 bg-gray-200 rounded w-24 mb-2" />
                          <div className="h-16 bg-gray-200 rounded" />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
            <div>
              <Card>
                <CardHeader>
                  <div className="h-6 bg-gray-200 rounded w-32" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="h-4 bg-gray-200 rounded w-16" />
                    <div className="h-4 bg-gray-200 rounded w-20" />
                    <div className="h-4 bg-gray-200 rounded w-24" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Safe data access with defaults
  const messageCount = ticket?.messages?.length ?? 0;
  const notesCount = ticket?.internalNotes?.length ?? 0;
  const ticketStatus = ticket?.status ?? "OPEN";

  if (!ticket && !isLoading) {
    return (
      <div className="text-center py-12">
        <MessageCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Ticket not found
        </h3>
        <p className="text-gray-600 mb-4">
          The ticket you're looking for doesn't exist.
        </p>
        <Link href="/superadmin/support">
          <Button>Back to Support Dashboard</Button>
        </Link>
      </div>
    );
  }

  const getStatusIcon = (status: Ticket["status"]) => {
    switch (status) {
      case "OPEN":
        return <AlertCircle className="w-4 h-4" />;
      case "PENDING":
        return <Clock className="w-4 h-4" />;
      case "RESOLVED":
        return <CheckCircle className="w-4 h-4" />;
      case "CLOSED":
        return <XCircle className="w-4 h-4" />;
      default:
        return <MessageCircle className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/superadmin/support"
          className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Support Dashboard
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">{ticket?.subject}</h1>
        <p className="text-gray-600 mt-2">
          Ticket #{ticket?.id} • Created by {ticket?.createdBy?.name} (
          {ticket?.createdBy?.role}) •{" "}
          {ticket?.createdAt ? format(new Date(ticket.createdAt), "PPP") : ""}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="chat" className="flex items-center">
                <MessageCircle className="w-4 h-4 mr-2" />
                Chat ({messageCount})
              </TabsTrigger>
              <TabsTrigger value="notes" className="flex items-center">
                <FileText className="w-4 h-4 mr-2" />
                Internal Notes ({notesCount})
              </TabsTrigger>
            </TabsList>

            {/* Chat */}
            <TabsContent value="chat">
              <Card className="h-[600px] flex flex-col">
                <CardHeader className="flex-shrink-0 border-b">
                  <CardTitle className="flex items-center justify-between">
                    <span>Customer Conversation</span>
                    <div className="flex items-center space-x-2">
                      <Badge className={getStatusColor(ticketStatus)}>
                        {getStatusIcon(ticketStatus)}
                        <span className="ml-1">{ticketStatus}</span>
                      </Badge>
                      <Badge
                        className={getPriorityColor(
                          ticket?.priority ?? "MEDIUM"
                        )}
                      >
                        {ticket?.priority ?? "MEDIUM"}
                      </Badge>
                    </div>
                  </CardTitle>
                </CardHeader>

                <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
                  {/* Messages List */}
                  <MessageList
                    messages={allMessages}
                    currentUserId={currentUserId}
                    isSupport={true}
                  />

                  {/* Message Input */}
                  <div className="flex-shrink-0">
                    <MessageInput
                      onSendMessage={handleSendMessage}
                      disabled={
                        isAnyMutationPending || ticketStatus === "CLOSED"
                      }
                      placeholder="Type your response to the customer..."
                    />
                    {ticketStatus === "CLOSED" && (
                      <div className="px-4 pb-2">
                        <p className="text-sm text-gray-500">
                          This ticket is closed. Change the status to reopen it.
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Internal Notes */}
            <TabsContent value="notes">
              <Card className="h-[600px] flex flex-col">
                <CardHeader className="flex-shrink-0 border-b">
                  <CardTitle>Internal Notes</CardTitle>
                  <p className="text-sm text-gray-600">
                    These notes are only visible to super admins and are not
                    shown to the customer.
                  </p>
                </CardHeader>

                <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
                  <div className="flex-1 overflow-y-auto px-6">
                    <div className="space-y-4 py-4">
                      {notesCount === 0 ? (
                        <div className="text-center py-8">
                          <FileText className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                          <p className="text-gray-600">No internal notes yet</p>
                        </div>
                      ) : (
                        ticket?.internalNotes?.map((note) => (
                          <div
                            key={note.id}
                            className="bg-blue-50 border border-blue-200 rounded-lg p-4"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-medium text-blue-900">
                                {note.authorName}
                              </span>
                              <span className="text-xs text-blue-600">
                                {format(new Date(note.createdAt), "PPP 'at' p")}
                              </span>
                            </div>
                            <p className="text-sm text-blue-800 whitespace-pre-wrap">
                              {note.content}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Add Note Form */}
                  <div className="flex-shrink-0 border-t p-4">
                    <form
                      onSubmit={handleAddInternalNote}
                      className="flex space-x-2"
                    >
                      <textarea
                        ref={noteTextareaRef}
                        placeholder="Add an internal note for other admins..."
                        value={newInternalNote}
                        onChange={(e) => setNewInternalNote(e.target.value)}
                        className="flex-1 min-h-[40px] max-h-[120px] resize-none border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={isAnyMutationPending}
                      />
                      <Button
                        type="submit"
                        disabled={
                          !newInternalNote.trim() || isAnyMutationPending
                        }
                        variant="outline"
                        className="h-10 w-10 p-0"
                      >
                        {addInternalNote.isPending ? (
                          <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <FileText className="w-4 h-4" />
                        )}
                      </Button>
                    </form>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Settings className="w-5 h-5 mr-2" />
                Ticket Management
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Select value={ticketStatus} onValueChange={handleStatusChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={TicketStatus.OPEN}>
                      <div className="flex items-center">
                        <AlertCircle className="w-4 h-4 mr-2 text-orange-500" />
                        Open
                      </div>
                    </SelectItem>
                    <SelectItem value={TicketStatus.PENDING}>
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-2 text-yellow-500" />
                        Pending
                      </div>
                    </SelectItem>
                    <SelectItem value={TicketStatus.RESOLVED}>
                      <div className="flex items-center">
                        <CheckCircle className="w-4 h-4 mr-2 text-green-500" />
                        Resolved
                      </div>
                    </SelectItem>
                    <SelectItem value={TicketStatus.CLOSED}>
                      <div className="flex items-center">
                        <XCircle className="w-4 h-4 mr-2 text-gray-500" />
                        Closed
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Priority
                </label>
                <Badge
                  className={`${getPriorityColor(
                    ticket?.priority ?? "MEDIUM"
                  )} mt-1`}
                >
                  {ticket?.priority ?? "MEDIUM"}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="w-5 h-5 mr-2" />
                Customer Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-3">
                <Avatar className="w-10 h-10">
                  <AvatarImage src={ticket?.createdBy?.imageUrl} />
                  <AvatarFallback>
                    <User className="w-5 h-5" />
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">
                    {ticket?.createdBy?.name ?? "Unknown"}
                  </p>
                  <p className="text-sm text-gray-600">
                    {ticket?.createdBy?.role ?? "User"}
                  </p>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">
                  Email
                </label>
                <p className="text-sm">
                  {ticket?.createdBy?.email ?? "unknown@example.com"}
                </p>
              </div>

              <Separator />

              <div>
                <label className="text-sm font-medium text-gray-500">
                  Created
                </label>
                <div className="flex items-center mt-1 text-sm">
                  <Clock className="w-4 h-4 mr-2 text-gray-400" />
                  {ticket?.createdAt
                    ? format(new Date(ticket.createdAt), "PPP 'at' p")
                    : "Unknown"}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">
                  Last Updated
                </label>
                <div className="flex items-center mt-1 text-sm">
                  <Clock className="w-4 h-4 mr-2 text-gray-400" />
                  {ticket?.updatedAt
                    ? format(new Date(ticket.updatedAt), "PPP 'at' p")
                    : "Unknown"}
                </div>
              </div>

              <Separator />

              <div>
                <label className="text-sm font-medium text-gray-500">
                  Messages
                </label>
                <div className="flex items-center mt-1 text-sm">
                  <MessageCircle className="w-4 h-4 mr-2 text-gray-400" />
                  {messageCount} messages
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">
                  Internal Notes
                </label>
                <div className="flex items-center mt-1 text-sm">
                  <FileText className="w-4 h-4 mr-2 text-gray-400" />
                  {notesCount} notes
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
