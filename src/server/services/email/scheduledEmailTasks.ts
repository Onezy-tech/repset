// src/server/services/email/scheduledEmailTasks.ts
import { prisma } from '@/db';
import {  InviteStatus  } from "@/lib/prisma/generated/client";
import { EmailNotificationService, getEmailNotificationService } from './emailNotificationService';

export class ScheduledEmailTasks {
  private emailService: EmailNotificationService;

  constructor() {
    this.emailService = getEmailNotificationService();
  }

  // Send subscription expiry reminders
  async sendSubscriptionExpiryReminders(): Promise<void> {
    try {
      const threeDaysFromNow = new Date();
      threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

      const sevenDaysFromNow = new Date();
      sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

      const oneDayFromNow = new Date();
      oneDayFromNow.setDate(oneDayFromNow.getDate() + 1);

      // Check gym subscriptions expiring in 1, 3, or 7 days
      const expiringGymSubscriptions = await prisma.gymSubscription.findMany({
        where: {
          status: 'ACTIVE',
          currentPeriodEnd: {
            lte: sevenDaysFromNow,
            gte: new Date(),
          },
        },
        include: {
          memberProfile: {
            include: {
              user: true,
            },
          },
          plan: {
            include: {
              gym: true,
            },
          },
        },
      });

      // Check platform subscriptions expiring in 1, 3, or 7 days
      const expiringPlatformSubscriptions = await prisma.platformSubscription.findMany({
        where: {
          status: 'ACTIVE',
          currentPeriodEnd: {
            lte: sevenDaysFromNow,
            gte: new Date(),
          },
        },
        include: {
          adminProfile: {
            include: {
              user: true,
            },
          },
          plan: true,
        },
      });

      // Send reminders for gym subscriptions
      for (const subscription of expiringGymSubscriptions) {
        if (!subscription.currentPeriodEnd) continue;

        const daysUntilExpiry = Math.ceil(
          (subscription.currentPeriodEnd.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
        );

        // Only send reminders at 7, 3, and 1 day marks
        if ([1, 3, 7].includes(daysUntilExpiry)) {
          await this.emailService.sendSubscriptionExpiryReminder(subscription.id, 'gym');
        }
      }

      // Send reminders for platform subscriptions
      for (const subscription of expiringPlatformSubscriptions) {
        if (!subscription.currentPeriodEnd) continue;

        const daysUntilExpiry = Math.ceil(
          (subscription.currentPeriodEnd.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
        );

        // Only send reminders at 7, 3, and 1 day marks
        if ([1, 3, 7].includes(daysUntilExpiry)) {
          await this.emailService.sendSubscriptionExpiryReminder(subscription.id, 'platform');
        }
      }

    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error sending subscription expiry reminders:', error);
    }
  }

  // Clean up expired invitations
  async cleanupExpiredInvitations(): Promise<void> {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      // Mark invitations older than 30 days as expired
      const expiredInvites = await prisma.memberInvite.updateMany({
        where: {
          inviteStatus: InviteStatus.PENDING,
          createdAt: {
            lt: thirtyDaysAgo,
          },
        },
        data: {
          inviteStatus: InviteStatus.EXPIRED,
        },
      });

    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error cleaning up expired invitations:', error);
    }
  }

  // Send class reminders (24 hours before class)
  async sendClassReminders(): Promise<void> {
    try {
      // TODO: Re-enable when classRegistration model is available
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error sending class reminders:', error);
    }
  }

  // Send weekly summary emails to gym admins
  async sendWeeklySummaryToAdmins(): Promise<void> {
    try {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      const gyms = await prisma.gym.findMany({
        where: {
          status: 'ACTIVE',
        },
        include: {
          creator: {
            include: {
              user: true,
            },
          },
          admins: {
            include: {
              user: true,
            },
          },
          userRoles: {
            where: {
              createdAt: {
                gte: oneWeekAgo,
              },
            },
          },
          // classes: { // Disabled - model doesn't exist
          //   where: {
          //     createdAt: {
          //       gte: oneWeekAgo,
          //     },
          //   },
          // },
          Payment: {
            where: {
              status: 'CAPTURED',
              createdAt: {
                gte: oneWeekAgo,
              },
            },
          },
        },
      });

      for (const gym of gyms) {
        // TODO: Fix this when gym relations are properly defined
        const adminEmails = [
          // gym.creator.user.email,
          // ...gym.admins.map(admin => admin.user.email),
        ].filter((email, index, arr) => arr.indexOf(email) === index); // Remove duplicates

        const weeklyStats = {
          newMembers: 0, // gym.userRoles.filter(role => role.role === 'MEMBER').length,
          newClasses: 0, // gym.classes.length,
          totalRevenue: 0, // gym.Payment.reduce((sum, payment) => sum + payment.amount, 0),
        };

        // Create a simple weekly summary email
        const subject = `Weekly Summary for ${gym.name}`;
        const html = `
          <h2>Weekly Summary for ${gym.name}</h2>
          <p>Here's what happened at your gym this week:</p>
          <ul>
            <li><strong>New Members:</strong> ${weeklyStats.newMembers}</li>
            <li><strong>New Classes Created:</strong> ${weeklyStats.newClasses}</li>
            <li><strong>Total Revenue:</strong> $${weeklyStats.totalRevenue.toFixed(2)}</li>
          </ul>
          <p>Keep up the great work!</p>
        `;
        const text = `Weekly Summary for ${gym.name}: ${weeklyStats.newMembers} new members, ${weeklyStats.newClasses} new classes, $${weeklyStats.totalRevenue.toFixed(2)} revenue.`;

        for (const email of adminEmails) {
          try {
            await this.emailService.sendRawEmail({
              to: email,
              subject,
              html,
              text,
            });
          } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Failed to send weekly summary to ${email}:`, error);
          }
        }
      }

    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error sending weekly summaries:', error);
    }
  }

  // Run all scheduled tasks
  async runAllTasks(): Promise<void> {
    await this.sendSubscriptionExpiryReminders();
    await this.cleanupExpiredInvitations();
    await this.sendClassReminders();

    // Only send weekly summaries on Mondays
    const today = new Date();
    if (today.getDay() === 1) { // Monday
      await this.sendWeeklySummaryToAdmins();
    }

  }
}

// Singleton instance
let scheduledEmailTasksInstance: ScheduledEmailTasks | null = null;

export const getScheduledEmailTasks = (): ScheduledEmailTasks => {
  if (!scheduledEmailTasksInstance) {
    scheduledEmailTasksInstance = new ScheduledEmailTasks();
  }
  return scheduledEmailTasksInstance;
};
