"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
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
  Send,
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

interface Message {
  id: string;
  content: string;
  senderId: string;
  senderName: string;
  senderImageUrl?: string;
  createdAt: string;
  messageType: "TEXT" | "SYSTEM" | "INTERNAL";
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

// Helper function to format ticket data
const formatTicketData = (data: any): Ticket => {
  return {
    id: data.id,
    subject: data.subject,
    status: data.status as Ticket["status"],
    priority: data.priority as Ticket["priority"],
    createdAt: data.createdAt.toString(),
    updatedAt: data.updatedAt.toString(),
    createdBy: {
      id: data.createdByUser?.id || "unknown",
      name: data.createdByUser?.name || "Unknown",
      imageUrl: data.createdByUser?.imageUrl || undefined,
      role: Array.isArray(data.createdByUser?.platformRoles)
        ? data.createdByUser.platformRoles.join(", ")
        : data.createdByUser?.platformRoles?.toString() || "User",
      email: data.createdByUser?.email || "unknown@example.com",
    },
    messages: data.messages?.map((m: any) => ({
      id: m.id,
      content: m.content,
      senderId: m.senderId,
      senderName: m.sender?.name || m.sender?.email || m.sender?.platformRoles?.join(", ") || "Unknown",
      senderImageUrl: m.sender?.imageUrl || undefined,
      createdAt: m.createdAt.toString(),
      messageType: "TEXT",
    })) || [],
    internalNotes: Array.isArray(data.internalNotes)
      ? data.internalNotes.map((n: any) => ({
          id: n.id,
          content: n.content,
          authorId: n.authorId,
          authorName: n.authorName,
          createdAt: n.createdAt.toString(),
        }))
      : [],
  };
};

export default function SuperAdminTicketClient({ ticketId }: Props) {
  const router = useRouter();
  
  // All state declarations at the top level
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [newInternalNote, setNewInternalNote] = useState("");
  const [activeTab, setActiveTab] = useState("chat");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const noteTextareaRef = useRef<HTMLTextAreaElement>(null);

  // All hooks declared unconditionally at the top level
  const { data: ticketData, isLoading, error } = api.support.tickets.getById.useQuery({ ticketId });

  const sendMessage = api.support.messages.send.useMutation({
    onSuccess: () => {
      setNewMessage("");
      toast.success("Message sent!");
      router.refresh();
    },
    onError: (e) => toast.error(e.message || "Failed to send message"),
  });

  const addInternalNote = api.support.superAdmin.addInternalNote.useMutation({
    onSuccess: () => {
      setNewInternalNote("");
      toast.success("Internal note added!");
      router.refresh();
    },
    onError: (e) => toast.error(e.message || "Failed to add note"),
  });

  const updateTicket = api.support.tickets.update.useMutation({
    onSuccess: () => {
      toast.success("Ticket updated successfully!");
      router.refresh();
    },
    onError: (e) => toast.error(e.message || "Failed to update ticket"),
  });

  // Memoized ticket data processing
  const formattedTicket = useMemo(() => {
    return ticketData?.data ? formatTicketData(ticketData.data) : null;
  }, [ticketData?.data]);

  // Optimized scroll function
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  // Event handlers with useCallback optimization
  const handleSendMessage = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    const trimmedMessage = newMessage.trim();
    if (!trimmedMessage || sendMessage.isPending || trimmedMessage.length > 5000) return;
    sendMessage.mutate({ ticketId, content: trimmedMessage });
  }, [newMessage, sendMessage, ticketId]);

  const handleAddInternalNote = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    const trimmedNote = newInternalNote.trim();
    if (!trimmedNote || addInternalNote.isPending || trimmedNote.length > 5000) return;
    addInternalNote.mutate({ ticketId, content: trimmedNote });
  }, [newInternalNote, addInternalNote, ticketId]);

  const handleStatusChange = useCallback((newStatus: TicketStatus) => {
    if (updateTicket.isPending) return;
    updateTicket.mutate({ ticketId, status: newStatus });
  }, [updateTicket, ticketId]);

  // All useEffect hooks organized
  useEffect(() => {
    if (formattedTicket) {
      setTicket(formattedTicket);
    }
  }, [formattedTicket]);

  useEffect(() => {
    scrollToBottom();
  }, [ticket?.messages, scrollToBottom]);

  useEffect(() => {
    const t = textareaRef.current;
    if (t) {
      t.style.height = "auto";
      t.style.height = `${Math.min(t.scrollHeight, 120)}px`;
    }
  }, [newMessage]);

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
  const isAnyMutationPending = sendMessage.isPending || addInternalNote.isPending || updateTicket.isPending;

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
        <h3 className="text-lg font-medium text-gray-900 mb-2">Ticket not found</h3>
        <p className="text-gray-600 mb-4">The ticket you're looking for doesn't exist.</p>
        <Link href="/superadmin/support">
          <Button>Back to Support Dashboard</Button>
        </Link>
      </div>
    );
  }

  const getStatusColor = (status: Ticket["status"]) => {
    switch (status) {
      case "OPEN": return "bg-orange-100 text-orange-800";
      case "PENDING": return "bg-yellow-100 text-yellow-800";
      case "RESOLVED": return "bg-green-100 text-green-800";
      case "CLOSED": return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getPriorityColor = (priority: Ticket["priority"]) => {
    switch (priority) {
      case "LOW": return "bg-green-100 text-green-800";
      case "MEDIUM": return "bg-yellow-100 text-yellow-800";
      case "HIGH": return "bg-orange-100 text-orange-800";
      case "URGENT": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status: Ticket["status"]) => {
    switch (status) {
      case "OPEN": return <AlertCircle className="w-4 h-4" />;
      case "PENDING": return <Clock className="w-4 h-4" />;
      case "RESOLVED": return <CheckCircle className="w-4 h-4" />;
      case "CLOSED": return <XCircle className="w-4 h-4" />;
      default: return <MessageCircle className="w-4 h-4" />;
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
          Ticket #{ticket?.id} • Created by {ticket?.createdBy?.name} ({ticket?.createdBy?.role}) •{" "}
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
                <CardHeader className="flex-shrink-0">
                  <CardTitle className="flex items-center justify-between">
                    <span>Customer Conversation</span>
                    <div className="flex items-center space-x-2">
                      <Badge className={getStatusColor(ticketStatus)}>
                        {getStatusIcon(ticketStatus)}
                        <span className="ml-1">{ticketStatus}</span>
                      </Badge>
                      <Badge className={getPriorityColor(ticket?.priority ?? "MEDIUM")}>
                        {ticket?.priority ?? "MEDIUM"}
                      </Badge>
                    </div>
                  </CardTitle>
                </CardHeader>

                <CardContent className="flex-1 flex flex-col p-0">
                  <ScrollArea className="flex-1 px-6">
                    <div className="space-y-4 py-4">
                      {ticket?.messages?.map((message) => {
                        const isSupport = message.senderId?.startsWith("support");
                        const isSystem = message.messageType === "SYSTEM";

                        if (isSystem) {
                          return (
                            <div key={message.id} className="flex justify-center">
                              <div className="bg-gray-100 text-gray-600 text-sm px-3 py-1 rounded-full">
                                {message.content}
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div key={message.id} className={`flex ${isSupport ? "justify-end" : "justify-start"}`}>
                            <div className={`flex max-w-[70%] ${isSupport ? "flex-row-reverse" : "flex-row"}`}>
                              <Avatar className="w-8 h-8 flex-shrink-0">
                                <AvatarImage src={message.senderImageUrl} />
                                <AvatarFallback>{isSupport ? "S" : <User className="w-4 h-4" />}</AvatarFallback>
                              </Avatar>

                              <div className={`mx-3 ${isSupport ? "text-right" : "text-left"}`}>
                                <div className="flex items-center space-x-2 mb-1">
                                  <span className="text-sm font-medium text-gray-900">{message.senderName}</span>
                                  <span className="text-xs text-gray-500">
                                    {format(new Date(message.createdAt), "p")}
                                  </span>
                                </div>

                                <div className={`rounded-lg px-4 py-2 ${isSupport ? "bg-red-600 text-white" : "bg-gray-100 text-gray-900"}`}>
                                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>
                  </ScrollArea>

                  {/* Message Input */}
                  <div className="border-t p-4">
                    <form onSubmit={handleSendMessage} className="flex space-x-2">
                      <Textarea
                        ref={textareaRef}
                        placeholder="Type your response to the customer..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage(e);
                          }
                        }}
                        className="flex-1 min-h-[40px] max-h-[120px] resize-none"
                        disabled={isAnyMutationPending || ticketStatus === "CLOSED"}
                      />
                      <Button
                        type="submit"
                        disabled={!newMessage.trim() || isAnyMutationPending || ticketStatus === "CLOSED"}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        {sendMessage.isPending ? (
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                      </Button>
                    </form>
                    {ticketStatus === "CLOSED" && (
                      <p className="text-sm text-gray-500 mt-2">
                        This ticket is closed. Change the status to reopen it.
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Internal Notes */}
            <TabsContent value="notes">
              <Card className="h-[600px] flex flex-col">
                <CardHeader className="flex-shrink-0">
                  <CardTitle>Internal Notes</CardTitle>
                  <p className="text-sm text-gray-600">
                    These notes are only visible to super admins and are not shown to the customer.
                  </p>
                </CardHeader>

                <CardContent className="flex-1 flex flex-col p-0">
                  <ScrollArea className="flex-1 px-6">
                    <div className="space-y-4 py-4">
                      {notesCount === 0 ? (
                        <div className="text-center py-8">
                          <FileText className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                          <p className="text-gray-600">No internal notes yet</p>
                        </div>
                      ) : (
                        ticket?.internalNotes?.map((note) => (
                          <div key={note.id} className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-medium text-blue-900">{note.authorName}</span>
                              <span className="text-xs text-blue-600">
                                {format(new Date(note.createdAt), "PPP 'at' p")}
                              </span>
                            </div>
                            <p className="text-sm text-blue-800 whitespace-pre-wrap">{note.content}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </ScrollArea>

                    {/* Add Note Form */}
                  <div className="border-t p-4">
                    <form onSubmit={handleAddInternalNote} className="flex space-x-2">
                      <Textarea
                        ref={noteTextareaRef}
                        placeholder="Add an internal note for other admins..."
                        value={newInternalNote}
                        onChange={(e) => setNewInternalNote(e.target.value)}
                        className="flex-1 min-h-[40px] max-h-[120px] resize-none"
                        disabled={isAnyMutationPending}
                      />
                      <Button
                        type="submit"
                        disabled={!newInternalNote.trim() || isAnyMutationPending}
                        variant="outline"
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
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={TicketStatus.OPEN}>
                      <div className="flex items-center"><AlertCircle className="w-4 h-4 mr-2 text-orange-500" />Open</div>
                    </SelectItem>
                    <SelectItem value={TicketStatus.PENDING}>
                      <div className="flex items-center"><Clock className="w-4 h-4 mr-2 text-yellow-500" />Pending</div>
                    </SelectItem>
                    <SelectItem value={TicketStatus.RESOLVED}>
                      <div className="flex items-center"><CheckCircle className="w-4 h-4 mr-2 text-green-500" />Resolved</div>
                    </SelectItem>
                    <SelectItem value={TicketStatus.CLOSED}>
                      <div className="flex items-center"><XCircle className="w-4 h-4 mr-2 text-gray-500" />Closed</div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Priority</label>
                <Badge className={`${getPriorityColor(ticket?.priority ?? "MEDIUM")} mt-1`}>{ticket?.priority ?? "MEDIUM"}</Badge>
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
                  <AvatarFallback><User className="w-5 h-5" /></AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{ticket?.createdBy?.name ?? "Unknown"}</p>
                  <p className="text-sm text-gray-600">{ticket?.createdBy?.role ?? "User"}</p>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Email</label>
                <p className="text-sm">{ticket?.createdBy?.email ?? "unknown@example.com"}</p>
              </div>

              <Separator />

              <div>
                <label className="text-sm font-medium text-gray-500">Created</label>
                <div className="flex items-center mt-1 text-sm">
                  <Clock className="w-4 h-4 mr-2 text-gray-400" />
                  {ticket?.createdAt ? format(new Date(ticket.createdAt), "PPP 'at' p") : "Unknown"}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Last Updated</label>
                <div className="flex items-center mt-1 text-sm">
                  <Clock className="w-4 h-4 mr-2 text-gray-400" />
                  {ticket?.updatedAt ? format(new Date(ticket.updatedAt), "PPP 'at' p") : "Unknown"}
                </div>
              </div>

              <Separator />

              <div>
                <label className="text-sm font-medium text-gray-500">Messages</label>
                <div className="flex items-center mt-1 text-sm">
                  <MessageCircle className="w-4 h-4 mr-2 text-gray-400" />
                  {messageCount} messages
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Internal Notes</label>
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
