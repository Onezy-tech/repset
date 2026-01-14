// src/lib/email-templates.ts
import { EmailTemplate } from "./email";

// Base template with styling
const getBaseTemplate = (content: string, title?: string) => `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title || "RepSet Gym Management"}</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f8f9fa;
        }
        .container {
            background: white;
            border-radius: 8px;
            padding: 30px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            border-bottom: 2px solid #e9ecef;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        .logo {
            font-size: 28px;
            font-weight: bold;
            color: #495057;
        }
        .content {
            margin-bottom: 30px;
        }
        .button {
            display: inline-block;
            padding: 12px 24px;
            background-color: #007bff;
            color: white;
            text-decoration: none;
            border-radius: 5px;
            font-weight: 500;
            margin: 10px 0;
        }
        .button:hover {
            background-color: #0056b3;
        }
        .footer {
            text-align: center;
            padding-top: 20px;
            border-top: 1px solid #e9ecef;
            color: #6c757d;
            font-size: 14px;
        }
        .info-box {
            background-color: #f8f9fa;
            border-left: 4px solid #007bff;
            padding: 15px;
            margin: 20px 0;
        }
        .success-box {
            background-color: #d4edda;
            border-left: 4px solid #28a745;
            padding: 15px;
            margin: 20px 0;
        }
        .warning-box {
            background-color: #fff3cd;
            border-left: 4px solid #ffc107;
            padding: 15px;
            margin: 20px 0;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">RepSet</div>
            <p>Gym Management Platform</p>
        </div>
        <div class="content">
            ${content}
        </div>
        <div class="footer">
            <p>This email was sent by RepSet Gym Management Platform</p>
            <p>© 2024 RepSet. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
`;

// Member invitation email template
export const memberInvitationTemplate = (data: {
  inviteeName: string;
  gymName: string;
  role: string;
  inviterName: string;
  acceptUrl: string;
  planName?: string;
  isPrePopulated?: boolean;
  subscriptionDetails?: {
    startDate: string;
    endDate: string;
    status: string;
  };
  paymentDetails?: {
    amount: number;
    currency: string;
    paymentDate: string;
  };
}): EmailTemplate => {
  const content = `
    <h2>You're Invited to Join ${data.gymName}!</h2>
    <p>Hi ${data.inviteeName},</p>
    <p><strong>${data.inviterName}</strong> has invited you to join <strong>${data.gymName
    }</strong> as a <strong>${data.role.toLowerCase()}</strong>.</p>
    
    ${data.isPrePopulated
      ? `
    <div class="info-box" style="background-color: #e8f5e8; padding: 15px; border-radius: 5px; margin: 15px 0;">
        <h4 style="color: #2d5a2d; margin-top: 0;">🎉 Your Membership is Ready!</h4>
        <p style="margin-bottom: 5px;">Great news! Your membership has been pre-configured and is ready to use.</p>
        <p style="margin-bottom: 0;"><strong>Simply accept this invitation to start accessing the gym immediately.</strong></p>
    </div>
    `
      : ""
    }
    
    ${data.planName || data.subscriptionDetails
      ? `
    <div class="info-box">
        <h4>Membership Details</h4>
        ${data.planName ? `<p><strong>Plan:</strong> ${data.planName}</p>` : ""}
        ${data.subscriptionDetails
        ? `
        <p><strong>Status:</strong> ${data.subscriptionDetails.status}</p>
        <p><strong>Start Date:</strong> ${new Date(
          data.subscriptionDetails.startDate
        ).toLocaleDateString()}</p>
        <p><strong>Valid Until:</strong> ${new Date(
          data.subscriptionDetails.endDate
        ).toLocaleDateString()}</p>
        `
        : ""
      }
    </div>
    `
      : ""
    }
    
    ${data.paymentDetails
      ? `
    <div class="info-box">
        <h4>Payment Information</h4>
        <p><strong>Amount Paid:</strong> ${data.paymentDetails.currency} ${data.paymentDetails.amount
      }</p>
        <p><strong>Payment Date:</strong> ${new Date(
        data.paymentDetails.paymentDate
      ).toLocaleDateString()}</p>
        <p style="color: #2d5a2d;"><strong>✓ Payment Confirmed</strong></p>
    </div>
    `
      : ""
    }
    
    <p>Click the button below to accept your invitation and ${data.isPrePopulated ? "start using your membership" : "get started"
    }:</p>
    <p style="text-align: center;">
        <a href="${data.acceptUrl}" class="button">Accept Invitation</a>
    </p>
    
    <p>If you have any questions, feel free to contact ${data.inviterName
    } or our support team.</p>
    <p>Welcome aboard!</p>
  `;

  return {
    subject: `Invitation to join ${data.gymName} - RepSet`,
    html: getBaseTemplate(content, `Invitation to ${data.gymName}`),
    text: `Hi ${data.inviteeName}, you've been invited to join ${data.gymName
      } as a ${data.role.toLowerCase()} by ${data.inviterName}. ${data.isPrePopulated
        ? "Great news! Your membership has been pre-configured and is ready to use. "
        : ""
      }${data.planName ? `Plan: ${data.planName}. ` : ""}${data.subscriptionDetails
        ? `Status: ${data.subscriptionDetails.status}. Valid until: ${new Date(
          data.subscriptionDetails.endDate
        ).toLocaleDateString()}. `
        : ""
      }${data.paymentDetails
        ? `Payment confirmed: ${data.paymentDetails.currency} ${data.paymentDetails.amount}. `
        : ""
      }Accept your invitation at: ${data.acceptUrl}`,
  };
};

// Welcome email template for new users
export const welcomeEmailTemplate = (data: {
  userName: string;
  userEmail: string;
}): EmailTemplate => {
  const content = `
    <h2>Welcome to RepSet! 🎉</h2>
    <p>Hi ${data.userName || "there"},</p>
    <p>Welcome to RepSet, the comprehensive gym management platform that helps fitness businesses thrive!</p>
    
    <div class="success-box">
        <h4>Your account is now active</h4>
        <p>Email: <strong>${data.userEmail}</strong></p>
    </div>
    
    <h3>What's Next?</h3>
    <ul>
        <li>Complete your profile setup</li>
        <li>Explore gym listings in your area</li>
        <li>Set up your fitness goals</li>
        <li>Connect with local fitness communities</li>
    </ul>
    
    <p style="text-align: center;">
        <a href="${process.env.NEXTAUTH_URL
    }/dashboard" class="button">Get Started</a>
    </p>
    
    <p>If you have any questions, our support team is here to help!</p>
  `;

  return {
    subject: "Welcome to RepSet - Your Fitness Journey Starts Here! 🎉",
    html: getBaseTemplate(content, "Welcome to RepSet"),
    text: `Welcome to RepSet, ${data.userName}! Your account (${data.userEmail}) is now active. Get started at ${process.env.NEXTAUTH_URL}/dashboard`,
  };
};

// Gym registration notification template
export const gymRegistrationNotificationTemplate = (data: {
  gymName: string;
  ownerName: string;
  ownerEmail: string;
  gymAddress: string;
  approvalUrl: string;
}): EmailTemplate => {
  const content = `
    <h2>New Gym Registration</h2>
    <p>A new gym has been registered on the RepSet platform and requires approval.</p>
    
    <div class="info-box">
        <h4>Gym Details</h4>
        <p><strong>Name:</strong> ${data.gymName}</p>
        <p><strong>Owner:</strong> ${data.ownerName}</p>
        <p><strong>Email:</strong> ${data.ownerEmail}</p>
        <p><strong>Address:</strong> ${data.gymAddress}</p>
    </div>
    
    <p style="text-align: center;">
        <a href="${data.approvalUrl}" class="button">Review & Approve</a>
    </p>
  `;

  return {
    subject: `New Gym Registration: ${data.gymName}`,
    html: getBaseTemplate(content, "New Gym Registration"),
    text: `New gym registration: ${data.gymName} by ${data.ownerName} (${data.ownerEmail}) at ${data.gymAddress}. Review at: ${data.approvalUrl}`,
  };
};

// Payment confirmation template
export const paymentConfirmationTemplate = (data: {
  userName: string;
  amount: number;
  currency: string;
  planName: string;
  gymName?: string;
  transactionId: string;
  nextBillingDate?: string;
}): EmailTemplate => {
  const content = `
    <h2>Payment Confirmation</h2>
    <p>Hi ${data.userName},</p>
    <p>Thank you for your payment! Your subscription has been successfully processed.</p>
    
    <div class="success-box">
        <h4>Payment Details</h4>
        <p><strong>Amount:</strong> ${data.currency} ${data.amount.toFixed(
    2
  )}</p>
        <p><strong>Plan:</strong> ${data.planName}</p>
        ${data.gymName ? `<p><strong>Gym:</strong> ${data.gymName}</p>` : ""}
        <p><strong>Transaction ID:</strong> ${data.transactionId}</p>
        ${data.nextBillingDate
      ? `<p><strong>Next Billing Date:</strong> ${new Date(
        data.nextBillingDate
      ).toLocaleDateString()}</p>`
      : ""
    }
    </div>
    
    <p>You now have full access to all ${data.gymName ? `${data.gymName}` : "platform"
    } features.</p>
    
    <p style="text-align: center;">
        <a href="${process.env.NEXTAUTH_URL
    }/dashboard" class="button">Access Dashboard</a>
    </p>
  `;

  return {
    subject: `Payment Confirmation - ${data.planName}`,
    html: getBaseTemplate(content, "Payment Confirmation"),
    text: `Payment confirmed: ${data.currency} ${data.amount} for ${data.planName
      }${data.gymName ? ` at ${data.gymName}` : ""}. Transaction ID: ${data.transactionId
      }`,
  };
};

// Payment failed template
export const paymentFailedTemplate = (data: {
  userName: string;
  amount: number;
  currency: string;
  planName: string;
  reason?: string;
  retryUrl: string;
}): EmailTemplate => {
  const content = `
    <h2>Payment Failed</h2>
    <p>Hi ${data.userName},</p>
    <p>We were unable to process your payment for your subscription.</p>
    
    <div class="warning-box">
        <h4>Payment Details</h4>
        <p><strong>Amount:</strong> ${data.currency} ${data.amount.toFixed(
    2
  )}</p>
        <p><strong>Plan:</strong> ${data.planName}</p>
        ${data.reason ? `<p><strong>Reason:</strong> ${data.reason}</p>` : ""}
    </div>
    
    <p>To ensure uninterrupted service, please update your payment method and try again.</p>
    
    <p style="text-align: center;">
        <a href="${data.retryUrl}" class="button">Update Payment Method</a>
    </p>
    
    <p>If you continue to experience issues, please contact our support team.</p>
  `;

  return {
    subject: `Payment Failed - Action Required`,
    html: getBaseTemplate(content, "Payment Failed"),
    text: `Payment failed for ${data.planName}: ${data.currency} ${data.amount
      }. ${data.reason || ""} Update payment method at: ${data.retryUrl}`,
  };
};

// Class booking confirmation template
export const classBookingConfirmationTemplate = (data: {
  userName: string;
  className: string;
  gymName: string;
  startTime: string;
  endTime: string;
  instructorName?: string;
  location: string;
  cancelUrl: string;
}): EmailTemplate => {
  const content = `
    <h2>Class Booking Confirmed! 🏋️</h2>
    <p>Hi ${data.userName},</p>
    <p>Your class booking has been confirmed!</p>
    
    <div class="success-box">
        <h4>Class Details</h4>
        <p><strong>Class:</strong> ${data.className}</p>
        <p><strong>Gym:</strong> ${data.gymName}</p>
        <p><strong>Date & Time:</strong> ${new Date(
    data.startTime
  ).toLocaleString()} - ${new Date(data.endTime).toLocaleString()}</p>
        ${data.instructorName
      ? `<p><strong>Instructor:</strong> ${data.instructorName}</p>`
      : ""
    }
        <p><strong>Location:</strong> ${data.location}</p>
    </div>
    
    <div class="info-box">
        <h4>Important Reminders</h4>
        <ul>
            <li>Please arrive 10 minutes early</li>
            <li>Bring your own water bottle and towel</li>
            <li>Wear appropriate workout attire</li>
        </ul>
    </div>
    
    <p>Need to cancel? Click the button below:</p>
    <p style="text-align: center;">
        <a href="${data.cancelUrl
    }" class="button" style="background-color: #6c757d;">Cancel Booking</a>
    </p>
    
    <p>See you in class!</p>
  `;

  return {
    subject: `Class Booking Confirmed: ${data.className}`,
    html: getBaseTemplate(content, "Class Booking Confirmed"),
    text: `Class booking confirmed: ${data.className} at ${data.gymName
      } on ${new Date(data.startTime).toLocaleString()}. ${data.instructorName ? `Instructor: ${data.instructorName}. ` : ""
      }Cancel at: ${data.cancelUrl}`,
  };
};

// Staff role assignment template
export const staffRoleAssignmentTemplate = (data: {
  staffName: string;
  gymName: string;
  roleName: string;
  assignerName: string;
  responsibilities?: string[];
  dashboardUrl: string;
}): EmailTemplate => {
  const content = `
    <h2>New Role Assignment</h2>
    <p>Hi ${data.staffName},</p>
    <p>You have been assigned a new role at <strong>${data.gymName
    }</strong>!</p>
    
    <div class="success-box">
        <h4>Role Details</h4>
        <p><strong>Role:</strong> ${data.roleName}</p>
        <p><strong>Gym:</strong> ${data.gymName}</p>
        <p><strong>Assigned by:</strong> ${data.assignerName}</p>
    </div>
    
    ${data.responsibilities && data.responsibilities.length > 0
      ? `
    <div class="info-box">
        <h4>Your Responsibilities</h4>
        <ul>
            ${data.responsibilities.map((resp) => `<li>${resp}</li>`).join("")}
        </ul>
    </div>
    `
      : ""
    }
    
    <p>You can now access your staff dashboard to manage your responsibilities.</p>
    
    <p style="text-align: center;">
        <a href="${data.dashboardUrl}" class="button">Access Staff Dashboard</a>
    </p>
    
    <p>If you have any questions about your new role, please contact ${data.assignerName
    }.</p>
  `;

  return {
    subject: `New Role Assignment: ${data.roleName} at ${data.gymName}`,
    html: getBaseTemplate(content, "New Role Assignment"),
    text: `You've been assigned as ${data.roleName} at ${data.gymName} by ${data.assignerName}. Access your dashboard at: ${data.dashboardUrl}`,
  };
};

// Contact form submission template
// Basic HTML escape to prevent injection in email markup
const escapeHtml = (str: string) =>
  str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const contactFormTemplate = (data: {
  name: string;
  email: string;
  subject: string;
  message: string;
  source: string;
}): EmailTemplate => {
  const safe = {
    name: escapeHtml(data.name),
    email: escapeHtml(data.email),
    subject: escapeHtml(data.subject),
    source: escapeHtml(data.source),
    // Escape then convert newlines to <br>
    message: escapeHtml(data.message).replace(/\n/g, "<br>"),
  };

  const content = `
    <h2>New Contact Form Submission</h2>
    
    <div class="info-box">
        <h4>Contact Details</h4>
        <p><strong>Name:</strong> ${safe.name}</p>
        <p><strong>Email:</strong> ${safe.email}</p>
        <p><strong>Subject:</strong> ${safe.subject}</p>
        <p><strong>Source:</strong> ${safe.source}</p>
    </div>
    
    <div class="info-box">
        <h4>Message</h4>
        <p>${safe.message}</p>
    </div>
    
    <p>Please respond to this inquiry promptly.</p>
  `;

  return {
    subject: `Contact Form: ${safe.subject}`,
    html: getBaseTemplate(content, "Contact Form Submission"),
    text: `Contact form from ${data.name} (${data.email}): ${data.subject}. Message: ${data.message}`,
  };
};

// Member invite reminder template
export const memberInviteReminderTemplate = (data: {
  memberName: string;
  gymName: string;
  invitedByName: string;
  planName?: string;
  planPrice?: number;
  inviteId: string;
  daysRemaining: number;
}): EmailTemplate => {
  const acceptUrl = `${process.env.NEXTAUTH_URL}/invitations/accept/${data.inviteId}`;

  const content = `
    <h2>Reminder: Your Gym Invitation is Waiting! ⏰</h2>
    <p>Hi ${data.memberName},</p>
    <p>This is a friendly reminder that you have a pending invitation to join <strong>${data.gymName}</strong>.</p>
    
    <div class="warning-box">
        <h4>Invitation Details</h4>
        <p><strong>Gym:</strong> ${data.gymName}</p>
        <p><strong>Invited by:</strong> ${data.invitedByName}</p>
        ${data.planName ? `<p><strong>Plan:</strong> ${data.planName}</p>` : ""}
        ${data.planPrice ? `<p><strong>Plan Price:</strong> $${data.planPrice}</p>` : ""}
        <p><strong>Days Remaining:</strong> ${data.daysRemaining} days until expiration</p>
    </div>
    
    <div class="info-box">
        <h4>🎉 Your Membership is Ready!</h4>
        <p>Great news! Your membership has been pre-configured and is ready to use.</p>
        <p><strong>Simply accept this invitation to start accessing the gym immediately.</strong></p>
    </div>
    
    <p>Don't miss out on your gym membership! Accept your invitation before it expires.</p>
    
    <p style="text-align: center;">
        <a href="${acceptUrl}" class="button">Accept Invitation Now</a>
    </p>
    
    <p>If you have any questions, feel free to contact ${data.invitedByName} or our support team.</p>
    <p>We're excited to welcome you to ${data.gymName}!</p>
  `;

  return {
    subject: `Reminder: Your ${data.gymName} invitation expires in ${data.daysRemaining} days`,
    html: getBaseTemplate(content, `Invitation Reminder - ${data.gymName}`),
    text: `Reminder: You have a pending invitation to join ${data.gymName} from ${data.invitedByName}. ${data.planName ? `Plan: ${data.planName}. ` : ""}${data.planPrice ? `Price: $${data.planPrice}. ` : ""}Your invitation expires in ${data.daysRemaining} days. Accept at: ${acceptUrl}`,
  };
};

// Payment reminder template
export const paymentReminderTemplate = (data: {
  userName: string;
  planName: string;
  gymName?: string;
  cycleEndDate: string;
  amount: number;
  currency: string;
  paymentUrl: string;
  daysRemaining: number;
}): EmailTemplate => {
  const content = `
    <h2>Payment Reminder 💳</h2>
    <p>Hi ${data.userName},</p>
    <p>Your subscription billing cycle is ending soon and payment is required to continue your membership.</p>
    
    <div class="warning-box">
        <h4>Payment Details</h4>
        <p><strong>Plan:</strong> ${data.planName}</p>
        ${data.gymName ? `<p><strong>Gym:</strong> ${data.gymName}</p>` : ""}
        <p><strong>Amount Due:</strong> ${data.currency} ${data.amount.toFixed(2)}</p>
        <p><strong>Cycle Ends:</strong> ${new Date(
    data.cycleEndDate
  ).toLocaleDateString()}</p>
        <p><strong>Days Remaining:</strong> ${data.daysRemaining}</p>
    </div>
    
    <p>To avoid service interruption, please make your payment before the cycle end date. If payment is not received by the cycle end, your subscription will be marked as expired.</p>
    
    <p style="text-align: center;">
        <a href="${data.paymentUrl}" class="button">Make Payment</a>
    </p>
    
    <p>Thank you for being part of the RepSet community!</p>
  `;

  return {
    subject: `Payment Due in ${data.daysRemaining} days - ${data.planName}`,
    html: getBaseTemplate(content, "Payment Reminder"),
    text: `Payment reminder: Your ${data.planName} subscription${data.gymName ? ` for ${data.gymName}` : ""
      } requires payment of ${data.currency} ${data.amount.toFixed(2)} by ${new Date(data.cycleEndDate).toLocaleDateString()} (${data.daysRemaining
      } days). Pay at: ${data.paymentUrl}`,
  };
};

// Subscription expiry reminder template
export const subscriptionExpiryReminderTemplate = (data: {
  userName: string;
  planName: string;
  gymName?: string;
  expiryDate: string;
  renewUrl: string;
  daysRemaining: number;
}): EmailTemplate => {
  const content = `
    <h2>Subscription Expiring Soon ⏰</h2>
    <p>Hi ${data.userName},</p>
    <p>Your subscription is expiring soon and needs your attention.</p>
    
    <div class="warning-box">
        <h4>Subscription Details</h4>
        <p><strong>Plan:</strong> ${data.planName}</p>
        ${data.gymName ? `<p><strong>Gym:</strong> ${data.gymName}</p>` : ""}
        <p><strong>Expires:</strong> ${new Date(
    data.expiryDate
  ).toLocaleDateString()}</p>
        <p><strong>Days Remaining:</strong> ${data.daysRemaining}</p>
    </div>
    
    <p>To avoid any service interruption, please renew your subscription before the expiry date.</p>
    
    <p style="text-align: center;">
        <a href="${data.renewUrl}" class="button">Renew Subscription</a>
    </p>
    
    <p>Thank you for being part of the RepSet community!</p>
  `;

  return {
    subject: `Subscription Expiring in ${data.daysRemaining} days`,
    html: getBaseTemplate(content, "Subscription Expiring"),
    text: `Your ${data.planName} subscription${data.gymName ? ` for ${data.gymName}` : ""
      } expires on ${new Date(data.expiryDate).toLocaleDateString()} (${data.daysRemaining
      } days). Renew at: ${data.renewUrl}`,
  };
};

// Invoice email template
export const invoiceEmailTemplate = (data: {
  userName: string;
  invoiceNumber: string;
  amount: number;
  currency: string;
  planName: string;
  gymName?: string;
  issueDate: string;
  billingPeriodStart?: string;
  billingPeriodEnd?: string;
  transactionId?: string;
  downloadUrl?: string;
}): EmailTemplate => {
  const content = `
    <h2>Invoice for Your Subscription</h2>
    <p>Hi ${data.userName},</p>
    <p>Thank you for your payment! Please find your invoice details below.</p>
    
    <div class="success-box">
        <h4>Invoice Details</h4>
        <p><strong>Invoice Number:</strong> ${data.invoiceNumber}</p>
        <p><strong>Issue Date:</strong> ${new Date(data.issueDate).toLocaleDateString()}</p>
        <p><strong>Amount:</strong> ${data.currency} ${data.amount.toFixed(2)}</p>
        ${data.transactionId ? `<p><strong>Transaction ID:</strong> ${data.transactionId}</p>` : ""}
    </div>
    
    <div class="info-box">
        <h4>Subscription Details</h4>
        <p><strong>Plan:</strong> ${data.planName}</p>
        ${data.gymName ? `<p><strong>Gym:</strong> ${data.gymName}</p>` : ""}
        ${data.billingPeriodStart && data.billingPeriodEnd ? `
        <p><strong>Billing Period:</strong> ${new Date(data.billingPeriodStart).toLocaleDateString()} - ${new Date(data.billingPeriodEnd).toLocaleDateString()}</p>
        ` : ""}
    </div>
    
    ${data.downloadUrl ? `
    <p style="text-align: center;">
        <a href="${data.downloadUrl}" class="button">Download Invoice PDF</a>
    </p>
    ` : ""}
    
    <p>If you have any questions about this invoice, please contact our support team.</p>
    <p>Thank you for choosing RepSet!</p>
  `;

  return {
    subject: `Invoice ${data.invoiceNumber} - ${data.planName}`,
    html: getBaseTemplate(content, `Invoice ${data.invoiceNumber}`),
    text: `Invoice ${data.invoiceNumber} for ${data.planName}${data.gymName ? ` at ${data.gymName}` : ""}. Amount: ${data.currency} ${data.amount}. Issue Date: ${new Date(data.issueDate).toLocaleDateString()}. ${data.downloadUrl ? `Download: ${data.downloadUrl}` : ""}`,
  };
};

// Subscription renewal confirmation template
export const subscriptionRenewalTemplate = (data: {
  userName: string;
  planName: string;
  gymName?: string;
  amount: number;
  currency: string;
  renewalDate: string;
  nextBillingDate: string;
  invoiceNumber?: string;
  transactionId?: string;
}): EmailTemplate => {
  const content = `
    <h2>Subscription Renewed Successfully! 🎉</h2>
    <p>Hi ${data.userName},</p>
    <p>Great news! Your subscription has been renewed successfully.</p>
    
    <div class="success-box">
        <h4>Renewal Details</h4>
        <p><strong>Plan:</strong> ${data.planName}</p>
        ${data.gymName ? `<p><strong>Gym:</strong> ${data.gymName}</p>` : ""}
        <p><strong>Renewal Date:</strong> ${new Date(data.renewalDate).toLocaleDateString()}</p>
        <p><strong>Amount Charged:</strong> ${data.currency} ${data.amount.toFixed(2)}</p>
        <p><strong>Next Billing Date:</strong> ${new Date(data.nextBillingDate).toLocaleDateString()}</p>
        ${data.transactionId ? `<p><strong>Transaction ID:</strong> ${data.transactionId}</p>` : ""}
        ${data.invoiceNumber ? `<p><strong>Invoice Number:</strong> ${data.invoiceNumber}</p>` : ""}
    </div>
    
    <p>Your subscription is now active and you can continue enjoying all the features.</p>
    
    <p style="text-align: center;">
        <a href="${process.env.NEXTAUTH_URL}/dashboard" class="button">Access Dashboard</a>
    </p>
    
    <p>Thank you for continuing with RepSet!</p>
  `;

  return {
    subject: `Subscription Renewed - ${data.planName}`,
    html: getBaseTemplate(content, "Subscription Renewed"),
    text: `Your ${data.planName} subscription${data.gymName ? ` for ${data.gymName}` : ""} has been renewed. Amount: ${data.currency} ${data.amount}. Next billing: ${new Date(data.nextBillingDate).toLocaleDateString()}. ${data.transactionId ? `Transaction ID: ${data.transactionId}` : ""}`,
  };
};

// Payment failure notification template (enhanced)
export const paymentFailureNotificationTemplate = (data: {
  userName: string;
  planName: string;
  gymName?: string;
  amount: number;
  currency: string;
  failureReason?: string;
  retryUrl: string;
  gracePeriodDays?: number;
  suspensionDate?: string;
}): EmailTemplate => {
  const content = `
    <h2>Payment Failed - Action Required ⚠️</h2>
    <p>Hi ${data.userName},</p>
    <p>We were unable to process your subscription payment. Your immediate attention is required to avoid service interruption.</p>
    
    <div class="warning-box">
        <h4>Payment Details</h4>
        <p><strong>Plan:</strong> ${data.planName}</p>
        ${data.gymName ? `<p><strong>Gym:</strong> ${data.gymName}</p>` : ""}
        <p><strong>Amount:</strong> ${data.currency} ${data.amount.toFixed(2)}</p>
        ${data.failureReason ? `<p><strong>Failure Reason:</strong> ${data.failureReason}</p>` : ""}
        ${data.gracePeriodDays ? `<p><strong>Grace Period:</strong> ${data.gracePeriodDays} days remaining</p>` : ""}
        ${data.suspensionDate ? `<p><strong>Service Suspension Date:</strong> ${new Date(data.suspensionDate).toLocaleDateString()}</p>` : ""}
    </div>
    
    <div class="info-box">
        <h4>What You Need to Do</h4>
        <ul>
            <li>Update your payment method if it has expired</li>
            <li>Ensure sufficient funds are available</li>
            <li>Contact your bank if the issue persists</li>
            <li>Retry the payment using the button below</li>
        </ul>
    </div>
    
    <p style="text-align: center;">
        <a href="${data.retryUrl}" class="button">Update Payment Method & Retry</a>
    </p>
    
    <p>If you continue to experience issues, please contact our support team immediately.</p>
    <p><strong>Note:</strong> ${data.gracePeriodDays ? `Your service will remain active for ${data.gracePeriodDays} more days.` : "Your service may be suspended if payment is not completed soon."}</p>
  `;

  return {
    subject: `Payment Failed - Action Required for ${data.planName}`,
    html: getBaseTemplate(content, "Payment Failed"),
    text: `Payment failed for ${data.planName}${data.gymName ? ` at ${data.gymName}` : ""}. Amount: ${data.currency} ${data.amount}. ${data.failureReason || ""} ${data.gracePeriodDays ? `Grace period: ${data.gracePeriodDays} days.` : ""} Update payment method: ${data.retryUrl}`,
  };
};

// Staff invitation email template (Enhanced)
export const staffInvitationTemplate = (data: {
  inviteeName: string;
  gymName: string;
  gymAddress?: string;
  role: string;
  roleType?: string;
  department?: string;
  inviterName: string;
  acceptUrl: string;
  startDate?: string;
  salary?: number;
  currency?: string;
  employmentDetails?: {
    baseSalary?: number;
    salaryType?: string;
    workingHours?: {
      regularHoursPerWeek?: number;
      regularHoursPerDay?: number;
      workDays?: string[];
      startTime?: string;
      endTime?: string;
    };
    contractType?: string;
    probationPeriod?: number;
    noticePeriod?: number;
    annualLeaveEntitlement?: number;
    benefits?: string[];
  };
  message?: string;
  expiryDate?: string;
}): EmailTemplate => {
  const content = `
    <h2>You're Invited to Join ${data.gymName} Team! 🎯</h2>
    <p>Hi ${data.inviteeName},</p>
    <p><strong>${data.inviterName}</strong> has invited you to join the <strong>${data.gymName}</strong> team as a <strong>${data.roleType || data.role.toLowerCase()}</strong>.</p>
    
    ${data.message ? `
    <div class="info-box" style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0;">
        <h4 style="color: #495057; margin-top: 0;">💬 Personal Message</h4>
        <p style="font-style: italic;">"${data.message}"</p>
        <p style="text-align: right; margin-bottom: 0;"><strong>- ${data.inviterName}</strong></p>
    </div>
    ` : ""}
    
    <div class="success-box" style="background-color: #e8f4fd; padding: 15px; border-radius: 5px; margin: 15px 0;">
        <h4 style="color: #1e5a96; margin-top: 0;">🏋️ Position Details</h4>
        <p><strong>Position:</strong> ${data.roleType || data.role}</p>
        <p><strong>Gym:</strong> ${data.gymName}</p>
        ${data.gymAddress ? `<p><strong>Location:</strong> ${data.gymAddress}</p>` : ""}
        ${data.department ? `<p><strong>Department:</strong> ${data.department}</p>` : ""}
        ${data.startDate ? `<p><strong>Start Date:</strong> ${new Date(data.startDate).toLocaleDateString()}</p>` : ""}
    </div>
    
    ${data.employmentDetails || data.salary ? `
    <div class="info-box">
        <h4>💼 Employment Details</h4>
        ${data.employmentDetails?.baseSalary || data.salary ? `
        <p><strong>Salary:</strong> ${data.currency || 'INR'} ${(data.employmentDetails?.baseSalary || data.salary)?.toLocaleString()}${data.employmentDetails?.salaryType ? `/${data.employmentDetails.salaryType.toLowerCase()}` : '/month'}</p>
        ` : ""}
        ${data.employmentDetails?.contractType ? `<p><strong>Contract Type:</strong> ${data.employmentDetails.contractType}</p>` : ""}
        ${data.employmentDetails?.workingHours ? `
        <p><strong>Working Hours:</strong> ${data.employmentDetails.workingHours.regularHoursPerWeek || data.employmentDetails.workingHours.regularHoursPerDay ?
          `${data.employmentDetails.workingHours.regularHoursPerWeek ? data.employmentDetails.workingHours.regularHoursPerWeek + ' hours/week' : data.employmentDetails.workingHours.regularHoursPerDay + ' hours/day'}` :
          'Standard hours'}</p>
        ${data.employmentDetails.workingHours.startTime && data.employmentDetails.workingHours.endTime ?
          `<p><strong>Shift Timing:</strong> ${data.employmentDetails.workingHours.startTime} - ${data.employmentDetails.workingHours.endTime}</p>` : ""}
        ${data.employmentDetails.workingHours.workDays && data.employmentDetails.workingHours.workDays.length > 0 ?
          `<p><strong>Work Days:</strong> ${data.employmentDetails.workingHours.workDays.join(', ')}</p>` : ""}
        ` : ""}
        ${data.employmentDetails?.probationPeriod ? `<p><strong>Probation Period:</strong> ${data.employmentDetails.probationPeriod} months</p>` : ""}
        ${data.employmentDetails?.noticePeriod ? `<p><strong>Notice Period:</strong> ${data.employmentDetails.noticePeriod} days</p>` : ""}
        ${data.employmentDetails?.annualLeaveEntitlement ? `<p><strong>Annual Leave:</strong> ${data.employmentDetails.annualLeaveEntitlement} days</p>` : ""}
        ${data.employmentDetails?.benefits && data.employmentDetails.benefits.length > 0 ? `
        <p><strong>Benefits:</strong></p>
        <ul>
            ${data.employmentDetails.benefits.map(benefit => `<li>${benefit}</li>`).join('')}
        </ul>
        ` : ""}
    </div>
    ` : ""}
    
    <div class="info-box">
        <h4>🚀 What You'll Get Access To</h4>
        <ul>
            <li><strong>Staff Dashboard:</strong> Comprehensive management tools and analytics</li>
            <li><strong>Member Management:</strong> Handle member registrations, subscriptions, and support</li>
            <li><strong>Class & Schedule Management:</strong> Create and manage fitness classes and schedules</li>
            <li><strong>Reporting Tools:</strong> Access to gym performance metrics and reports</li>
            <li><strong>Professional Development:</strong> Training resources and career growth opportunities</li>
            <li><strong>Team Collaboration:</strong> Communication tools and team coordination features</li>
        </ul>
    </div>
    
    ${data.expiryDate ? `
    <div class="warning-box">
        <h4>⏰ Important</h4>
        <p>This invitation expires on <strong>${new Date(data.expiryDate).toLocaleDateString()}</strong>. Please accept it before the expiry date to secure your position.</p>
    </div>
    ` : ""}
    
    <p>Ready to join our team? Click the button below to accept your invitation and get started:</p>
    <p style="text-align: center;">
        <a href="${data.acceptUrl}" class="button">Accept Staff Invitation</a>
    </p>
    
    <div class="info-box" style="background-color: #f8f9fa;">
        <h4>Next Steps After Acceptance</h4>
        <ol>
            <li>Create your RepSet account or sign in with existing credentials</li>
            <li>Complete your staff profile with additional details</li>
            <li>Access your personalized staff dashboard</li>
            <li>Connect with your team and start contributing!</li>
        </ol>
    </div>
    
    <p>If you have any questions about this position, employment terms, or need assistance with the invitation process, feel free to contact <strong>${data.inviterName}</strong> or our support team at support@repset.com.</p>
    <p>We're excited to welcome you to the ${data.gymName} team and look forward to working with you!</p>
  `;

  return {
    subject: `Staff Invitation: Join ${data.gymName} Team as ${data.roleType || data.role} - RepSet`,
    html: getBaseTemplate(content, `Staff Invitation - ${data.gymName}`),
    text: `Hi ${data.inviteeName}, you've been invited to join ${data.gymName} as a ${data.roleType || data.role.toLowerCase()} by ${data.inviterName}. ${data.department ? `Department: ${data.department}. ` : ""}${data.startDate ? `Start Date: ${new Date(data.startDate).toLocaleDateString()}. ` : ""}${data.employmentDetails?.baseSalary || data.salary ? `Salary: ${data.currency || 'INR'} ${(data.employmentDetails?.baseSalary || data.salary)?.toLocaleString()}${data.employmentDetails?.salaryType ? `/${data.employmentDetails.salaryType.toLowerCase()}` : '/month'}. ` : ""}${data.employmentDetails?.workingHours?.regularHoursPerWeek ? `Working Hours: ${data.employmentDetails.workingHours.regularHoursPerWeek} hours/week. ` : ""}${data.expiryDate ? `Expires: ${new Date(data.expiryDate).toLocaleDateString()}. ` : ""}Accept your staff invitation at: ${data.acceptUrl}`,
  };
};

// Query member thank you template
export const queryMemberTemplate = (data: {
  memberName: string;
  gymName: string;
  gymAddress?: string;
  plans?: Array<{
    name: string;
    price: number;
    durationDays: number;
    description?: string;
  }>;
  gymPhone?: string;
  gymEmail?: string;
  facilities?: string[];
}): EmailTemplate => {
  const formatDuration = (days: number) => {
    if (days >= 365) {
      const years = Math.round(days / 365);
      return `${years} Year${years > 1 ? 's' : ''}`;
    } else if (days >= 30) {
      const months = Math.round(days / 30);
      return `${months} Month${months > 1 ? 's' : ''}`;
    }
    return `${days} Days`;
  };

  const content = `
    <h2>Thank You for Visiting ${data.gymName}! 🏋️</h2>
    <p>Hi ${data.memberName},</p>
    <p>Thank you for your interest in <strong>${data.gymName}</strong>. We're excited to help you achieve your fitness goals!</p>
    
    ${data.gymAddress ? `
    <div class="info-box">
        <h4>📍 Our Location</h4>
        <p>${data.gymAddress}</p>
    </div>
    ` : ''}
    
    ${data.facilities && data.facilities.length > 0 ? `
    <div class="info-box">
        <h4>✨ Our Facilities</h4>
        <ul>
            ${data.facilities.slice(0, 8).map(facility => `<li>${facility}</li>`).join('')}
            ${data.facilities.length > 8 ? `<li><em>And ${data.facilities.length - 8} more!</em></li>` : ''}
        </ul>
    </div>
    ` : ''}
    
    ${data.plans && data.plans.length > 0 ? `
    <div class="success-box">
        <h4>💳 Membership Plans</h4>
        ${data.plans.map(plan => `
            <div style="margin: 15px 0; padding: 15px; background: #f8f9fa; border-radius: 5px;">
                <h5 style="margin: 0 0 10px 0; color: #007bff;">${plan.name}</h5>
                <p style="margin: 5px 0;"><strong>₹${plan.price.toLocaleString()}</strong> - ${formatDuration(plan.durationDays)}</p>
                ${plan.description ? `<p style="margin: 5px 0; color: #666;">${plan.description}</p>` : ''}
            </div>
        `).join('')}
    </div>
    ` : ''}
    
    <div class="info-box">
        <h4>📞 Get in Touch</h4>
        ${data.gymPhone ? `<p><strong>Phone:</strong> ${data.gymPhone}</p>` : ''}
        ${data.gymEmail ? `<p><strong>Email:</strong> ${data.gymEmail}</p>` : ''}
    </div>
    
    <h3 style="text-align: center; color: #007bff;">🎯 Ready to Start Your Fitness Journey?</h3>
    <p style="text-align: center;">Visit us or call to join today!</p>
    
    <p>We look forward to welcoming you to our fitness family!</p>
  `;

  return {
    subject: `Thank You for Visiting ${data.gymName}! 🏋️`,
    html: getBaseTemplate(content, `Thank You for Visiting ${data.gymName}`),
    text: `Thank you for visiting ${data.gymName}, ${data.memberName}! ${data.gymAddress ? `Location: ${data.gymAddress}. ` : ''}${data.gymPhone ? `Phone: ${data.gymPhone}. ` : ''}${data.gymEmail ? `Email: ${data.gymEmail}. ` : ''}We look forward to helping you achieve your fitness goals!`,
  };
};

/**
 * Plan change scheduled template
 * Requirement 11.3: Notify member of scheduled plan change
 */
export const planChangeScheduledTemplate = (data: {
  memberName: string;
  currentPlanName: string;
  newPlanName: string;
  effectiveDate: string;
  gymName: string;
}): EmailTemplate => {
  const effectiveDate = new Date(data.effectiveDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const html = getBaseTemplate(
    `
    <h2>Plan Change Scheduled</h2>
    <p>Hi ${data.memberName},</p>
    <p>Your plan change request has been scheduled successfully.</p>
    
    <div class="info-box">
      <h3>Change Details</h3>
      <p><strong>Current Plan:</strong> ${data.currentPlanName}</p>
      <p><strong>New Plan:</strong> ${data.newPlanName}</p>
      <p><strong>Effective Date:</strong> ${effectiveDate}</p>
      <p><strong>Gym:</strong> ${data.gymName}</p>
    </div>
    
    <p>Your plan will automatically change to <strong>${data.newPlanName}</strong> on ${effectiveDate} when your current billing cycle ends.</p>
    
    <p>You will be charged the new plan price at the start of the next billing cycle.</p>
    
    <p>If you have any questions or need to modify this change, please contact your gym administrator.</p>
    
    <p>Thank you for being a valued member!</p>
  `,
    'Plan Change Scheduled'
  );

  const text = `
Plan Change Scheduled

Hi ${data.memberName},

Your plan change request has been scheduled successfully.

Change Details:
- Current Plan: ${data.currentPlanName}
- New Plan: ${data.newPlanName}
- Effective Date: ${effectiveDate}
- Gym: ${data.gymName}

Your plan will automatically change to ${data.newPlanName} on ${effectiveDate} when your current billing cycle ends.

You will be charged the new plan price at the start of the next billing cycle.

If you have any questions or need to modify this change, please contact your gym administrator.

Thank you for being a valued member!
  `.trim();

  return {
    subject: `Plan Change Scheduled - ${data.gymName}`,
    html,
    text,
  };
};

/**
 * Plan change applied template
 * Requirement 11.4: Notify member when plan change is applied
 */
export const planChangeAppliedTemplate = (data: {
  memberName: string;
  oldPlanName: string;
  newPlanName: string;
  newPlanPrice: number;
  gymName: string;
}): EmailTemplate => {
  const html = getBaseTemplate(
    `
    <h2>Plan Change Applied</h2>
    <p>Hi ${data.memberName},</p>
    <p>Your scheduled plan change has been successfully applied!</p>
    
    <div class="info-box">
      <h3>Change Summary</h3>
      <p><strong>Previous Plan:</strong> ${data.oldPlanName}</p>
      <p><strong>New Plan:</strong> ${data.newPlanName}</p>
      <p><strong>New Plan Price:</strong> ₹${data.newPlanPrice.toFixed(2)}</p>
      <p><strong>Gym:</strong> ${data.gymName}</p>
    </div>
    
    <p>Your subscription is now on the <strong>${data.newPlanName}</strong> plan.</p>
    
    <p>A payment of <strong>₹${data.newPlanPrice.toFixed(2)}</strong> is required to activate your new plan. Please complete the payment to continue enjoying your membership.</p>
    
    <p>If you have any questions, please contact your gym administrator.</p>
    
    <p>Thank you for your continued membership!</p>
  `,
    'Plan Change Applied'
  );

  const text = `
Plan Change Applied

Hi ${data.memberName},

Your scheduled plan change has been successfully applied!

Change Summary:
- Previous Plan: ${data.oldPlanName}
- New Plan: ${data.newPlanName}
- New Plan Price: ₹${data.newPlanPrice.toFixed(2)}
- Gym: ${data.gymName}

Your subscription is now on the ${data.newPlanName} plan.

A payment of ₹${data.newPlanPrice.toFixed(2)} is required to activate your new plan. Please complete the payment to continue enjoying your membership.

If you have any questions, please contact your gym administrator.

Thank you for your continued membership!
  `.trim();

  return {
    subject: `Plan Change Applied - ${data.gymName}`,
    html,
    text,
  };
};

// Paused membership follow-up template
export const pausedMembershipTemplate = (data: {
  memberName: string;
  planName: string;
  gymName: string;
  gymAddress?: string;
  gymPhone?: string;
  gymEmail?: string;
  dashboardUrl?: string;
}): EmailTemplate => {
  const content = `
    <h2>Your Paused Membership - Ready to Resume? ⏸️</h2>
    <p>Hi ${data.memberName},</p>
    <p>We hope you're doing well! We noticed your gym membership is currently paused.</p>
    
    <div class="info-box">
        <h4>📋 Membership Details</h4>
        <p><strong>Plan:</strong> ${data.planName}</p>
        <p><strong>Gym:</strong> ${data.gymName}</p>
        <p><strong>Status:</strong> Paused</p>
    </div>
    
    <div class="success-box">
        <h4>🏋️ Ready to Get Back on Track?</h4>
        <p>Whenever you're ready to resume your fitness journey, we're here for you!</p>
        <ul>
            <li>Resume your membership anytime</li>
            <li>Pick up right where you left off</li>
            <li>Our team is ready to support you</li>
        </ul>
    </div>
    
    ${data.dashboardUrl ? `
    <p style="text-align: center;">
        <a href="${data.dashboardUrl}" class="button">Resume Membership</a>
    </p>
    ` : ''}
    
    <div class="info-box">
        <h4>📞 Get in Touch</h4>
        <p>Contact us to resume your membership and we'll help you get started again!</p>
        ${data.gymPhone ? `<p><strong>Phone:</strong> ${data.gymPhone}</p>` : ''}
        ${data.gymEmail ? `<p><strong>Email:</strong> ${data.gymEmail}</p>` : ''}
        ${data.gymAddress ? `<p><strong>Address:</strong> ${data.gymAddress}</p>` : ''}
    </div>
    
    <p>We look forward to seeing you back at the gym soon!</p>
    <p>Stay strong! 💪</p>
  `;

  return {
    subject: `Your Paused Membership - Ready to Resume? - ${data.gymName}`,
    html: getBaseTemplate(content, `Paused Membership - ${data.gymName}`),
    text: `Hi ${data.memberName}, your gym membership (${data.planName}) at ${data.gymName} is currently paused. Ready to resume? Contact us and we'll help you get back on track! ${data.gymPhone ? `Phone: ${data.gymPhone}. ` : ''}${data.gymEmail ? `Email: ${data.gymEmail}. ` : ''}We look forward to seeing you back at the gym!`,
  };
};

// Expired/cancelled membership follow-up template
export const expiredMembershipTemplate = (data: {
  memberName: string;
  planName: string;
  gymName: string;
  gymAddress?: string;
  gymPhone?: string;
  gymEmail?: string;
  status: 'EXPIRED' | 'CANCELLED';
  plans?: Array<{
    name: string;
    price: number;
    durationDays: number;
  }>;
}): EmailTemplate => {
  const formatDuration = (days: number) => {
    if (days >= 365) {
      const years = Math.round(days / 365);
      return `${years} Year${years > 1 ? 's' : ''}`;
    } else if (days >= 30) {
      const months = Math.round(days / 30);
      return `${months} Month${months > 1 ? 's' : ''}`;
    }
    return `${days} Days`;
  };

  const content = `
    <h2>We'd Love to Have You Back! 🎯</h2>
    <p>Hi ${data.memberName},</p>
    <p>We noticed your gym membership has ${data.status === 'EXPIRED' ? 'expired' : 'been cancelled'}. We miss seeing you at the gym!</p>
    
    <div class="warning-box">
        <h4>⏰ Previous Membership</h4>
        <p><strong>Plan:</strong> ${data.planName}</p>
        <p><strong>Gym:</strong> ${data.gymName}</p>
        <p><strong>Status:</strong> ${data.status === 'EXPIRED' ? 'Expired' : 'Cancelled'}</p>
    </div>
    
    <div class="success-box">
        <h4>💪 Ready to Restart Your Fitness Journey?</h4>
        <p>We'd love to have you back! Our team is ready to help you achieve your fitness goals.</p>
        <ul>
            <li>Flexible membership plans</li>
            <li>Expert trainers and support</li>
            <li>State-of-the-art equipment</li>
            <li>Special renewal offers available</li>
        </ul>
    </div>
    
    ${data.plans && data.plans.length > 0 ? `
    <div class="info-box">
        <h4>💳 Available Membership Plans</h4>
        ${data.plans.map(plan => `
            <div style="margin: 15px 0; padding: 15px; background: #f8f9fa; border-radius: 5px;">
                <h5 style="margin: 0 0 10px 0; color: #007bff;">${plan.name}</h5>
                <p style="margin: 5px 0;"><strong>₹${plan.price.toLocaleString()}</strong> - ${formatDuration(plan.durationDays)}</p>
            </div>
        `).join('')}
    </div>
    ` : ''}
    
    <div class="info-box">
        <h4>📞 Contact Us to Renew</h4>
        <p>Get in touch with us to discuss renewal options and any special offers we might have for you!</p>
        ${data.gymPhone ? `<p><strong>Phone:</strong> ${data.gymPhone}</p>` : ''}
        ${data.gymEmail ? `<p><strong>Email:</strong> ${data.gymEmail}</p>` : ''}
        ${data.gymAddress ? `<p><strong>Address:</strong> ${data.gymAddress}</p>` : ''}
    </div>
    
    <p>We're excited to welcome you back and support you on your fitness journey!</p>
    <p>See you soon! 🏋️</p>
  `;

  return {
    subject: `We'd Love to Have You Back! - ${data.gymName}`,
    html: getBaseTemplate(content, `Membership Renewal - ${data.gymName}`),
    text: `Hi ${data.memberName}, we noticed your gym membership (${data.planName}) at ${data.gymName} has ${data.status === 'EXPIRED' ? 'expired' : 'been cancelled'}. We'd love to have you back! Contact us to discuss renewal options and special offers. ${data.gymPhone ? `Phone: ${data.gymPhone}. ` : ''}${data.gymEmail ? `Email: ${data.gymEmail}. ` : ''}We're excited to welcome you back!`,
  };
};

// Active membership follow-up template
export const activeMembershipFollowUpTemplate = (data: {
  memberName: string;
  planName: string;
  gymName: string;
  gymAddress?: string;
  gymPhone?: string;
  gymEmail?: string;
}): EmailTemplate => {
  const content = `
    <h2>We Miss You at the Gym! 💪</h2>
    <p>Hi ${data.memberName},</p>
    <p>We hope you're doing well! We wanted to check in and see how your fitness journey is going.</p>
    
    <div class="success-box">
        <h4>✅ Your Active Membership</h4>
        <p><strong>Plan:</strong> ${data.planName}</p>
        <p><strong>Gym:</strong> ${data.gymName}</p>
        <p><strong>Status:</strong> Active</p>
    </div>
    
    <div class="info-box">
        <h4>🎯 Keep Your Momentum Going!</h4>
        <p>If you haven't visited us recently, we'd love to see you back at the gym!</p>
        <ul>
            <li>Your membership is active and ready to use</li>
            <li>Our trainers are here to help you reach your goals</li>
            <li>New classes and programs available</li>
            <li>Community events and challenges</li>
        </ul>
    </div>
    
    <div class="info-box">
        <h4>💡 Need Help or Have Questions?</h4>
        <p>If you need assistance with your workout routine or have any questions, our team is here to help!</p>
        ${data.gymPhone ? `<p><strong>Phone:</strong> ${data.gymPhone}</p>` : ''}
        ${data.gymEmail ? `<p><strong>Email:</strong> ${data.gymEmail}</p>` : ''}
        ${data.gymAddress ? `<p><strong>Address:</strong> ${data.gymAddress}</p>` : ''}
    </div>
    
    <p>Remember, consistency is key to achieving your fitness goals. We're here to support you every step of the way!</p>
    <p>See you at the gym! 🏋️</p>
  `;

  return {
    subject: `We Miss You at the Gym! - ${data.gymName}`,
    html: getBaseTemplate(content, `Check-in - ${data.gymName}`),
    text: `Hi ${data.memberName}, we hope you're doing well! We wanted to check in on your fitness journey at ${data.gymName}. Your ${data.planName} membership is active and ready to use. If you need any assistance or have questions, we're here to help! ${data.gymPhone ? `Phone: ${data.gymPhone}. ` : ''}${data.gymEmail ? `Email: ${data.gymEmail}. ` : ''}See you at the gym!`,
  };
};

// No subscription follow-up template
export const noSubscriptionFollowUpTemplate = (data: {
  memberName: string;
  gymName: string;
  gymAddress?: string;
  gymPhone?: string;
  gymEmail?: string;
  plans?: Array<{
    name: string;
    price: number;
    durationDays: number;
    description?: string;
  }>;
}): EmailTemplate => {
  const formatDuration = (days: number) => {
    if (days >= 365) {
      const years = Math.round(days / 365);
      return `${years} Year${years > 1 ? 's' : ''}`;
    } else if (days >= 30) {
      const months = Math.round(days / 30);
      return `${months} Month${months > 1 ? 's' : ''}`;
    }
    return `${days} Days`;
  };

  const content = `
    <h2>Complete Your Gym Membership! 🎉</h2>
    <p>Hi ${data.memberName},</p>
    <p>We noticed you haven't started a membership with us yet. We'd love to help you begin your fitness journey!</p>
    
    <div class="success-box">
        <h4>🏋️ Why Join ${data.gymName}?</h4>
        <ul>
            <li>State-of-the-art fitness equipment</li>
            <li>Expert trainers and personalized guidance</li>
            <li>Flexible membership plans</li>
            <li>Supportive fitness community</li>
            <li>Convenient location and hours</li>
        </ul>
    </div>
    
    ${data.plans && data.plans.length > 0 ? `
    <div class="info-box">
        <h4>💳 Our Membership Plans</h4>
        ${data.plans.map(plan => `
            <div style="margin: 15px 0; padding: 15px; background: #f8f9fa; border-radius: 5px;">
                <h5 style="margin: 0 0 10px 0; color: #007bff;">${plan.name}</h5>
                <p style="margin: 5px 0;"><strong>₹${plan.price.toLocaleString()}</strong> - ${formatDuration(plan.durationDays)}</p>
                ${plan.description ? `<p style="margin: 5px 0; color: #666;">${plan.description}</p>` : ''}
            </div>
        `).join('')}
    </div>
    ` : ''}
    
    <div class="info-box">
        <h4>📞 Get Started Today!</h4>
        <p>Contact us to discuss our available plans and find the perfect fit for your fitness goals!</p>
        ${data.gymPhone ? `<p><strong>Phone:</strong> ${data.gymPhone}</p>` : ''}
        ${data.gymEmail ? `<p><strong>Email:</strong> ${data.gymEmail}</p>` : ''}
        ${data.gymAddress ? `<p><strong>Address:</strong> ${data.gymAddress}</p>` : ''}
    </div>
    
    <p>Don't wait to start your transformation! We're here to support you every step of the way.</p>
    <p>Let's get started! 💪</p>
  `;

  return {
    subject: `Start Your Fitness Journey at ${data.gymName}! 🎉`,
    html: getBaseTemplate(content, `Join ${data.gymName}`),
    text: `Hi ${data.memberName}, we'd love to help you start your fitness journey at ${data.gymName}! Contact us to discuss our available plans and find the perfect fit for you. ${data.gymPhone ? `Phone: ${data.gymPhone}. ` : ''}${data.gymEmail ? `Email: ${data.gymEmail}. ` : ''}Let's get started!`,
  };
};
