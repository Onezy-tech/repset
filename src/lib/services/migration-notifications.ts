import { db } from '@/server/db';
import nodemailer from 'nodemailer';
import { logger } from '../logger';
// Define MigrationStatus enum since it's not in Prisma schema yet
enum MigrationStatus {
  PENDING = "PENDING",
  PROCESSING = "PROCESSING",
  REVIEWING = "REVIEWING",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
  CANCELLED = "CANCELLED"
}

export class MigrationNotificationService {
  private transporter: nodemailer.Transporter;

  constructor() {
    // Initialize email transporter
    // In production, use your actual email service credentials
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  /**
   * Send notification for migration status change
   */
  async sendStatusChangeNotification(
    migrationRequestId: string,
    fromStatus: MigrationStatus | null,
    toStatus: MigrationStatus,
    reason?: string
  ): Promise<void> {
    try {
      const migrationRequest = await db.migrationRequest.findUnique({
        where: { id: migrationRequestId },
        include: {
          requester: {
            include: {
              user: {
                select: { id: true, name: true, email: true }
              }
            }
          },
          gym: {
            select: { name: true }
          }
        }
      });

      if (!migrationRequest) {
        logger.error('Migration request not found for notification', { migrationRequestId });
        return;
      }

      const user = migrationRequest.requester.user;
      const gymName = migrationRequest.gym?.name || 'Your Gym';

      // Create in-app notification
      await this.createInAppNotification({
        migrationRequestId,
        recipientId: user.id,
        type: 'status_change',
        title: this.getStatusChangeTitle(toStatus),
        message: this.getStatusChangeMessage(toStatus, gymName, reason)
      });

      // Send email notification
      if (user.email && process.env.SMTP_USER) {
        await this.sendStatusChangeEmail({
          to: user.email,
          userName: user.name || 'Admin',
          migrationTitle: migrationRequest.title,
          gymName,
          fromStatus,
          toStatus,
          reason
        });
      }

      logger.info('Migration status notification sent', {
        migrationRequestId,
        userId: user.id,
        fromStatus,
        toStatus
      });

    } catch (error) {
      logger.error('Error sending migration notification', {
        migrationRequestId,
        fromStatus,
        toStatus,
        error
      });
    }
  }

  /**
   * Send notification when AI processing is complete
   */
  async sendProcessingCompleteNotification(
    migrationRequestId: string,
    extractedDataSummary: string,
    confidence: number
  ): Promise<void> {
    try {
      const migrationRequest = await db.migrationRequest.findUnique({
        where: { id: migrationRequestId },
        include: {
          requester: {
            include: {
              user: {
                select: { id: true, name: true, email: true }
              }
            }
          }
        }
      });

      if (!migrationRequest) {
        logger.error('Migration request not found for processing notification', { migrationRequestId });
        return;
      }

      const user = migrationRequest.requester.user;

      // Create in-app notification
      await this.createInAppNotification({
        migrationRequestId,
        recipientId: user.id,
        type: 'processing_complete',
        title: 'Data Processing Complete',
        message: `Your migration data has been processed with ${(confidence * 100).toFixed(0)}% confidence. ${extractedDataSummary}`
      });

      // Send email if available
      if (user.email && process.env.SMTP_USER) {
        await this.sendProcessingCompleteEmail({
          to: user.email,
          userName: user.name || 'Admin',
          migrationTitle: migrationRequest.title,
          summary: extractedDataSummary,
          confidence
        });
      }

      logger.info('Processing complete notification sent', {
        migrationRequestId,
        userId: user.id,
        confidence
      });

    } catch (error) {
      logger.error('Error sending processing complete notification', {
        migrationRequestId,
        error
      });
    }
  }

  /**
   * Send notification when migration is completed
   */
  async sendMigrationCompletedNotification(
    migrationRequestId: string,
    stats: {
      membersCreated: number;
      plansCreated: number;
      paymentsCreated: number;
      classesCreated: number;
    }
  ): Promise<void> {
    try {
      const migrationRequest = await db.migrationRequest.findUnique({
        where: { id: migrationRequestId },
        include: {
          requester: {
            include: {
              user: {
                select: { id: true, name: true, email: true }
              }
            }
          },
          gym: {
            select: { id: true, name: true, slug: true }
          }
        }
      });

      if (!migrationRequest) {
        logger.error('Migration request not found for completion notification', { migrationRequestId });
        return;
      }

      const user = migrationRequest.requester.user;
      const gym = migrationRequest.gym;

      const message = `Your gym migration has been completed successfully! We've created ${stats.membersCreated} members, ${stats.plansCreated} plans, ${stats.paymentsCreated} payment records, and ${stats.classesCreated} classes.${gym ? ` You can now access your gym at /${gym.slug}` : ''}`;

      // Create in-app notification
      await this.createInAppNotification({
        migrationRequestId,
        recipientId: user.id,
        type: 'migration_complete',
        title: '🎉 Migration Complete!',
        message
      });

      // Send email if available
      if (user.email && process.env.SMTP_USER) {
        await this.sendMigrationCompletedEmail({
          to: user.email,
          userName: user.name || 'Admin',
          migrationTitle: migrationRequest.title,
          gymName: gym?.name || 'Your Gym',
          gymSlug: gym?.slug,
          stats
        });
      }

      logger.info('Migration completed notification sent', {
        migrationRequestId,
        userId: user.id,
        stats
      });

    } catch (error) {
      logger.error('Error sending migration completed notification', {
        migrationRequestId,
        error
      });
    }
  }

  /**
   * Send notification for migration failure
   */
  async sendMigrationFailedNotification(
    migrationRequestId: string,
    errorMessage: string
  ): Promise<void> {
    try {
      const migrationRequest = await db.migrationRequest.findUnique({
        where: { id: migrationRequestId },
        include: {
          requester: {
            include: {
              user: {
                select: { id: true, name: true, email: true }
              }
            }
          }
        }
      });

      if (!migrationRequest) {
        logger.error('Migration request not found for failure notification', { migrationRequestId });
        return;
      }

      const user = migrationRequest.requester.user;

      // Create in-app notification
      await this.createInAppNotification({
        migrationRequestId,
        recipientId: user.id,
        type: 'migration_failed',
        title: 'Migration Failed',
        message: `Unfortunately, your migration encountered an error: ${errorMessage}. Our team has been notified and will contact you shortly.`
      });

      // Send email if available
      if (user.email && process.env.SMTP_USER) {
        await this.sendMigrationFailedEmail({
          to: user.email,
          userName: user.name || 'Admin',
          migrationTitle: migrationRequest.title,
          errorMessage
        });
      }

      logger.info('Migration failed notification sent', {
        migrationRequestId,
        userId: user.id
      });

    } catch (error) {
      logger.error('Error sending migration failed notification', {
        migrationRequestId,
        error
      });
    }
  }

  /**
   * Notify superadmins of new migration requests
   */
  async notifySuperAdminsNewRequest(migrationRequestId: string): Promise<void> {
    try {
      const migrationRequest = await db.migrationRequest.findUnique({
        where: { id: migrationRequestId },
        include: {
          requester: {
            include: {
              user: {
                select: { name: true, email: true }
              }
            }
          }
        }
      });

      if (!migrationRequest) return;

      // Get all superadmins
      const superAdmins = await db.user.findMany({
        where: { platformRoles: 'SUPERADMIN' }
      });

      // Create notifications for each superadmin
      for (const admin of superAdmins) {
        await this.createInAppNotification({
          migrationRequestId,
          recipientId: admin.id,
          type: 'new_migration_request',
          title: 'New Migration Request',
          message: `${migrationRequest.requester.user.name || 'Admin'} has submitted a new migration request: "${migrationRequest.title}"`
        });
      }

      logger.info('Superadmin notifications sent for new migration', {
        migrationRequestId,
        superAdminCount: superAdmins.length
      });

    } catch (error) {
      logger.error('Error notifying superadmins', { migrationRequestId, error });
    }
  }

  // Private methods

  private async createInAppNotification(data: {
    migrationRequestId: string;
    recipientId: string;
    type: string;
    title: string;
    message: string;
  }): Promise<void> {
    await db.migrationNotification.create({
      data
    });
  }

  private getStatusChangeTitle(status: MigrationStatus): string {
    switch (status) {
      case 'PENDING':
        return 'Migration Request Submitted';
      case 'PROCESSING':
        return 'Processing Your Data';
        // case 'REVIEWING': // Removed status
        return 'Under Review';
      case 'COMPLETED':
        return 'Migration Complete';
      case 'FAILED':
        return 'Migration Failed';
      case 'CANCELLED':
        return 'Migration Cancelled';
      default:
        return 'Migration Update';
    }
  }

  private getStatusChangeMessage(status: MigrationStatus, gymName: string, reason?: string): string {
    const baseMessages = {
      PENDING: `Your migration request for ${gymName} has been submitted and is waiting for review.`,
      PROCESSING: `We're currently processing your gym data using our AI system. This may take a few minutes.`,
      REVIEWING: `Your data has been processed and is now under manual review by our migration specialists.`,
      COMPLETED: `Your gym migration has been completed successfully! You can now access your gym.`,
      FAILED: `Your migration encountered an error and couldn't be completed. Our team will investigate.`,
      CANCELLED: `Your migration request has been cancelled.`
    };

    const baseMessage = baseMessages[status] || 'Your migration status has been updated.';
    return reason ? `${baseMessage} ${reason}` : baseMessage;
  }

  // Email sending methods

  private async sendStatusChangeEmail(data: {
    to: string;
    userName: string;
    migrationTitle: string;
    gymName: string;
    fromStatus: MigrationStatus | null;
    toStatus: MigrationStatus;
    reason?: string;
  }): Promise<void> {
    const subject = `Migration Update: ${this.getStatusChangeTitle(data.toStatus)}`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #f8f9fa; padding: 20px; text-align: center;">
          <h1 style="color: #333;">RepSet Migration Update</h1>
        </div>
        
        <div style="padding: 30px 20px;">
          <h2>Hi ${data.userName},</h2>
          
          <p>Your migration request "<strong>${data.migrationTitle}</strong>" for ${data.gymName} has been updated:</p>
          
          <div style="background-color: #e3f2fd; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 0;"><strong>Status:</strong> ${data.toStatus.replace('_', ' ')}</p>
            ${data.reason ? `<p style="margin: 10px 0 0 0;"><strong>Details:</strong> ${data.reason}</p>` : ''}
          </div>
          
          <p>${this.getStatusChangeMessage(data.toStatus, data.gymName, data.reason)}</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/migration/requests" 
               style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
              View Migration Status
            </a>
          </div>
          
          <p style="color: #666; font-size: 14px;">
            If you have any questions, please don't hesitate to contact our support team.
          </p>
        </div>
        
        <div style="background-color: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px;">
          <p>© 2024 RepSet. All rights reserved.</p>
        </div>
      </div>
    `;

    await this.transporter.sendMail({
      from: process.env.SMTP_FROM || 'noreply@repset.com',
      to: data.to,
      subject,
      html
    });
  }

  private async sendProcessingCompleteEmail(data: {
    to: string;
    userName: string;
    migrationTitle: string;
    summary: string;
    confidence: number;
  }): Promise<void> {
    const subject = 'Data Processing Complete - Migration Update';

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #f8f9fa; padding: 20px; text-align: center;">
          <h1 style="color: #333;">Data Processing Complete</h1>
        </div>
        
        <div style="padding: 30px 20px;">
          <h2>Hi ${data.userName},</h2>
          
          <p>Great news! We've successfully processed your migration data for "<strong>${data.migrationTitle}</strong>".</p>
          
          <div style="background-color: #d4edda; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 0;"><strong>Processing Confidence:</strong> ${(data.confidence * 100).toFixed(0)}%</p>
          </div>
          
          <h3>Summary:</h3>
          <p>${data.summary}</p>
          
          <p>Our migration specialists will now review the processed data and complete your gym setup. You'll receive another notification once everything is ready.</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/migration/requests" 
               style="background-color: #28a745; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
              View Progress
            </a>
          </div>
        </div>
        
        <div style="background-color: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px;">
          <p>© 2024 RepSet. All rights reserved.</p>
        </div>
      </div>
    `;

    await this.transporter.sendMail({
      from: process.env.SMTP_FROM || 'noreply@repset.com',
      to: data.to,
      subject,
      html
    });
  }

  private async sendMigrationCompletedEmail(data: {
    to: string;
    userName: string;
    migrationTitle: string;
    gymName: string;
    gymSlug?: string;
    stats: {
      membersCreated: number;
      plansCreated: number;
      paymentsCreated: number;
      classesCreated: number;
    };
  }): Promise<void> {
    const subject = '🎉 Migration Complete - Welcome to RepSet!';

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #28a745; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">🎉 Migration Complete!</h1>
        </div>
        
        <div style="padding: 30px 20px;">
          <h2>Congratulations ${data.userName}!</h2>
          
          <p>Your gym migration "<strong>${data.migrationTitle}</strong>" has been completed successfully. Welcome to RepSet!</p>
          
          <div style="background-color: #d4edda; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Migration Results:</h3>
            <ul style="margin: 10px 0;">
              <li><strong>${data.stats.membersCreated}</strong> members imported</li>
              <li><strong>${data.stats.plansCreated}</strong> membership plans created</li>
              <li><strong>${data.stats.paymentsCreated}</strong> payment records imported</li>
              <li><strong>${data.stats.classesCreated}</strong> classes set up</li>
            </ul>
          </div>
          
          <p>Your gym <strong>${data.gymName}</strong> is now ready for you to manage on RepSet!</p>
          
          <div style="text-align: center; margin: 30px 0;">
            ${data.gymSlug ? `
              <a href="${process.env.NEXT_PUBLIC_APP_URL}/${data.gymSlug}" 
                 style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block; margin-right: 10px;">
                Access Your Gym
              </a>
            ` : ''}
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/migration/requests" 
               style="background-color: #6c757d; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
              View Migration Details
            </a>
          </div>
          
          <h3>Next Steps:</h3>
          <ol>
            <li>Review your imported data and make any necessary adjustments</li>
            <li>Set up your gym's schedule and class times</li>
            <li>Invite your staff and configure their roles</li>
            <li>Customize your gym's profile and settings</li>
          </ol>
          
          <p>Need help getting started? Check out our <a href="${process.env.NEXT_PUBLIC_APP_URL}/help">help center</a> or contact our support team.</p>
        </div>
        
        <div style="background-color: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px;">
          <p>© 2024 RepSet. All rights reserved.</p>
        </div>
      </div>
    `;

    await this.transporter.sendMail({
      from: process.env.SMTP_FROM || 'noreply@repset.com',
      to: data.to,
      subject,
      html
    });
  }

  private async sendMigrationFailedEmail(data: {
    to: string;
    userName: string;
    migrationTitle: string;
    errorMessage: string;
  }): Promise<void> {
    const subject = 'Migration Issue - We\'re Here to Help';

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #dc3545; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">Migration Issue</h1>
        </div>
        
        <div style="padding: 30px 20px;">
          <h2>Hi ${data.userName},</h2>
          
          <p>We encountered an issue while processing your migration request "<strong>${data.migrationTitle}</strong>".</p>
          
          <div style="background-color: #f8d7da; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #dc3545;">
            <p style="margin: 0;"><strong>Error:</strong> ${data.errorMessage}</p>
          </div>
          
          <p>Don't worry! Our migration specialists have been automatically notified and will investigate this issue. We'll contact you shortly with an update or to request additional information if needed.</p>
          
          <h3>What happens next:</h3>
          <ol>
            <li>Our team will review the error and your uploaded files</li>
            <li>We'll identify the issue and determine the best solution</li>
            <li>You'll receive an update within 24 hours</li>
            <li>We may reach out if we need clarification on your data</li>
          </ol>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/migration/requests" 
               style="background-color: #6c757d; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
              View Migration Status
            </a>
          </div>
          
          <p>If you have any questions or concerns, please don't hesitate to contact our support team at support@repset.com.</p>
        </div>
        
        <div style="background-color: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px;">
          <p>© 2024 RepSet. All rights reserved.</p>
        </div>
      </div>
    `;

    await this.transporter.sendMail({
      from: process.env.SMTP_FROM || 'noreply@repset.com',
      to: data.to,
      subject,
      html
    });
  }
}