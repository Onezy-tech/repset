// Support system type definitions
// These types mirror the Prisma schema enums but are available even if Prisma client isn't generated

import { User } from "./types";
import { ParticipantRole } from "@prisma/client";

export enum TicketStatus {
  OPEN = "OPEN",
  PENDING = "PENDING",
  RESOLVED = "RESOLVED",
  CLOSED = "CLOSED",
}

export enum TicketPriority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  URGENT = "URGENT",
}

export enum GymRole {
  MEMBER = "MEMBER",
  STAFF = "STAFF",
  ADMIN = "ADMIN",
}

export enum MessageType {
  TEXT = "TEXT",
  SYSTEM = "SYSTEM",
  INTERNAL = "INTERNAL",
  ATTACHMENT = "ATTACHMENT",
}

// ParticipantRole is now imported from @prisma/client

// Interface definitions for components
export interface TicketSummary {
  id: string;
  ticketNumber: string;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  createdAt: Date;
  updatedAt: Date;
  messageCount: number;
  lastMessageAt?: Date;
  originatingRole?: GymRole;
  dashboardContext?: string;
  createdBy: {
    name: string | null;
    email: string;
  };
}

export interface MessageAttachment {
  id: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  createdAt?: string;
}

export interface Message {
  id: string;
  content: string;
  senderId: string;
  senderName: string;
  senderImageUrl?: string;
  createdAt: string;
  messageType: MessageType;
  editedAt?: string;
  editedBy?: string;
  replyToId?: string;
  attachments?: MessageAttachment[];
}

export interface TicketDetails extends TicketSummary {
  description: string;
  category?: string;
  tags: string[];
  responseTime?: number;
  resolutionTime?: number;
  satisfactionScore?: number;
  messages: Message[];
  internalNotes?: TicketNote[];
  participants?: TicketParticipant[];
}

export interface TicketNote {
  id: string;
  ticketId: string;
  authorId: string;
  author?: User;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TicketParticipant {
  id: string;
  ticketId: string;
  userId: string;
  user?: User;
  role: ParticipantRole;
  joinedAt: Date;
  lastSeenAt?: Date;
  leftAt?: Date;
}

export interface CreateTicketInput {
  subject: string;
  description: string;
  priority: TicketPriority;
  category?: string;
  tags: string[];
  originatingRole: GymRole;
  dashboardContext: string;
  gymId?: string;
  attachments?: {
    fileName: string;
    fileUrl: string;
    fileSize: number;
    mimeType: string;
  }[];
}

export interface SendMessageInput {
  ticketId: string;
  content: string;
  messageType?: MessageType;
  replyToId?: string;
  dashboardContext?: string;
}

export interface UpdateTicketInput {
  ticketId: string;
  subject?: string;
  description?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  category?: string;
  tags?: string[];
  satisfactionScore?: number;
}

export interface TicketFilters {
  query?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  originatingRole?: GymRole;
  dashboardContext?: string;
  createdByUserId?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  page?: number;
  limit?: number;
  sortBy?: "newest" | "oldest" | "updated" | "priority" | "role";
}

export interface SearchResult {
  tickets: TicketSummary[];
  total: number;
  page: number;
  limit: number;
  pages: number;
  highlights?: {
    [ticketId: string]: {
      subject?: string[];
      content?: string[];
    };
  };
}

export interface TicketStats {
  total: number;
  open: number;
  pending: number;
  resolved: number;
  closed: number;
  byRole?: {
    member: number;
    staff: number;
    admin: number;
  };
  byPriority?: {
    low: number;
    medium: number;
    high: number;
    urgent: number;
  };
}
