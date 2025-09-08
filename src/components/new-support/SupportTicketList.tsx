
'use client';

import {
  type SupportTicket,
  SimpleSupportPriority,
  SimpleSupportStatus
} from '@/types/simple-support';
import { formatDistanceToNow } from 'date-fns';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { useState } from 'react';

interface SupportTicketListProps {
  tickets: SupportTicket[];
  loading?: boolean;
  onTicketClick?: (ticket: SupportTicket) => void;
  onNewTicket?: () => void;
  userRole: "user" | "member" | "staff" | "admin" | "support"; // user/member/staff = gym users, admin = gym admins, support = super admins
}

export default function SupportTicketList({
  tickets,
  loading = false,
  onTicketClick,
  onNewTicket,
  userRole,
}: SupportTicketListProps) {
  const [hoveredTicket, setHoveredTicket] = useState<string | null>(null);

  const getPriorityColor = (priority: SimpleSupportPriority) => {
    const colors = {
      [SimpleSupportPriority.LOW]: 'bg-gray-500',
      [SimpleSupportPriority.MEDIUM]: 'bg-blue-500',
      [SimpleSupportPriority.HIGH]: 'bg-orange-500',
      [SimpleSupportPriority.URGENT]: 'bg-red-500',
    };
    return colors[priority] ?? 'bg-gray-500';
  };

  const getPriorityBadgeColor = (priority: SimpleSupportPriority) => {
    const colors = {
      [SimpleSupportPriority.LOW]: 'bg-gray-500/10 text-gray-400',
      [SimpleSupportPriority.MEDIUM]: 'bg-blue-500/10 text-blue-400',
      [SimpleSupportPriority.HIGH]: 'bg-orange-500/10 text-orange-400',
      [SimpleSupportPriority.URGENT]: 'bg-red-500/10 text-red-400',
    };
    return colors[priority] ?? 'bg-gray-500/10 text-gray-400';
  };

  const getStatusBadgeColor = (status: SimpleSupportStatus) => {
    const colors = {
      [SimpleSupportStatus.OPEN]: 'bg-green-500/10 text-green-400',
      [SimpleSupportStatus.PENDING]: 'bg-yellow-500/10 text-yellow-400',
      [SimpleSupportStatus.RESOLVED]: 'bg-blue-500/10 text-blue-400',
      [SimpleSupportStatus.CLOSED]: 'bg-gray-500/10 text-gray-400',
    };
    return colors[status] ?? 'bg-green-500/10 text-green-400';
  };

  const getStatusIcon = (status: SimpleSupportStatus) => {
    const icons = {
      [SimpleSupportStatus.OPEN]: 'ri-circle-line',
      [SimpleSupportStatus.PENDING]: 'ri-time-line',
      [SimpleSupportStatus.RESOLVED]: 'ri-check-circle-line',
      [SimpleSupportStatus.CLOSED]: 'ri-close-circle-line',
    };
    return icons[status] ?? 'ri-circle-line';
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

    return url;
  };



  if (loading) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-800/50">
        <div className="p-6 border-b border-gray-700/50">
          <div className="flex items-center gap-3">
            <div className="animate-spin w-5 h-5 border-b-2 border-red-500 rounded-full"></div>
            <h3 className="text-lg font-semibold text-white">Loading Support Tickets...</h3>
          </div>
        </div>
        <div className="p-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-800/50 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-gray-700/50 bg-gradient-to-r from-gray-800/50 to-gray-700/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center"
            >
              <i className="ri-ticket-line text-white"></i>
            </motion.div>
            <h3 className="text-lg font-semibold text-white">
              Support Tickets ({tickets.length})
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-lg transition-all duration-200"
            >
              <i className="ri-download-line"></i>
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-lg transition-all duration-200"
            >
              <i className="ri-filter-3-line"></i>
            </motion.button>
          </div>
        </div>
      </div>

      {/* Ticket List */}
      <div className="divide-y divide-gray-700/50">
        <AnimatePresence>
          {tickets.map((ticket, index) => (
            <motion.div
              key={ticket.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ scale: 1.01, backgroundColor: 'rgba(55, 65, 81, 0.3)' }}
              onHoverStart={() => setHoveredTicket(ticket.id)}
              onHoverEnd={() => setHoveredTicket(null)}
              className="p-4 hover:bg-gray-700/30 transition-all duration-200 cursor-pointer relative overflow-hidden"
            >
              {/* Hover glow effect */}
              <AnimatePresence>
                {hoveredTicket === ticket.id && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="absolute inset-0 bg-gradient-to-r from-red-500/5 via-red-500/10 to-red-500/5 pointer-events-none"
                  />
                )}
              </AnimatePresence>

              <Link href={getTicketUrl(ticket)} className="block relative z-10">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    {/* Priority & Status Indicators */}
                    <div className="flex items-center space-x-2 mb-2">
                      <motion.div
                        animate={{ scale: ticket.priority === SimpleSupportPriority.URGENT ? [1, 1.2, 1] : 1 }}
                        transition={{ repeat: ticket.priority === SimpleSupportPriority.URGENT ? Infinity : 0, duration: 1.5 }}
                        className={`w-3 h-3 rounded-full ${getPriorityColor(ticket.priority)}`}
                      ></motion.div>
                      <motion.span
                        whileHover={{ scale: 1.05 }}
                        className={`text-xs font-medium px-2 py-1 rounded-full ${getPriorityBadgeColor(ticket.priority)}`}
                      >
                        {ticket.priority}
                      </motion.span>
                      <motion.span
                        whileHover={{ scale: 1.05 }}
                        className={`text-xs font-medium px-2 py-1 rounded-full ${getStatusBadgeColor(ticket.status)}`}
                      >
                        <motion.i
                          animate={{ rotate: ticket.status === SimpleSupportStatus.PENDING ? [0, 360] : 0 }}
                          transition={{ repeat: ticket.status === SimpleSupportStatus.PENDING ? Infinity : 0, duration: 2 }}
                          className={`${getStatusIcon(ticket.status)} mr-1`}
                        ></motion.i>
                        {ticket.status}
                      </motion.span>
                    </div>

                    {/* Title */}
                    <motion.h3
                      whileHover={{ x: 5 }}
                      className="text-white font-medium mb-1 truncate"
                    >
                      #{ticket.ticketNumber}
                    </motion.h3>
                    <h4 className="text-base font-medium text-gray-300 mb-2 truncate">
                      {ticket.subject}
                    </h4>

                    {/* Creator & Company Info */}
                    <div className="flex items-center space-x-4 mb-2">
                      {/* Creator info (for support view) */}
                      {userRole === "support" && ticket.createdByUser && (
                        <div className="flex items-center space-x-2">
                          <motion.img
                            whileHover={{ scale: 1.1 }}
                            src={ticket.createdByUser.imageUrl || undefined}
                            alt={ticket.createdByUser.name || 'User'}
                            className="w-6 h-6 rounded-full object-cover ring-2 ring-gray-700/50"
                          />
                          <span className="text-sm text-gray-300">
                            {ticket.createdByUser.name || ticket.createdByUser.email}
                          </span>
                        </div>
                      )}

                      {/* Gym info */}
                      {ticket.gym && (
                        <div className="flex items-center space-x-1 text-sm text-gray-400">
                          <i className="ri-building-line w-4 h-4 flex items-center justify-center"></i>
                          <span>{ticket.gym.name}</span>
                        </div>
                      )}

                      {/* Message count */}
                      {ticket.messageCount !== undefined && (
                        <div className="flex items-center space-x-1 text-sm text-gray-400">
                          <i className="ri-message-3-line w-4 h-4 flex items-center justify-center"></i>
                          <span>{ticket.messageCount} messages</span>
                        </div>
                      )}
                    </div>

                    {/* Description Preview */}
                    <p className="text-sm text-gray-400 mb-2 line-clamp-2">{ticket.description}</p>

                    {/* Timestamps */}
                    <div className="flex items-center space-x-4 text-xs text-gray-500">
                      <span>Created {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}</span>
                      {ticket.lastMessageAt && (
                        <span>Last message: {formatDistanceToNow(new Date(ticket.lastMessageAt), { addSuffix: true })}</span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <motion.div
                    whileHover={{ scale: 1.1, rotate: 5 }}
                    className="flex items-center space-x-2 ml-4"
                  >
                    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-red-500/20 to-red-600/20 text-red-400 border border-red-500/20">
                      <i className="ri-arrow-right-line"></i>
                    </div>
                  </motion.div>
                </div>
              </Link>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Empty State */}
      {tickets.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-12 text-center"
        >
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-gray-700 to-gray-800 rounded-full flex items-center justify-center"
          >
            <i className="ri-ticket-line text-2xl text-gray-400"></i>
          </motion.div>
          <h3 className="text-lg font-medium text-white mb-2">No Support Tickets</h3>
          <p className="text-gray-400 mb-4">
            {userRole === "user" || userRole === "member" || userRole === "admin" || userRole === "staff"
              ? "You haven't created any support tickets yet."
              : "No support tickets to manage at the moment."}
          </p>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onNewTicket}
            className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg font-medium hover:from-red-600 hover:to-red-700 transition-all duration-200"
          >
            Create Your First Ticket
          </motion.button>
        </motion.div>
      )}

      {/* Load More */}
      {tickets.length >= 10 && (
        <div className="p-6 border-t border-gray-700/50 text-center bg-gradient-to-r from-gray-800/30 to-gray-700/30">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="px-6 py-3 bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 rounded-lg transition-all duration-200 whitespace-nowrap"
          >
            Load More Tickets
          </motion.button>
        </div>
      )}
    </div>
  );
}
