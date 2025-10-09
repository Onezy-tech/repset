// src/server/api/routers/email/admin.ts
import { router, protectedProcedure } from "../../trpc";
import {
  bulkNotificationInput,
  scheduledTasksInput,
  testEmailInput,
} from "./emailSchema";
import { getEmailNotificationService } from "@/server/services/email/emailNotificationService";
import { getScheduledEmailTasks } from "@/server/services/email/scheduledEmailTasks";
import { ApiResponse } from "@/types/types";
import { TRPCError } from "@trpc/server";

export const adminEmailRouter = router({
  // Send bulk notification (admin only)
  sendBulkNotification: protectedProcedure
    .input(bulkNotificationInput)
    .mutation(async ({ ctx, input }) => {
      try {
        // Check if user has admin privileges
        if (!ctx.user) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Authentication required",
          });
        }

        const user = await ctx.prisma.user.findUnique({
          where: { clerkId: ctx.user.id },
          include: { adminProfile: true },
        });

        if (
          !user?.adminProfile &&
          user?.platformRoles !== "ADMIN" &&
          user?.platformRoles !== "SUPERADMIN"
        ) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Admin access required",
          });
        }

        const emailService = getEmailNotificationService();
        const results = await emailService.sendBulkNotification(input);

        return {
          success: true,
          data: results,
          message: `Bulk notification sent: ${results.sent} successful, ${results.failed} failed`,
        } as ApiResponse<typeof results>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Bulk notification error:", error);
        if (error instanceof TRPCError) throw error;

        return {
          success: false,
          message: "Failed to send bulk notification",
        } as ApiResponse<null>;
      }
    }),

  // Run scheduled tasks (system/cron only)
  runScheduledTasks: protectedProcedure
    .input(scheduledTasksInput)
    .mutation(async ({ input }) => {
      try {
        // Verify authorization token
        const expectedToken = process.env.CRON_SECRET || "your-secret-token";
        if (input.token !== expectedToken) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Invalid authorization token",
          });
        }

        const scheduledTasks = getScheduledEmailTasks();
        await scheduledTasks.runAllTasks();

        return {
          success: true,
          message: "Scheduled tasks completed successfully",
          data: { timestamp: new Date().toISOString() },
        } as ApiResponse<{ timestamp: string }>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Scheduled tasks error:", error);
        if (error instanceof TRPCError) throw error;

        return {
          success: false,
          message: "Failed to run scheduled tasks",
        } as ApiResponse<null>;
      }
    }),

  // Test email functionality (development only)
  testEmail: protectedProcedure
    .input(testEmailInput)
    .mutation(async ({ ctx, input }) => {
      // Only allow in development
      if (process.env.NODE_ENV !== "development") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Not available in production",
        });
      }

      try {
        if (!ctx.user) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Authentication required",
          });
        }

        const emailService = getEmailNotificationService();
        // Test connection first
        const connectionTest = await emailService.verifyConnection();
        if (!connectionTest) {
          return {
            success: false,
            message: "SMTP connection failed. Check your email configuration.",
          } as ApiResponse<null>;
        }

        // Send test email based on template type
        const { testEmail, templateType } = input;
        let success = false;

        if (templateType === "welcome") {
          // Send welcome email test
          const welcomeTemplate = await import("@/lib/email-templates");
          const template = welcomeTemplate.welcomeEmailTemplate({
            userName: "Test User",
            userEmail: testEmail,
          });

          success = await emailService.sendRawEmail({
            to: testEmail,
            subject: template.subject,
            html: template.html,
            text: template.text,
          });
        } else {
          // Send basic test email
          success = await emailService.sendRawEmail({
            to: testEmail,
            subject: "RepSet Email Test",
            html: "<h1>Test Email</h1><p>This is a test email from your RepSet application!</p>",
            text: "Test Email - This is a test email from your RepSet application!",
          });
        }

        if (success) {
          return {
            success: true,
            message: `Test email sent successfully to ${testEmail}`,
          } as ApiResponse<null>;
        } else {
          return {
            success: false,
            message:
              "Failed to send test email. Check server logs for details.",
          } as ApiResponse<null>;
        }
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Test email error:", error);
        if (error instanceof TRPCError) throw error;

        return {
          success: false,
          message: "Internal server error",
        } as ApiResponse<null>;
      }
    }),

  // Get email service health check (development only)
  healthCheck: protectedProcedure.query(async ({ ctx }) => {
    // Only allow in development
    if (process.env.NODE_ENV !== "development") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Not available in production",
      });
    }

    try {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      const emailService = getEmailNotificationService();
      const isConnected = await emailService.verifyConnection();

      return {
        success: true,
        data: {
          status: isConnected ? "connected" : "disconnected",
          smtp: {
            host: process.env.SMTP_HOST,
            port: process.env.SMTP_PORT,
            user: process.env.SMTP_USER
              ? process.env.SMTP_USER.replace(/(.{3}).*@/, "$1***@")
              : "not configured",
          },
          message: isConnected
            ? "Email service is ready!"
            : "Email service connection failed. Check your SMTP configuration.",
        },
        message: "Email service health check completed",
      } as ApiResponse<any>;
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Health check error:", error);
      return {
        success: false,
        message: "Health check failed",
        data: { status: "error", error: (error as any)?.message || "unknown" },
      } as ApiResponse<any>;
    }
  }),
});
