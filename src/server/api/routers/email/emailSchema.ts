// src/server/api/routers/email/emailSchema.ts
import { z } from "zod";

// Contact form submission schema
export const contactFormInput = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().trim().email("Invalid email address"),
  subject: z.string().trim().min(1, "Subject is required").max(200),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(1000),
  source: z.string().trim().optional().default("Contact Form"),
});

// Test email schema (development only)
export const testEmailInput = z.object({
  testEmail: z.string().email("Invalid email address"),
  templateType: z.enum(["welcome", "invitation", "payment", "class", "basic"]).optional().default("welcome"),
});

// Invitation acceptance schema
export const acceptInvitationInput = z.object({
  inviteId: z.string().cuid("Invalid invitation ID"),
});

// Bulk notification schema
export const bulkNotificationInput = z.object({
  subject: z.string().min(1, "Subject is required").max(200),
  message: z.string().min(10, "Message must be at least 10 characters").max(2000),
  userIds: z.array(z.string().cuid()).optional(),
  userRoles: z.array(z.enum(["SUPERADMIN", "ADMIN", "USER"])).optional(),
});

// Scheduled tasks authorization schema
export const scheduledTasksInput = z.object({
  token: z.string().min(10, "Invalid authorization token"),
});

export type ContactFormInput = z.infer<typeof contactFormInput>;
export type TestEmailInput = z.infer<typeof testEmailInput>;
export type AcceptInvitationInput = z.infer<typeof acceptInvitationInput>;
export type BulkNotificationInput = z.infer<typeof bulkNotificationInput>;
export type ScheduledTasksInput = z.infer<typeof scheduledTasksInput>;
