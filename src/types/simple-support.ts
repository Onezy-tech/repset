// =============================================================================
// SIMPLE SUPPORT SYSTEM TYPES
// =============================================================================

import { SimpleSupportMessageType, SimpleSupportPriority, SimpleSupportStatus } from "@/types/prisma-enums";

// Re-export Prisma enums for easy access
export { SimpleSupportMessageType, SimpleSupportPriority, SimpleSupportStatus };

// Basic ticket interface
export interface SupportTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  status: SimpleSupportStatus;
  priority: SimpleSupportPriority;
  createdByUserId: string;
  gymId: string | null;
  createdAt: string;
  updatedAt: string;

  // Relations
  createdByUser?: {
    id: string;
    name: string | null;
    email: string;
    imageUrl: string | null;
  };
  gym?: {
    id: string;
    name: string;
  } | null;
  messages?: SupportMessage[];
  messageCount?: number;
  lastMessageAt?: string;
}

// Simple message interface
export interface SupportMessage {
  id: string;
  content: string;
  ticketId: string;
  senderId: string;
  messageType: SimpleSupportMessageType;
  createdAt: string;

  // Relations
  sender?: {
    id: string;
    name: string | null;
    email: string;
    imageUrl: string | null;
    role: string;
  };
}

// Forms and inputs
export interface CreateTicketInput {
  subject: string;
  description: string;
  priority: SimpleSupportPriority;
  gymId?: string;
}

export interface SendMessageInput {
  ticketId: string;
  content: string;
}

export interface UpdateTicketStatusInput {
  ticketId: string;
  status: SimpleSupportStatus;
}

// API responses
export interface TicketListResponse {
  tickets: SupportTicket[];
  total: number;
}

export interface TicketDetailResponse {
  ticket: SupportTicket;
  currentUserId: string;
}
