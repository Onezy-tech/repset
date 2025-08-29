import { format } from "date-fns";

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
  messages: any[];
  internalNotes: any[];
}

// Helper function to format ticket data
export const formatTicketData = (data: any): Ticket => {
  return {
    id: data.id,
    subject: data.subject,
    status: data.status as Ticket["status"],
    priority: data.priority as Ticket["priority"],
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

export const getStatusColor = (status: Ticket["status"]) => {
  switch (status) {
    case "OPEN": return "bg-orange-100 text-orange-800";
    case "PENDING": return "bg-yellow-100 text-yellow-800";
    case "RESOLVED": return "bg-green-100 text-green-800";
    case "CLOSED": return "bg-gray-100 text-gray-800";
    default: return "bg-gray-100 text-gray-800";
  }
};

export const getPriorityColor = (priority: Ticket["priority"]) => {
  switch (priority) {
    case "LOW": return "bg-green-100 text-green-800";
    case "MEDIUM": return "bg-yellow-100 text-yellow-800";
    case "HIGH": return "bg-orange-100 text-orange-800";
    case "URGENT": return "bg-red-100 text-red-800";
    default: return "bg-gray-100 text-gray-800";
  }
};

export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const isImageFile = (mimeType: string): boolean => {
  return mimeType.startsWith('image/');
};

export const formatMessageTime = (dateString: string): string => {
  return format(new Date(dateString), "p");
};

export const formatTicketDate = (dateString: string): string => {
  return format(new Date(dateString), "PPP 'at' p");
};