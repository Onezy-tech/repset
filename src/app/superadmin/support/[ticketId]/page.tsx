"use client";

import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  XCircle
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { format } from "date-fns";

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
  assignedTo?: {
    id: string;
    name: string;
    imageUrl?: string;
  };
  messages: Message[];
  internalNotes: InternalNote[];
}

export default function SuperAdminTicketPage({ params }: { params: { ticketId: string } }) {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [newInternalNote, setNewInternalNote] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("chat");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const noteTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [ticket?.messages]);

  // Auto-resize textareas
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
    }
  }, [newMessage]);

  useEffect(() => {
    const textarea = noteTextareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
    }
  }, [newInternalNote]);

  // Load ticket data (mock for now)
  useEffect(() => {
    const loadTicket = async () => {
      try {
        // TODO: Replace with actual tRPC query
        // const ticketData = await api.tickets.getById.query({ id: params.ticketId });
        
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const mockTicket: Ticket = {
          id: params.ticketId,
          subject: "Unable to access gym dashboard",
          status: "OPEN",
          priority: "HIGH",
          createdAt: new Date(Date.now() - 3600000).toISOString(),
          updatedAt: new Date().toISOString(),
          createdBy: {
            id: "user-1",
            name: "John Smith",
            imageUrl: undefined,
            role: "Admin",
            email: "john.smith@example.com",
          },
          messages: [
            {
              id: "1",
              content: "Hi, I'm having trouble accessing my gym's dashboard. When I try to log in, I get an error message saying 'Access Denied'. This started happening yesterday and I haven't been able to manage my gym since then. Can you please help?",
              senderId: "user-1",
              senderName: "John Smith",
              senderImageUrl: undefined,
              createdAt: new Date(Date.now() - 3600000).toISOString(),
              messageType: "TEXT",
            },
            {
              id: "2",
              content: "Hello John! I'm sorry to hear you're having trouble accessing your dashboard. Let me look into this for you right away. Can you please tell me which browser you're using and if you've tried clearing your cache?",
              senderId: "support-1",
              senderName: "Support",
              createdAt: new Date(Date.now() - 1800000).toISOString(),
              messageType: "TEXT",
            },
            {
              id: "3",
              content: "I'm using Chrome and yes, I've tried clearing the cache. I also tried using an incognito window but still get the same error.",
              senderId: "user-1",
              senderName: "John Smith",
              senderImageUrl: undefined,
              createdAt: new Date(Date.now() - 900000).toISOString(),
              messageType: "TEXT",
            },
          ],
          internalNotes: [
            {
              id: "note-1",
              content: "User reported dashboard access issues. Checked logs and found authentication service was down for their region yesterday. Issue should be resolved now but may need to reset their session.",
              authorId: "admin-1",
              authorName: "Support Admin",
              createdAt: new Date(Date.now() - 1200000).toISOString(),
            },
          ],
        };
        
        setTicket(mockTicket);
      } catch (error) {
        console.error("Error loading ticket:", error);
        toast.error("Failed to load ticket");
      } finally {
        setIsLoading(false);
      }
    };

    loadTicket();
  }, [params.ticketId]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-48 mb-6"></div>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <div className="h-6 bg-gray-200 rounded w-64 mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-32"></div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex space-x-3">
                        <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                        <div className="flex-1">
                          <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                          <div className="h-16 bg-gray-200 rounded"></div>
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
                  <div className="h-6 bg-gray-200 rounded w-32"></div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="h-4 bg-gray-200 rounded w-16"></div>
                    <div className="h-4 bg-gray-200 rounded w-20"></div>
                    <div className="h-4 bg-gray-200 rounded w-24"></div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="text-center py-12">
        <MessageCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Ticket not found</h3>
        <p className="text-gray-600 mb-4">
          The ticket you're looking for doesn't exist.
        </p>
        <Link href="/superadmin/support">
          <Button>Back to Support Dashboard</Button>
        </Link>
      </div>
    );
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newMessage.trim()) return;

    setIsSending(true);
    
    try {
      // TODO: Replace with actual tRPC mutation
      // await api.messages.send.mutate({
      //   ticketId: params.ticketId,
      //   content: newMessage.trim(),
      // });
      
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const mockMessage: Message = {
        id: Date.now().toString(),
        content: newMessage.trim(),
        senderId: "support-1",
        senderName: "Support",
        createdAt: new Date().toISOString(),
        messageType: "TEXT",
      };
      
      setTicket(prev => prev ? {
        ...prev,
        messages: [...prev.messages, mockMessage],
        updatedAt: new Date().toISOString(),
      } : null);
      
      setNewMessage("");
      toast.success("Message sent!");
    } catch (error) {
      console.error("Error sending message:", error);
      toast.error("Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  const handleAddInternalNote = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newInternalNote.trim()) return;

    setIsAddingNote(true);
    
    try {
      // TODO: Replace with actual tRPC mutation
      // await api.tickets.addInternalNote.mutate({
      //   ticketId: params.ticketId,
      //   content: newInternalNote.trim(),
      // });
      
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const mockNote: InternalNote = {
        id: Date.now().toString(),
        content: newInternalNote.trim(),
        authorId: "current-admin",
        authorName: "Current Admin",
        createdAt: new Date().toISOString(),
      };
      
      setTicket(prev => prev ? {
        ...prev,
        internalNotes: [...prev.internalNotes, mockNote],
        updatedAt: new Date().toISOString(),
      } : null);
      
      setNewInternalNote("");
      toast.success("Internal note added!");
    } catch (error) {
      console.error("Error adding note:", error);
      toast.error("Failed to add note");
    } finally {
      setIsAddingNote(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      // TODO: Replace with actual tRPC mutation
      // await api.tickets.updateStatus.mutate({
      //   ticketId: params.ticketId,
      //   status: newStatus,
      // });
      
      setTicket(prev => prev ? {
        ...prev,
        status: newStatus as any,
        updatedAt: new Date().toISOString(),
      } : null);
      
      toast.success(`Ticket status updated to ${newStatus}`);
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Failed to update status");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "OPEN":
        return "bg-orange-100 text-orange-800";
      case "PENDING":
        return "bg-yellow-100 text-yellow-800";
      case "RESOLVED":
        return "bg-green-100 text-green-800";
      case "CLOSED":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "LOW":
        return "bg-green-100 text-green-800";
      case "MEDIUM":
        return "bg-yellow-100 text-yellow-800";
      case "HIGH":
        return "bg-orange-100 text-orange-800";
      case "URGENT":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status: string) => {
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
        <h1 className="text-3xl font-bold text-gray-900">{ticket.subject}</h1>
        <p className="text-gray-600 mt-2">
          Ticket #{ticket.id} • Created by {ticket.createdBy.name} ({ticket.createdBy.role}) • {format(new Date(ticket.createdAt), "PPP")}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="chat" className="flex items-center">
                <MessageCircle className="w-4 h-4 mr-2" />
                Chat ({ticket.messages.length})
              </TabsTrigger>
              <TabsTrigger value="notes" className="flex items-center">
                <FileText className="w-4 h-4 mr-2" />
                Internal Notes ({ticket.internalNotes.length})
              </TabsTrigger>
            </TabsList>
            
            {/* Chat Tab */}
            <TabsContent value="chat">
              <Card className="h-[600px] flex flex-col">
                <CardHeader className="flex-shrink-0">
                  <CardTitle className="flex items-center justify-between">
                    <span>Customer Conversation</span>
                    <div className="flex items-center space-x-2">
                      <Badge className={getStatusColor(ticket.status)}>
                        {getStatusIcon(ticket.status)}
                        <span className="ml-1">{ticket.status}</span>
                      </Badge>
                      <Badge className={getPriorityColor(ticket.priority)}>
                        {ticket.priority}
                      </Badge>
                    </div>
                  </CardTitle>
                </CardHeader>
                
                {/* Messages */}
                <CardContent className="flex-1 flex flex-col p-0">
                  <ScrollArea className="flex-1 px-6">
                    <div className="space-y-4 py-4">
                      {ticket.messages.map((message) => {
                        const isSupport = message.senderId.startsWith("support");
                        const isSystemMessage = message.messageType === "SYSTEM";
                        
                        if (isSystemMessage) {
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
                                <AvatarFallback>
                                  {isSupport ? (
                                    "S"
                                  ) : (
                                    <User className="w-4 h-4" />
                                  )}
                                </AvatarFallback>
                              </Avatar>
                              
                              <div className={`mx-3 ${isSupport ? "text-right" : "text-left"}`}>
                                <div className="flex items-center space-x-2 mb-1">
                                  <span className="text-sm font-medium text-gray-900">
                                    {message.senderName}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    {format(new Date(message.createdAt), "p")}
                                  </span>
                                </div>
                                
                                <div
                                  className={`rounded-lg px-4 py-2 ${
                                    isSupport
                                      ? "bg-red-600 text-white"
                                      : "bg-gray-100 text-gray-900"
                                  }`}
                                >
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
                        disabled={isSending || ticket.status === "CLOSED"}
                      />
                      <Button
                        type="submit"
                        disabled={!newMessage.trim() || isSending || ticket.status === "CLOSED"}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        {isSending ? (
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                      </Button>
                    </form>
                    {ticket.status === "CLOSED" && (
                      <p className="text-sm text-gray-500 mt-2">
                        This ticket is closed. Change the status to reopen it.
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
            
            {/* Internal Notes Tab */}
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
                      {ticket.internalNotes.length === 0 ? (
                        <div className="text-center py-8">
                          <FileText className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                          <p className="text-gray-600">No internal notes yet</p>
                        </div>
                      ) : (
                        ticket.internalNotes.map((note) => (
                          <div key={note.id} className="bg-blue-50 border border-blue-200 rounded-lg p-4">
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
                        disabled={isAddingNote}
                      />
                      <Button
                        type="submit"
                        disabled={!newInternalNote.trim() || isAddingNote}
                        variant="outline"
                      >
                        {isAddingNote ? (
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
          {/* Ticket Management */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Settings className="w-5 h-5 mr-2" />
                Ticket Management
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">Status</label>
                <Select value={ticket.status} onValueChange={handleStatusChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OPEN">
                      <div className="flex items-center">
                        <AlertCircle className="w-4 h-4 mr-2 text-orange-500" />
                        Open
                      </div>
                    </SelectItem>
                    <SelectItem value="PENDING">
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-2 text-yellow-500" />
                        Pending
                      </div>
                    </SelectItem>
                    <SelectItem value="RESOLVED">
                      <div className="flex items-center">
                        <CheckCircle className="w-4 h-4 mr-2 text-green-500" />
                        Resolved
                      </div>
                    </SelectItem>
                    <SelectItem value="CLOSED">
                      <div className="flex items-center">
                        <XCircle className="w-4 h-4 mr-2 text-gray-500" />
                        Closed
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-700">Priority</label>
                <Badge className={`${getPriorityColor(ticket.priority)} mt-1`}>
                  {ticket.priority}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Customer Info */}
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
                  <AvatarImage src={ticket.createdBy.imageUrl} />
                  <AvatarFallback>
                    <User className="w-5 h-5" />
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{ticket.createdBy.name}</p>
                  <p className="text-sm text-gray-600">{ticket.createdBy.role}</p>
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500">Email</label>
                <p className="text-sm">{ticket.createdBy.email}</p>
              </div>
              
              <Separator />
              
              <div>
                <label className="text-sm font-medium text-gray-500">Created</label>
                <div className="flex items-center mt-1 text-sm">
                  <Clock className="w-4 h-4 mr-2 text-gray-400" />
                  {format(new Date(ticket.createdAt), "PPP 'at' p")}
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500">Last Updated</label>
                <div className="flex items-center mt-1 text-sm">
                  <Clock className="w-4 h-4 mr-2 text-gray-400" />
                  {format(new Date(ticket.updatedAt), "PPP 'at' p")}
                </div>
              </div>
              
              <Separator />
              
              <div>
                <label className="text-sm font-medium text-gray-500">Messages</label>
                <div className="flex items-center mt-1 text-sm">
                  <MessageCircle className="w-4 h-4 mr-2 text-gray-400" />
                  {ticket.messages.length} messages
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500">Internal Notes</label>
                <div className="flex items-center mt-1 text-sm">
                  <FileText className="w-4 h-4 mr-2 text-gray-400" />
                  {ticket.internalNotes.length} notes
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}