// src/lib/email-service.ts
import { getEmailNotificationService } from '@/server/services/email/emailNotificationService';

// Re-export the sendMemberInviteReminderEmail function for use in background jobs
export async function sendMemberInviteReminderEmail(data: {
  to: string;
  memberName: string;
  gymName: string;
  invitedByName: string;
  planName?: string;
  planPrice?: number;
  inviteId: string;
  daysRemaining: number;
}): Promise<boolean> {
  const emailService = getEmailNotificationService();
  return emailService.sendMemberInviteReminderEmail(data);
}