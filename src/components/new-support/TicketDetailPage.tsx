'use client';

import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  SimpleSupportPriority,
  SimpleSupportStatus,
  SupportTicket,
  type SendMessageInput,
  type UpdateTicketStatusInput
} from '@/types/simple-support';
import { format, formatDistanceToNow } from 'date-fns';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import SimpleChat from '../simple-support/SimpleChat';

interface TicketDetailPageProps {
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

export default function TicketDetailPage({
  ticket,
  currentUserId,
  currentUserName,
  currentUserRole,
  isSupportUser,
  onSendMessage,
  onUpdateTicketStatus,
  onRefreshTicket,
  backUrl = "/support"
}: TicketDetailPageProps) {
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const getStatusColor = (status: SimpleSupportStatus) => {
    switch (status) {
      case SimpleSupportStatus.OPEN: return "text-green-400 bg-green-400/10 border-green-400/20";
      case SimpleSupportStatus.PENDING: return "text-yellow-400 bg-yellow-400/10 border-yellow-400/20";
      case SimpleSupportStatus.RESOLVED: return "text-blue-400 bg-blue-400/10 border-blue-400/20";
      case SimpleSupportStatus.CLOSED: return "text-gray-400 bg-gray-400/10 border-gray-400/20";
      default: return "text-gray-400 bg-gray-400/10 border-gray-400/20";
    }
  };

  const getPriorityColor = (priority: SimpleSupportPriority) => {
    switch (priority) {
      case SimpleSupportPriority.LOW: return "text-green-400 bg-green-400/10 border-green-400/20";
      case SimpleSupportPriority.MEDIUM: return "text-yellow-400 bg-yellow-400/10 border-yellow-400/20";
      case SimpleSupportPriority.HIGH: return "text-orange-400 bg-orange-400/10 border-orange-400/20";
      case SimpleSupportPriority.URGENT: return "text-red-400 bg-red-400/10 border-red-400/20";
      default: return "text-gray-400 bg-gray-400/10 border-gray-400/20";
    }
  };

  const handleStatusUpdate = async (newStatus: SimpleSupportStatus) => {
    if (!onUpdateTicketStatus) return;

    setIsUpdatingStatus(true);
    try {
      await onUpdateTicketStatus({
        ticketId: ticket.id,
        status: newStatus
      });

      toast.success(`Ticket status updated to ${newStatus.toLowerCase()}`);

      // Refresh ticket data to get updated status
      if (onRefreshTicket) {
        onRefreshTicket();
      }
    } catch (error) {
      toast.error("Failed to update ticket status");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const canUpdateStatus = () => {
    // Support users (super admins) can always update status
    if (isSupportUser) return true;

    // Regular users can only reopen closed tickets or mark as resolved
    return ticket.status === SimpleSupportStatus.CLOSED ||
      ticket.status === SimpleSupportStatus.PENDING;
  };

  const getAvailableStatuses = () => {
    if (isSupportUser) {
      // Support users can set any status
      return Object.values(SimpleSupportStatus);
    }

    // Regular users have limited options
    if (ticket.status === SimpleSupportStatus.CLOSED) {
      return [SimpleSupportStatus.OPEN];
    }

    return [SimpleSupportStatus.RESOLVED];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950">
      {/* Header */}
      <div className="bg-gray-900/50 border-b border-gray-700/50 px-8 py-6 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href={backUrl}
              className="w-10 h-10 bg-gray-700/50 hover:bg-gray-600/50 rounded-xl flex items-center justify-center transition-all duration-200 hover:scale-105 group"
            >
              <i className="ri-arrow-left-line text-xl text-gray-400 group-hover:text-white group-hover:-translate-x-1 transition-all duration-200"></i>
            </Link>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center shadow-lg">
                <i className="ri-customer-service-line text-2xl text-white"></i>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Support Ticket #{ticket.ticketNumber}</h1>
                <p className="text-gray-400 text-sm">{ticket.subject}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge className={`px-3 py-1 rounded-lg border text-xs font-medium ${getPriorityColor(ticket.priority)}`}>
              <i className="ri-flag-line mr-1"></i>
              {ticket.priority}
            </Badge>
            <Badge className={`px-3 py-1 rounded-lg border text-xs font-medium ${getStatusColor(ticket.status)}`}>
              <i className="ri-checkbox-circle-line mr-1"></i>
              {ticket.status}
            </Badge>
          </div>
        </div>
      </div>

      <div className="flex h-[calc(100vh-120px)]">
        {/* Ticket Details Panel */}
        <div className="w-80 bg-gray-900/30 border-r border-gray-700/50 p-6 overflow-y-auto backdrop-blur-sm">
          <div className="space-y-6">
            {/* Ticket Info */}
            <div className="bg-gray-800/30 rounded-xl p-5 border border-gray-700/30 hover:bg-gray-800/40 transition-all duration-200">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <i className="ri-information-line text-red-400"></i>
                Ticket Information
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Number:</span>
                  <span className="text-white font-medium">#{ticket.ticketNumber}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Created:</span>
                  <span className="text-white">{format(new Date(ticket.createdAt), 'MMM d, yyyy')}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Last Update:</span>
                  <span className="text-white">{formatDistanceToNow(new Date(ticket.updatedAt), { addSuffix: true })}</span>
                </div>
                {ticket.gym && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Gym:</span>
                    <span className="text-white font-medium">{ticket.gym.name}</span>
                  </div>
                )}
              </div>
            </div>

            {/* User Details */}
            {ticket.createdByUser && (
              <div className="bg-gray-800/30 rounded-xl p-5 border border-gray-700/30 hover:bg-gray-800/40 transition-all duration-200">
                <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                  <i className="ri-user-line text-red-400"></i>
                  Created By
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center text-white font-semibold text-sm">
                      {ticket.createdByUser.name?.[0]?.toUpperCase() || ticket.createdByUser.email[0]?.toUpperCase() || 'U'}
                    </div>
                    <div>
                      <div className="text-white font-medium">
                        {ticket.createdByUser.name || 'User'}
                      </div>
                      <div className="text-gray-400 text-sm">{ticket.createdByUser.email}</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Description */}
            <div className="bg-gray-800/30 rounded-xl p-5 border border-gray-700/30 hover:bg-gray-800/40 transition-all duration-200">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <i className="ri-file-text-line text-red-400"></i>
                Description
              </h3>
              <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">{ticket.description}</p>
            </div>

            {/* Status Management Actions */}
            {canUpdateStatus() && onUpdateTicketStatus && (
              <div className="bg-gray-800/30 rounded-xl p-5 border border-gray-700/30">
                <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                  <i className="ri-settings-line text-red-400"></i>
                  Status Management
                </h3>
                <div className="space-y-3">
                  <Select
                    value={ticket.status}
                    onValueChange={(value) => handleStatusUpdate(value as SimpleSupportStatus)}
                    disabled={isUpdatingStatus}
                  >
                    <SelectTrigger className="w-full bg-gray-700/50 border-gray-600/50 text-white">
                      <SelectValue placeholder="Update status" />
                    </SelectTrigger>
                    <SelectContent>
                      {getAvailableStatuses().map((status) => (
                        <SelectItem key={status} value={status}>
                          {status}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {isUpdatingStatus && (
                    <div className="text-center text-gray-400 text-sm">
                      <i className="ri-loader-4-line animate-spin mr-2"></i>
                      Updating status...
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Chat Interface - Integrated SimpleChat */}
        <div className="flex-1 bg-gray-950/50 backdrop-blur-sm">
          <div className="h-full bg-gradient-to-br from-gray-900/20 to-gray-800/20 rounded-tl-xl border-l border-gray-700/30">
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
          </div>
        </div>
      </div>
    </div>
  );
}
