"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { 
  ArrowLeft, 
  Calendar, 
  User, 
  Building, 
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { toast } from "sonner";
import Link from "next/link";
import SimpleChat from "./SimpleChat";
import { 
  SupportTicket, 
  SimpleSupportStatus, 
  SimpleSupportPriority,
  type SendMessageInput,
  type UpdateTicketStatusInput 
} from "@/types/simple-support";

interface TicketDetailsPageProps {
  ticket: SupportTicket;
  currentUserId: string;
  currentUserName: string;
  currentUserRole: string;
  isSupportUser: boolean; // true for super admins, false for gym users
  onSendMessage: (messageData: SendMessageInput) => Promise<void>;
  onUpdateTicketStatus?: (statusData: UpdateTicketStatusInput) => Promise<void>;
  onRefreshTicket?: () => void; // callback to refetch ticket data
  backUrl?: string;
}

export default function TicketDetailsPage({
  ticket,
  currentUserId,
  currentUserName,
  currentUserRole,
  isSupportUser,
  onSendMessage,
  onUpdateTicketStatus,
  onRefreshTicket,
  backUrl = "/support"
}: TicketDetailsPageProps) {
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const getStatusColor = (status: SimpleSupportStatus) => {
    switch (status) {
      case SimpleSupportStatus.OPEN: return "bg-green-100 text-green-800";
      case SimpleSupportStatus.PENDING: return "bg-yellow-100 text-yellow-800";
      case SimpleSupportStatus.RESOLVED: return "bg-blue-100 text-blue-800";
      case SimpleSupportStatus.CLOSED: return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getPriorityColor = (priority: SimpleSupportPriority) => {
    switch (priority) {
      case SimpleSupportPriority.LOW: return "bg-green-100 text-green-800";
      case SimpleSupportPriority.MEDIUM: return "bg-yellow-100 text-yellow-800";
      case SimpleSupportPriority.HIGH: return "bg-orange-100 text-orange-800";
      case SimpleSupportPriority.URGENT: return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status: SimpleSupportStatus) => {
    switch (status) {
      case SimpleSupportStatus.OPEN: return <AlertCircle className="w-4 h-4" />;
      case SimpleSupportStatus.PENDING: return <Clock className="w-4 h-4" />;
      case SimpleSupportStatus.RESOLVED: return <CheckCircle className="w-4 h-4" />;
      case SimpleSupportStatus.CLOSED: return <XCircle className="w-4 h-4" />;
    }
  };

  const handleStatusUpdate = async (newStatus: SimpleSupportStatus) => {
    if (!onUpdateTicketStatus || !isSupportUser) return;

    setIsUpdatingStatus(true);
    try {
      await onUpdateTicketStatus({
        ticketId: ticket.id,
        status: newStatus
      });
      toast.success(`Ticket status updated to ${newStatus}`);
    } catch (error) {
      toast.error("Failed to update ticket status");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const canUpdateStatus = isSupportUser && onUpdateTicketStatus;

  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link href={backUrl}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Tickets
          </Button>
        </Link>
        
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900">
            #{ticket.ticketNumber}
          </h1>
          <p className="text-gray-600">{ticket.subject}</p>
        </div>

        <div className="flex items-center gap-2">
          <Badge className={getStatusColor(ticket.status)}>
            {getStatusIcon(ticket.status)}
            <span className="ml-1">{ticket.status}</span>
          </Badge>
          <Badge className={getPriorityColor(ticket.priority)}>
            {ticket.priority}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Ticket Info */}
        <div className="lg:col-span-1 space-y-6">
          {/* Ticket Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Ticket Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Description */}
              <div>
                <h4 className="font-medium text-sm text-gray-700 mb-2">Description</h4>
                <p className="text-sm text-gray-600 whitespace-pre-wrap">
                  {ticket.description}
                </p>
              </div>

              <Separator />

              {/* Creator Info */}
              {ticket.createdByUser && (
                <div>
                  <h4 className="font-medium text-sm text-gray-700 mb-2">Created By</h4>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={ticket.createdByUser.imageUrl || undefined} />
                      <AvatarFallback>
                        {ticket.createdByUser.name?.[0]?.toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-sm">
                        {ticket.createdByUser.name || "Unknown User"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {ticket.createdByUser.email}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Gym Info */}
              {ticket.gym && (
                <div>
                  <h4 className="font-medium text-sm text-gray-700 mb-2">Gym</h4>
                  <div className="flex items-center gap-2">
                    <Building className="h-4 w-4 text-gray-500" />
                    <span className="text-sm">{ticket.gym.name}</span>
                  </div>
                </div>
              )}

              <Separator />

              {/* Timestamps */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar className="h-4 w-4" />
                  <span>Created {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}</span>
                </div>
                <div className="text-xs text-gray-500">
                  {format(new Date(ticket.createdAt), "PPpp")}
                </div>
                
                {ticket.lastMessageAt && (
                  <div className="text-xs text-gray-500">
                    Last message: {formatDistanceToNow(new Date(ticket.lastMessageAt), { addSuffix: true })}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Status Management (Support Only) */}
          {canUpdateStatus && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Manage Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Update Ticket Status
                    </label>
                    <Select
                      value={ticket.status}
                      onValueChange={(value: SimpleSupportStatus) => handleStatusUpdate(value)}
                      disabled={isUpdatingStatus}
                    >
                      <SelectTrigger className="w-full mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={SimpleSupportStatus.OPEN}>
                          <div className="flex items-center gap-2">
                            <AlertCircle className="h-4 w-4 text-green-600" />
                            Open
                          </div>
                        </SelectItem>
                        <SelectItem value={SimpleSupportStatus.PENDING}>
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-yellow-600" />
                            Pending
                          </div>
                        </SelectItem>
                        <SelectItem value={SimpleSupportStatus.RESOLVED}>
                          <div className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-blue-600" />
                            Resolved
                          </div>
                        </SelectItem>
                        <SelectItem value={SimpleSupportStatus.CLOSED}>
                          <div className="flex items-center gap-2">
                            <XCircle className="h-4 w-4 text-gray-600" />
                            Closed
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="text-xs text-gray-500">
                    <p><strong>Open:</strong> New ticket, awaiting support response</p>
                    <p><strong>Pending:</strong> Awaiting user response</p>
                    <p><strong>Resolved:</strong> Solution provided</p>
                    <p><strong>Closed:</strong> Ticket completed</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column - Chat */}
        <div className="lg:col-span-2">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="text-lg">Conversation</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <SimpleChat
                ticketId={ticket.id}
                messages={ticket.messages || []}
                onSendMessage={onSendMessage}
                currentUserId={currentUserId}
                currentUserName={currentUserName}
                currentUserRole={currentUserRole}
                gymId={ticket.gymId || undefined}
                isSupportUser={isSupportUser}
                onMessagesUpdate={onRefreshTicket}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
