import { TicketStatus, TicketPriority, GymRole } from "@/types/support";
import { ParticipantRole } from "@prisma/client";

/**
 * Get CSS classes for ticket status badges
 */
export function getStatusColor(status: TicketStatus): string {
  switch (status) {
    case TicketStatus.OPEN:
      return "bg-orange-100 text-orange-800";
    case TicketStatus.PENDING:
      return "bg-yellow-100 text-yellow-800";
    case TicketStatus.RESOLVED:
      return "bg-green-100 text-green-800";
    case TicketStatus.CLOSED:
      return "bg-gray-100 text-gray-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

/**
 * Get CSS classes for priority badges
 */
export function getPriorityColor(priority: TicketPriority): string {
  switch (priority) {
    case TicketPriority.LOW:
      return "bg-green-100 text-green-800";
    case TicketPriority.MEDIUM:
      return "bg-yellow-100 text-yellow-800";
    case TicketPriority.HIGH:
      return "bg-orange-100 text-orange-800";
    case TicketPriority.URGENT:
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

/**
 * Get CSS classes for role badges
 */
export function getRoleColor(role: GymRole): string {
  switch (role) {
    case GymRole.MEMBER:
      return "bg-blue-100 text-blue-800";
    case GymRole.STAFF:
      return "bg-purple-100 text-purple-800";
    case GymRole.ADMIN:
      return "bg-orange-100 text-orange-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

/**
 * Get dashboard title based on context
 */
export function getDashboardTitle(dashboardContext: string): string {
  switch (dashboardContext) {
    case "member": return "Member Support Tickets";
    case "staff": return "Staff Support Tickets";
    case "admin": return "Admin Support Tickets";
    case "superadmin": return "All Support Tickets";
    default: return "Support Tickets";
  }
}

/**
 * Get dashboard description based on context
 */
export function getDashboardDescription(dashboardContext: string): string {
  switch (dashboardContext) {
    case "member": return "View and manage your membership support requests";
    case "staff": return "View and manage your staff support requests";
    case "admin": return "View and manage your admin support requests";
    case "superadmin": return "View and manage all support tickets across all roles";
    default: return "View and manage support tickets";
  }
}

/**
 * Generate ticket URLs based on context
 */
export function getTicketUrls(dashboardContext: string, gymId?: string) {
  const basePath = gymId ? `/${gymId}/${dashboardContext}` : `/${dashboardContext}`;
  
  return {
    list: `${basePath}/support`,
    create: `${basePath}/support/new`,
    view: (ticketId: string) => `${basePath}/support/${ticketId}`
  };
}

/**
 * Format time duration in human readable format
 */
export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}m`;
  }
  
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (hours < 24) {
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  }
  
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  
  return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
}



/**
 * Validate file upload for support tickets
 */
export function validateFileUpload(file: File): { isValid: boolean; error?: string } {
  const maxSize = 4 * 1024 * 1024; // 4MB
  const allowedTypes = [
    'image/jpeg',
    'image/png', 
    'image/gif',
    'application/pdf',
    'text/plain'
  ];
  
  if (file.size > maxSize) {
    return { isValid: false, error: 'File size must be less than 4MB' };
  }
  
  if (!allowedTypes.includes(file.type)) {
    return { isValid: false, error: 'File type not supported. Allowed: JPEG, PNG, GIF, PDF, TXT' };
  }
  
  return { isValid: true };
}

/**
 * Validate multiple files for support tickets
 */
export function validateSupportFiles(files: File[]): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  const maxFiles = 5;
  
  if (files.length > maxFiles) {
    errors.push(`Maximum ${maxFiles} files allowed`);
    return { isValid: false, errors };
  }
  
  files.forEach((file, index) => {
    const validation = validateFileUpload(file);
    if (!validation.isValid) {
      errors.push(`File ${index + 1} (${file.name}): ${validation.error}`);
    }
  });
  
  return { isValid: errors.length === 0, errors };
}

/**
 * Generate ticket number
 */
export function generateTicketNumber(count: number): string {
  return `TKT-${String(count + 1).padStart(6, "0")}`;
}

/**
 * Determine user's participant role for support tickets
 * Returns Prisma ParticipantRole enum values
 */
export async function determineUserParticipantRole(
  userId: string,
  prisma: any
): Promise<ParticipantRole> {
  // Check if user is super admin
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { adminProfile: true }
  });

  if (user?.platformRoles === "SUPERADMIN") {
    return ParticipantRole.SUPPORT;
  }

  // Check user's gym roles
  const userRoles = await prisma.userRole.findMany({
    where: { userId },
  });

  // Check role hierarchy: Admin > Staff > Member
  if (user?.adminProfile) {
    return ParticipantRole.ADMIN;
  } else if (userRoles.some((role: any) => role.role === "ADMIN")) {
    return ParticipantRole.ADMIN;
  } else if (userRoles.some((role: any) => role.role === "STAFF")) {
    return ParticipantRole.STAFF;
  } else {
    return ParticipantRole.MEMBER;
  }
}