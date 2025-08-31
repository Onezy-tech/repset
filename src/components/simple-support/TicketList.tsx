"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  MessageCircle,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Calendar,
  User,
  Building,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import {
  SimpleSupportStatus,
  SimpleSupportPriority,
  type SupportTicket,
} from "@/types/simple-support";

interface TicketListProps {
  tickets: SupportTicket[];
  isLoading?: boolean;
  userRole: "user" | "member" | "staff" | "admin" | "support"; // user/member/staff = gym users, admin = gym admins, support = super admins
}

export default function TicketList({
  tickets,
  isLoading = false,
  userRole,
}: TicketListProps) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
            </CardHeader>
            <CardContent>
              <div className="h-3 bg-gray-200 rounded w-full mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-2/3"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (tickets.length === 0) {
    return (
      <Card className="text-center py-12">
        <CardContent>
          <MessageCircle className="h-12 w-12 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No Support Tickets
          </h3>
          <p className="text-gray-500">
            {userRole === "user" 
              ? "You haven't created any support tickets yet."
              : "No support tickets to manage at the moment."}
          </p>
        </CardContent>
      </Card>
    );
  }

  const getStatusColor = (status: SimpleSupportStatus) => {
    switch (status) {
      case SimpleSupportStatus.OPEN:
        return "bg-green-100 text-green-800";
      case SimpleSupportStatus.PENDING:
        return "bg-yellow-100 text-yellow-800";
      case SimpleSupportStatus.RESOLVED:
        return "bg-blue-100 text-blue-800";
      case SimpleSupportStatus.CLOSED:
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getPriorityColor = (priority: SimpleSupportPriority) => {
    switch (priority) {
      case SimpleSupportPriority.LOW:
        return "bg-green-100 text-green-800";
      case SimpleSupportPriority.MEDIUM:
        return "bg-yellow-100 text-yellow-800";
      case SimpleSupportPriority.HIGH:
        return "bg-orange-100 text-orange-800";
      case SimpleSupportPriority.URGENT:
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status: SimpleSupportStatus) => {
    switch (status) {
      case SimpleSupportStatus.OPEN:
        return <AlertCircle className="w-4 h-4" />;
      case SimpleSupportStatus.PENDING:
        return <Clock className="w-4 h-4" />;
      case SimpleSupportStatus.RESOLVED:
        return <CheckCircle className="w-4 h-4" />;
      case SimpleSupportStatus.CLOSED:
        return <XCircle className="w-4 h-4" />;
      default:
        return <MessageCircle className="w-4 h-4" />;
    }
  };

  const getTicketUrl = (ticket: SupportTicket) => {
    if (userRole === "support") {
      return `/superadmin/support/${ticket.id}`;
    }

    // For gym-specific roles, use the gymId from the ticket
    const gymId = ticket.gymId || ticket.gym?.id;

    let url: string;
    switch (userRole) {
      case "admin":
        url = `/${gymId}/admin/support/${ticket.id}`;
        break;
      case "member":
        url = `/${gymId}/member/support/${ticket.id}`;
        break;
      case "staff":
        url = `/${gymId}/staff/support/${ticket.id}`;
        break;
      default:
        url = `/support/${ticket.id}`;
    }
    
    // Debug logging
    console.log('Generated URL:', url, 'for ticket:', ticket.id, 'userRole:', userRole, 'gymId:', gymId);
    return url;
  };

  return (
    <div className="space-y-4">
      {tickets.map((ticket) => (
        <Link key={ticket.id} href={getTicketUrl(ticket)}>
          <Card className="hover:shadow-md transition-shadow cursor-pointer">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg font-semibold text-gray-900 mb-1">
                    #{ticket.ticketNumber}
                  </CardTitle>
                  <h3 className="text-base font-medium text-gray-700 mb-2">
                    {ticket.subject}
                  </h3>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <Badge className={getStatusColor(ticket.status)}>
                    {getStatusIcon(ticket.status)}
                    <span className="ml-1">{ticket.status}</span>
                  </Badge>
                  <Badge className={getPriorityColor(ticket.priority)}>
                    {ticket.priority}
                  </Badge>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-0">
              {/* Description preview */}
              <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                {ticket.description}
              </p>

              {/* Metadata */}
              <div className="flex items-center justify-between text-xs text-gray-500">
                <div className="flex items-center gap-4">
                  {/* Creator info (for support view) */}
                  {userRole === "support" && ticket.createdByUser && (
                    <div className="flex items-center gap-2">
                      <Avatar className="h-6 w-6">
                        <AvatarImage
                          src={ticket.createdByUser.imageUrl || undefined}
                        />
                        <AvatarFallback className="text-xs">
                          {ticket.createdByUser.name?.[0] || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <span>
                        {ticket.createdByUser.name ||
                          ticket.createdByUser.email}
                      </span>
                    </div>
                  )}

                  {/* Gym info */}
                  {ticket.gym && (
                    <div className="flex items-center gap-1">
                      <Building className="h-3 w-3" />
                      <span>{ticket.gym.name}</span>
                    </div>
                  )}

                  {/* Message count */}
                  {ticket.messageCount !== undefined && (
                    <div className="flex items-center gap-1">
                      <MessageCircle className="h-3 w-3" />
                      <span>{ticket.messageCount} messages</span>
                    </div>
                  )}
                </div>

                {/* Creation date */}
                <div className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  <span>
                    {formatDistanceToNow(new Date(ticket.createdAt), {
                      addSuffix: true,
                    })}
                  </span>
                </div>
              </div>

              {/* Last message time */}
              {ticket.lastMessageAt && (
                <div className="mt-2 text-xs text-gray-500">
                  Last message:{" "}
                  {formatDistanceToNow(new Date(ticket.lastMessageAt), {
                    addSuffix: true,
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
