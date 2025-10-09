// src/lib/email.ts
import nodemailer from 'nodemailer';
// import { render } from '@react-email/render'; // Uncomment if using @react-email/render

// Email configuration interface
interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

// Create reusable transporter
export const createEmailTransporter = () => {
  const config: EmailConfig = {
    host: process.env.SMTP_HOST || 'localhost',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
  };

  // Nodemailer exposes createTransport (not createTransporter)
  return nodemailer.createTransport(config);
};

// Base email interface
export interface EmailData {
  to: string | string[];
  cc?: string | string[];
  bcc?: string | string[];
  subject: string;
  html?: string;
  text?: string;
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
    contentType?: string;
  }>;
}

// Email service class
export class EmailService {
  private transporter: nodemailer.Transporter;
  private fromEmail: string;
  private fromName: string;

  constructor() {
    this.transporter = createEmailTransporter();
    this.fromEmail = process.env.FROM_EMAIL || 'noreply@repset.com';
    this.fromName = process.env.FROM_NAME || 'RepSet Gym Management';
  }

  // Send email method
  async sendEmail(emailData: EmailData): Promise<boolean> {
    try {
      const mailOptions = {
        from: `${this.fromName} <${this.fromEmail}>`,
        to: emailData.to,
        cc: emailData.cc,
        bcc: emailData.bcc,
        subject: emailData.subject,
        html: emailData.html,
        text: emailData.text,
        attachments: emailData.attachments,
      };

      const info = await this.transporter.sendMail(mailOptions);
      return true;
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send email:', error);
      return false;
    }
  }

  // Verify connection
  async verifyConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      return true;
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('SMTP connection failed:', error);
      return false;
    }
  }

  // Close connection
  close(): void {
    this.transporter.close();
  }
}

// Singleton instance
let emailServiceInstance: EmailService | null = null;

export const getEmailService = (): EmailService => {
  if (!emailServiceInstance) {
    emailServiceInstance = new EmailService();
  }
  return emailServiceInstance;
};

// Email template interface
export interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

// Template rendering helper
export const renderEmailTemplate = async (
  template: React.ReactElement,
  fallbackText: string
): Promise<{ html: string; text: string }> => {
  try {
    // If you're using @react-email/render, uncomment this:
    // const html = render(template);

    // For now, we'll use a simple approach
    const html = template.toString();
    return {
      html,
      text: fallbackText,
    };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to render email template:', error);
    return {
      html: `<p>${fallbackText}</p>`,
      text: fallbackText,
    };
  }
};
