# Email System Setup Guide

This document explains how to set up and use the email notification system in your RepSet gym management application.

## Overview

The email system provides comprehensive email functionality for:

- **Member Invitations** - Automatically sent when admins invite new members
- **Welcome Emails** - Sent to new users upon registration  
- **Gym Registration Notifications** - Alerts admins when new gyms register
- **Payment Confirmations** - Sent after successful payments
- **Payment Failed Notifications** - Alerts users of failed payments
- **Class Booking Confirmations** - Confirms class registrations
- **Staff Role Assignments** - Notifies staff of new roles
- **Contact Form Submissions** - Forwards contact inquiries to admins
- **Subscription Expiry Reminders** - Automated reminders before expiration
- **Weekly Summary Reports** - Administrative summaries for gym owners

## Setup Instructions

### 1. Install Dependencies

The required dependencies are already installed:
```bash
npm install nodemailer @types/nodemailer
```

### 2. Environment Configuration

Copy `.env.example` to `.env.local` and configure the following variables:

#### Basic Email Settings
```env
# SMTP Configuration (for Gmail)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Email Branding
FROM_EMAIL=noreply@repset.com
FROM_NAME=RepSet Gym Management
ADMIN_EMAIL=admin@repset.com

# App Configuration
NEXTAUTH_URL=http://localhost:3000
```

#### Gmail Setup
1. Enable 2-factor authentication on your Gmail account
2. Generate an "App Password" for the application
3. Use your Gmail address as `SMTP_USER`
4. Use the app password as `SMTP_PASS`

#### Other Email Providers
- **Outlook/Hotmail**: `smtp-mail.outlook.com`, port 587
- **Yahoo**: `smtp.mail.yahoo.com`, port 587
- **Custom SMTP**: Use your provider's settings

### 3. Scheduled Tasks Setup

For automated reminders and cleanup:

```env
CRON_SECRET=your-secure-random-token
```

Set up a cron job or use a service like Vercel Cron to call:
```
POST /api/scheduled-tasks
Authorization: Bearer your-secure-random-token
```

Recommended schedule: Daily at 9:00 AM
```bash
0 9 * * * curl -X POST https://yourapp.com/api/scheduled-tasks -H "Authorization: Bearer your-secure-random-token"
```

## Features and Usage

### 1. Member Invitations

**Automatically triggered when:**
- Admin invites a new member through `/[id]/admin/management/members/add`

**Email includes:**
- Gym name and inviter information
- Role assignment details
- Membership plan (if specified)
- Accept invitation link

### 2. Welcome Emails

**Automatically triggered when:**
- New user registers via Clerk authentication

**Email includes:**
- Welcome message
- Account confirmation
- Getting started links

### 3. Contact Form

**Usage:**
- Users submit forms at `/contact`
- Forms are validated and forwarded to admin email
- Automatic acknowledgment to sender

### 4. Payment Notifications

**Integration points:**
- Payment success: Call `emailService.sendPaymentConfirmation(paymentId)`
- Payment failure: Call `emailService.sendPaymentFailedNotification(paymentId, reason)`

### 5. Class Bookings

**Integration points:**
- Booking confirmation: Call `emailService.sendClassBookingConfirmation({ classId, userId })`
- Automatic reminders sent 24 hours before class

### 6. Subscription Management

**Automatic reminders sent:**
- 7 days before expiry
- 3 days before expiry  
- 1 day before expiry

## API Reference

### EmailNotificationService Methods

```typescript
// Send member invitation
await emailService.sendMemberInvitation({
  inviteId: string,
  acceptUrl: string
});

// Send welcome email
await emailService.sendWelcomeEmail(userId: string);

// Send payment confirmation
await emailService.sendPaymentConfirmation(paymentId: string);

// Send class booking confirmation
await emailService.sendClassBookingConfirmation({
  classId: string,
  userId: string
});

// Send bulk notification
await emailService.sendBulkNotification({
  subject: string,
  message: string,
  userIds?: string[],
  userRoles?: string[]
});
```

### API Endpoints

```typescript
// Contact form submission
POST /api/contact
{
  name: string,
  email: string,
  subject: string,
  message: string
}

// Accept invitation
POST /api/invites/accept/[id]

// Run scheduled tasks
POST /api/scheduled-tasks
Authorization: Bearer [CRON_SECRET]
```

## Email Templates

All templates are responsive and include:
- Consistent branding with RepSet logo
- Mobile-friendly design
- Plain text fallbacks
- Clear call-to-action buttons

### Template Customization

Edit templates in `/src/lib/email-templates.ts`:

```typescript
// Customize base template styling
const getBaseTemplate = (content: string, title?: string) => `
  // HTML template with your branding
`;

// Customize individual templates
export const memberInvitationTemplate = (data: {...}) => {
  // Template logic
};
```

## Monitoring and Debugging

### Logs

All email operations are logged with:
- Success/failure status
- Recipient information
- Error details (if any)

### Testing

Test email functionality:

```typescript
// In your development environment
const emailService = getEmailNotificationService();
await emailService.sendWelcomeEmail(userId);
```

### Health Check

Monitor email service health:
```
GET /api/scheduled-tasks
```

## Security Considerations

1. **Environment Variables**: Never commit email credentials to version control
2. **SMTP Authentication**: Use app passwords, not account passwords
3. **Rate Limiting**: Consider implementing rate limits for bulk operations
4. **Scheduled Tasks**: Secure the cron endpoint with authentication tokens

## Troubleshooting

### Common Issues

1. **Gmail Authentication Errors**
   - Ensure 2FA is enabled
   - Use app password, not account password
   - Check "Less secure app access" settings

2. **SMTP Connection Failures**
   - Verify host and port settings
   - Check firewall restrictions
   - Test with telnet: `telnet smtp.gmail.com 587`

3. **Template Rendering Issues**
   - Check for syntax errors in templates
   - Validate data being passed to templates
   - Review HTML escaping

4. **Delivery Issues**
   - Check spam folders
   - Verify recipient email addresses
   - Monitor bounce rates

### Debug Mode

Enable detailed logging:
```env
NODE_ENV=development
```

This will provide verbose output for troubleshooting.

## Performance Considerations

1. **Batch Processing**: Bulk emails are processed individually to avoid rate limits
2. **Error Handling**: Failed emails don't prevent successful ones from sending
3. **Retry Logic**: Consider implementing retry logic for failed sends
4. **Queue Management**: For high-volume applications, consider using a job queue

## Compliance

Ensure compliance with:
- **CAN-SPAM Act**: Include unsubscribe links where appropriate
- **GDPR**: Handle user data according to privacy regulations
- **Local Laws**: Check local email marketing regulations

## Support

For issues with the email system:
1. Check logs in the application console
2. Verify environment configuration
3. Test with a simple email first
4. Contact your SMTP provider support if needed

---

This email system provides a solid foundation for all your gym management communication needs. The modular design allows for easy customization and extension as your requirements grow.
