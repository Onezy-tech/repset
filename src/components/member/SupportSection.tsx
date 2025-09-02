"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageCircle,
  Phone,
  Mail,
  Ticket,
  ChevronDown,
  ChevronRight,
  Clock,
  AlertCircle,
  CheckCircle,
  Plus,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  SupportSectionProps,
  mockTickets,
  mockFAQs,
  FAQItem,
} from "@/types/member/support";
import {
  SimpleSupportStatus,
  SimpleSupportPriority,
} from "@/types/simple-support";
import { CreateTicketModal } from "./modals/CreateTicketModal";
import { LiveChatModal } from "./modals/LiveChatModal";

/**
 * Get status badge configuration
 */
const getStatusConfig = (status: SimpleSupportStatus) => {
  switch (status) {
    case "OPEN":
      return {
        icon: AlertCircle,
        color: "text-red-400 bg-red-400/10 border-red-400/20",
        label: "Open",
      };
    case "PENDING":
      return {
        icon: Clock,
        color: "text-yellow-400 bg-yellow-400/10 border-yellow-400/20",
        label: "In Progress",
      };
    case "RESOLVED":
      return {
        icon: CheckCircle,
        color: "text-green-400 bg-green-400/10 border-green-400/20",
        label: "Resolved",
      };
    default:
      return {
        icon: Clock,
        color: "text-gray-400 bg-gray-400/10 border-gray-400/20",
        label: "Unknown",
      };
  }
};

/**
 * Get priority badge configuration
 */
const getPriorityConfig = (priority: SimpleSupportPriority) => {
  switch (priority) {
    case "HIGH":
      return {
        color: "text-red-400 bg-red-400/10 border-red-400/20",
        label: "High",
      };
    case "MEDIUM":
      return {
        color: "text-yellow-400 bg-yellow-400/10 border-yellow-400/20",
        label: "Medium",
      };
    case "LOW":
      return {
        color: "text-green-400 bg-green-400/10 border-green-400/20",
        label: "Low",
      };
    default:
      return {
        color: "text-gray-400 bg-gray-400/10 border-gray-400/20",
        label: "Unknown",
      };
  }
};

/**
 * Status Badge Component
 */
const StatusBadge: React.FC<{ status: SimpleSupportStatus }> = ({ status }) => {
  const config = getStatusConfig(status);
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border",
        config.color
      )}
    >
      <Icon className="h-3 w-3" />
      {config.label}
    </span>
  );
};

/**
 * Priority Badge Component
 */
const PriorityBadge: React.FC<{ priority: SimpleSupportPriority }> = ({
  priority,
}) => {
  const config = getPriorityConfig(priority);

  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border",
        config.color
      )}
    >
      {config.label}
    </span>
  );
};

/**
 * Contact Option Card Component
 */
const ContactCard: React.FC<{
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  gradient: string;
  onClick: () => void;
  delay: number;
}> = ({ title, description, icon: Icon, gradient, onClick, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3, delay }}
    whileHover={{ scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className={cn(
      "bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 cursor-pointer",
      "relative overflow-hidden hover:border-gray-700 transition-colors"
    )}
  >
    <div className={cn("absolute inset-0 opacity-10", gradient)} />
    <div className="relative z-10">
      <Icon className="h-8 w-8 text-white mb-4" />
      <h4 className="text-lg font-semibold text-white mb-2">{title}</h4>
      <p className="text-gray-400 text-sm">{description}</p>
    </div>
  </motion.div>
);

/**
 * FAQ Item Component
 */
const FAQItemComponent: React.FC<{
  faq: FAQItem;
  isExpanded: boolean;
  onToggle: () => void;
  delay: number;
}> = ({ faq, isExpanded, onToggle, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.2, delay }}
    className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl overflow-hidden"
  >
    <button
      onClick={onToggle}
      className="w-full p-4 text-left flex items-center justify-between hover:bg-gray-800/30 transition-colors"
    >
      <span className="text-white font-medium">{faq.question}</span>
      <motion.div
        animate={{ rotate: isExpanded ? 90 : 0 }}
        transition={{ duration: 0.2 }}
      >
        <ChevronRight className="h-4 w-4 text-gray-400" />
      </motion.div>
    </button>
    <AnimatePresence>
      {isExpanded && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="border-t border-gray-800"
        >
          <div className="p-4 text-gray-300 text-sm">{faq.answer}</div>
        </motion.div>
      )}
    </AnimatePresence>
  </motion.div>
);

/**
 * Format date display
 */
const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

/**
 * SupportSection component with comprehensive support features
 */
export const SupportSection: React.FC<SupportSectionProps> = ({
  tickets = mockTickets,
  isLoading = false,
  className,
}) => {
  const [showCreateTicketModal, setShowCreateTicketModal] = useState(false);
  const [showLiveChatModal, setShowLiveChatModal] = useState(false);
  const [expandedFAQ, setExpandedFAQ] = useState<string | null>(null);

  // Show loading state
  if (isLoading) {
    return (
      <div className={cn("space-y-6", className)}>
        {/* Contact Cards Loading */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 animate-pulse"
            >
              <div className="space-y-4">
                <div className="h-8 w-8 bg-gray-700 rounded"></div>
                <div className="space-y-2">
                  <div className="h-5 bg-gray-700 rounded w-24"></div>
                  <div className="h-4 bg-gray-700 rounded w-32"></div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Tickets Loading */}
        <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
          <div className="space-y-4">
            <div className="h-6 bg-gray-700 rounded w-48"></div>
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 bg-gray-700 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className={cn("space-y-6", className)}
      >
        {/* Contact Options */}
        <div>
          <h3 className="text-xl font-semibold text-white mb-4">Get Support</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <ContactCard
              title="Live Chat"
              description="Chat with our support team in real-time"
              icon={MessageCircle}
              gradient="bg-gradient-to-br from-green-600 to-green-800"
              onClick={() => setShowLiveChatModal(true)}
              delay={0}
            />
            <ContactCard
              title="Call Support"
              description="Speak directly with our support team"
              icon={Phone}
              gradient="bg-gradient-to-br from-blue-600 to-blue-800"
              onClick={() => window.open("tel:+1234567890")}
              delay={0.1}
            />
            <ContactCard
              title="Email Us"
              description="Send us an email and we'll get back to you"
              icon={Mail}
              gradient="bg-gradient-to-br from-purple-600 to-purple-800"
              onClick={() => window.open("mailto:support@gym.com")}
              delay={0.2}
            />
          </div>
        </div>

        {/* Recent Tickets */}
        <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl overflow-hidden">
          <div className="p-6 border-b border-gray-800">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-semibold text-white mb-1">
                  Recent Tickets
                </h3>
                <p className="text-gray-400 text-sm">
                  Track your support requests
                </p>
              </div>
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Button
                  onClick={() => setShowCreateTicketModal(true)}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Ticket
                </Button>
              </motion.div>
            </div>
          </div>

          <div className="p-6">
            {tickets.length === 0 ? (
              <div className="text-center py-8">
                <Ticket className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h4 className="text-lg font-medium text-white mb-2">
                  No tickets yet
                </h4>
                <p className="text-gray-400 mb-4">
                  You haven't created any support tickets
                </p>
                <Button
                  onClick={() => setShowCreateTicketModal(true)}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Ticket
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <AnimatePresence>
                  {tickets.map((ticket, index) => (
                    <motion.div
                      key={ticket.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: index * 0.05 }}
                      className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 hover:bg-gray-800/70 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="text-white font-medium">
                              {ticket.subject}
                            </h4>
                            <span className="text-gray-400 text-sm">
                              #{ticket.ticketNumber}
                            </span>
                          </div>
                          <p className="text-gray-400 text-sm line-clamp-2">
                            {ticket.description}
                          </p>
                        </div>
                        <div className="flex flex-col gap-2 ml-4">
                          <StatusBadge status={ticket.status} />
                          <PriorityBadge priority={ticket.priority} />
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-sm text-gray-400">
                        <div className="flex items-center gap-4">
                          <span>Created {formatDate(ticket.createdAt)}</span>
                          <span>{ticket.messageCount} messages</span>
                        </div>
                        {ticket.lastMessageAt && (
                          <span>
                            Last message {formatDate(ticket.lastMessageAt)}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>

        {/* FAQ Section */}
        <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl overflow-hidden">
          <div className="p-6 border-b border-gray-800">
            <div className="flex items-center gap-3">
              <HelpCircle className="h-5 w-5 text-blue-400" />
              <div>
                <h3 className="text-xl font-semibold text-white">
                  Frequently Asked Questions
                </h3>
                <p className="text-gray-400 text-sm">
                  Find quick answers to common questions
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-3">
            {mockFAQs.map((faq, index) => (
              <FAQItemComponent
                key={faq.id}
                faq={faq}
                isExpanded={expandedFAQ === faq.id}
                onToggle={() =>
                  setExpandedFAQ(expandedFAQ === faq.id ? null : faq.id)
                }
                delay={index * 0.05}
              />
            ))}
          </div>
        </div>
      </motion.div>

      {/* Modals */}
      <CreateTicketModal
        isOpen={showCreateTicketModal}
        onClose={() => setShowCreateTicketModal(false)}
      />
      <LiveChatModal
        isOpen={showLiveChatModal}
        onClose={() => setShowLiveChatModal(false)}
      />
    </>
  );
};

export default SupportSection;
