import { TicketStatus, TicketPriority } from "@/types/support";

export interface Ticket {
  id: string;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  createdAt: string;
  updatedAt: string;
  createdBy: {
    id: string;
    name: string;
    imageUrl?: string;
    role: string;
    email: string;
  };
  messages: any[];
  internalNotes: any[];
}

// Helper function to format ticket data
export const formatTicketData = (data: any): Ticket => {
  return {
    id: data.id,
    subject: data.subject,
    status: data.status as TicketStatus,
    priority: data.priority as TicketPriority,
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
      attachments: m.attachments || [],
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

// Status and priority color functions moved to @/lib/support/utils for better organization

// File utility functions moved to @/lib/support/fileUpload for better organization

