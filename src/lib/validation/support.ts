import { z } from "zod";
// Note: DOMPurify import removed - implement server-side sanitization as needed
import { TicketStatus, TicketPriority, GymRole } from "@/types/support";

// Rate limiting configuration
export const RATE_LIMITS = {
  MESSAGE_SEND: {
    maxRequests: 10,
    windowMs: 60 * 1000, // 1 minute
  },
  TICKET_CREATE: {
    maxRequests: 5,
    windowMs: 60 * 1000, // 1 minute
  },
  SEARCH: {
    maxRequests: 30,
    windowMs: 60 * 1000, // 1 minute
  },
};

// Content validation schemas
export const ticketValidation = {
  create: z.object({
    subject: z
      .string()
      .min(1, "Subject is required")
      .max(200, "Subject must be less than 200 characters")
      .refine((val) => val.trim().length > 0, "Subject cannot be empty"),
    description: z
      .string()
      .min(1, "Description is required")
      .max(5000, "Description must be less than 5000 characters")
      .refine((val) => val.trim().length > 0, "Description cannot be empty"),
    priority: z.nativeEnum(TicketPriority).default(TicketPriority.MEDIUM),
    category: z
      .string()
      .max(100, "Category must be less than 100 characters")
      .optional()
      .transform((val) => val?.trim() || undefined),
    tags: z
      .array(z.string().max(50, "Tag must be less than 50 characters"))
      .max(10, "Maximum 10 tags allowed")
      .default([])
      .transform((tags) => tags.map(tag => tag.trim()).filter(tag => tag.length > 0)),
    originatingRole: z.nativeEnum(GymRole).default(GymRole.MEMBER),
    dashboardContext: z.enum(["member", "staff", "admin"]).default("member"),
    gymId: z.string().optional(),
  }),

  update: z.object({
    ticketId: z.string().min(1, "Ticket ID is required"),
    subject: z
      .string()
      .min(1, "Subject is required")
      .max(200, "Subject must be less than 200 characters")
      .optional(),
    description: z
      .string()
      .min(1, "Description is required")
      .max(5000, "Description must be less than 5000 characters")
      .optional(),
    status: z.nativeEnum(TicketStatus).optional(),
    priority: z.nativeEnum(TicketPriority).optional(),
    category: z
      .string()
      .max(100, "Category must be less than 100 characters")
      .optional(),
    tags: z
      .array(z.string().max(50, "Tag must be less than 50 characters"))
      .max(10, "Maximum 10 tags allowed")
      .optional(),
    assignedToSuperAdminUserId: z.string().optional(),
    satisfactionScore: z.number().min(1).max(5).optional(),
  }),

  search: z.object({
    query: z
      .string()
      .max(500, "Search query must be less than 500 characters")
      .optional()
      .transform((val) => val?.trim()),
    status: z.nativeEnum(TicketStatus).optional(),
    priority: z.nativeEnum(TicketPriority).optional(),
    originatingRole: z.nativeEnum(GymRole).optional(),
    dashboardContext: z.string().optional(),
    assignedToSuperAdminUserId: z.string().optional(),
    createdByAdminProfileId: z.string().optional(),
    dateRange: z.object({
      start: z.date(),
      end: z.date(),
    }).optional(),
    page: z.number().min(1).max(1000).default(1),
    limit: z.number().min(1).max(100).default(20),
    sortBy: z.enum(["newest", "oldest", "updated", "priority", "role"]).default("newest"),
  }),
};

export const messageValidation = {
  send: z.object({
    ticketId: z.string().min(1, "Ticket ID is required"),
    content: z
      .string()
      .min(1, "Message content is required")
      .max(2000, "Message must be less than 2000 characters")
      .refine((val) => val.trim().length > 0, "Message cannot be empty"),
    messageType: z.enum(["TEXT", "SYSTEM", "INTERNAL"]).default("TEXT"),
    replyToId: z.string().optional(),
    dashboardContext: z.enum(["member", "staff", "admin", "superadmin"]).optional(),
  }),

  edit: z.object({
    messageId: z.string().min(1, "Message ID is required"),
    content: z
      .string()
      .min(1, "Message content is required")
      .max(2000, "Message must be less than 2000 characters")
      .refine((val) => val.trim().length > 0, "Message cannot be empty"),
  }),

  reaction: z.object({
    messageId: z.string().min(1, "Message ID is required"),
    emoji: z
      .string()
      .min(1, "Emoji is required")
      .max(10, "Emoji must be less than 10 characters")
      .regex(/^[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]$/u, "Invalid emoji"),
  }),
};

export const internalNoteValidation = {
  add: z.object({
    ticketId: z.string().min(1, "Ticket ID is required"),
    content: z
      .string()
      .min(1, "Note content is required")
      .max(2000, "Note must be less than 2000 characters")
      .refine((val) => val.trim().length > 0, "Note cannot be empty"),
  }),
};

// Content sanitization functions
export function sanitizeHtml(content: string): string {
  // Basic HTML sanitization - in production, use a proper sanitization library
  return content
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .trim();
}

export function sanitizeText(content: string): string {
  return content
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .replace(/javascript:/gi, '') // Remove javascript: URLs
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim();
}

export function sanitizeSearchQuery(query: string): string {
  return query
    .replace(/[<>'"]/g, '') // Remove potential XSS characters
    .replace(/[;()]/g, '') // Remove SQL injection characters
    .trim()
    .substring(0, 500); // Limit length
}

// Input validation helpers
export function validateFileUpload(file: File): { isValid: boolean; error?: string } {
  const maxSize = 10 * 1024 * 1024; // 10MB
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];

  if (file.size > maxSize) {
    return { isValid: false, error: 'File size must be less than 10MB' };
  }

  if (!allowedTypes.includes(file.type)) {
    return { isValid: false, error: 'File type not allowed' };
  }

  // Check for potentially malicious file names
  const dangerousPatterns = [
    /\.exe$/i,
    /\.bat$/i,
    /\.cmd$/i,
    /\.scr$/i,
    /\.vbs$/i,
    /\.js$/i,
    /\.jar$/i,
    /\.php$/i,
    /\.asp$/i,
    /\.jsp$/i,
  ];

  if (dangerousPatterns.some(pattern => pattern.test(file.name))) {
    return { isValid: false, error: 'File type not allowed for security reasons' };
  }

  return { isValid: true };
}

// Rate limiting helpers
export class RateLimiter {
  private requests: Map<string, number[]> = new Map();

  isAllowed(key: string, maxRequests: number, windowMs: number): boolean {
    const now = Date.now();
    const windowStart = now - windowMs;
    
    // Get existing requests for this key
    const keyRequests = this.requests.get(key) || [];
    
    // Filter out old requests
    const recentRequests = keyRequests.filter(time => time > windowStart);
    
    // Check if under limit
    if (recentRequests.length >= maxRequests) {
      return false;
    }
    
    // Add current request
    recentRequests.push(now);
    this.requests.set(key, recentRequests);
    
    return true;
  }

  getRemainingRequests(key: string, maxRequests: number, windowMs: number): number {
    const now = Date.now();
    const windowStart = now - windowMs;
    
    const keyRequests = this.requests.get(key) || [];
    const recentRequests = keyRequests.filter(time => time > windowStart);
    
    return Math.max(0, maxRequests - recentRequests.length);
  }

  getResetTime(key: string, windowMs: number): number {
    const keyRequests = this.requests.get(key) || [];
    if (keyRequests.length === 0) return 0;
    
    const oldestRequest = Math.min(...keyRequests);
    return oldestRequest + windowMs;
  }
}

// Global rate limiter instance
export const rateLimiter = new RateLimiter();

// Validation middleware for tRPC
export function validateRateLimit(
  userId: string,
  action: keyof typeof RATE_LIMITS
): { allowed: boolean; error?: string; retryAfter?: number } {
  const config = RATE_LIMITS[action];
  const key = `${userId}:${action}`;
  
  if (!rateLimiter.isAllowed(key, config.maxRequests, config.windowMs)) {
    const resetTime = rateLimiter.getResetTime(key, config.windowMs);
    const retryAfter = Math.ceil((resetTime - Date.now()) / 1000);
    
    return {
      allowed: false,
      error: `Rate limit exceeded. Try again in ${retryAfter} seconds.`,
      retryAfter,
    };
  }
  
  return { allowed: true };
}

// Content moderation helpers
export function containsProfanity(content: string): boolean {
  // Basic profanity filter - in production, use a more sophisticated service
  const profanityWords: string[] = [
    // Add profanity words here as needed
  ];
  
  const lowerContent = content.toLowerCase();
  return profanityWords.some(word => lowerContent.includes(word));
}

export function containsSpam(content: string): boolean {
  // Basic spam detection
  const spamPatterns = [
    /(.)\1{10,}/, // Repeated characters
    /https?:\/\/[^\s]+/gi, // Multiple URLs
    /\b(buy|sale|discount|offer|free|win|prize)\b/gi, // Spam keywords
  ];
  
  // Check for excessive repetition
  if (spamPatterns[0].test(content)) return true;
  
  // Check for multiple URLs
  const urls = content.match(spamPatterns[1]);
  if (urls && urls.length > 2) return true;
  
  // Check for spam keywords (more than 3)
  const spamWords = content.match(spamPatterns[2]);
  if (spamWords && spamWords.length > 3) return true;
  
  return false;
}

export function validateContent(content: string): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (containsProfanity(content)) {
    errors.push("Content contains inappropriate language");
  }
  
  if (containsSpam(content)) {
    errors.push("Content appears to be spam");
  }
  
  return {
    isValid: errors.length === 0,
    errors,
  };
}