// Types for support tickets used in SuperAdminSupportPage and related components

export type TicketStatus = "OPEN" | "PENDING" | "RESOLVED" | "CLOSED";

export interface TicketSummary {
  id: string;
  ticketNumber: string;
  subject: string;
  status: TicketStatus;
  priority?: "LOW" | "MEDIUM" | "HIGH";
  createdAt: Date;
  updatedAt: Date;
  lastMessageAt?: Date;
  originatingRole: "ADMIN" | "MEMBER" | "STAFF";
  dashboardContext: string;
  createdBy: {
    name: string;
    email: string;
  };
  messageCount: number;
}
