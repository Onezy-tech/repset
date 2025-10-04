/**
 * WhatsApp Invitation Templates
 * 
 * Templates for sending WhatsApp invitations to members and staff
 */

interface MemberWhatsAppInvitationData {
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
}

interface StaffWhatsAppInvitationData {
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
  employmentDetails?: any;
  message?: string;
  expiryDate?: string;
}

/**
 * Generate WhatsApp message for member invitation
 */
export function memberWhatsAppInvitationTemplate(data: MemberWhatsAppInvitationData): string {
  const {
    inviteeName,
    gymName,
    role,
    inviterName,
    acceptUrl,
    planName,
    isPrePopulated,
    subscriptionDetails,
    paymentDetails
  } = data;

  let message = `🏋️ *Gym Membership Invitation*\n\n`;
  message += `Hello ${inviteeName}! 👋\n\n`;
  message += `You've been invited to join *${gymName}* as a ${role.toLowerCase()}.`;
  
  if (planName) {
    message += `\n\n📋 *Plan:* ${planName}`;
  }

  if (isPrePopulated && subscriptionDetails) {
    message += `\n\n✅ *Your membership is ready!*`;
    message += `\n📅 *Start Date:* ${new Date(subscriptionDetails.startDate).toLocaleDateString()}`;
    message += `\n📅 *End Date:* ${new Date(subscriptionDetails.endDate).toLocaleDateString()}`;
    message += `\n📊 *Status:* ${subscriptionDetails.status}`;
  }

  if (paymentDetails) {
    message += `\n\n💳 *Payment Recorded:*`;
    message += `\n💰 *Amount:* ${paymentDetails.currency} ${paymentDetails.amount}`;
    message += `\n📅 *Date:* ${new Date(paymentDetails.paymentDate).toLocaleDateString()}`;
  }

  message += `\n\n👤 *Invited by:* ${inviterName}`;
  message += `\n\n🔗 *Accept your invitation:*\n${acceptUrl}`;
  
  if (isPrePopulated) {
    message += `\n\n*Note:* Your membership has been pre-activated. Simply accept the invitation to complete your profile setup.`;
  }

  message += `\n\nWelcome to ${gymName}! 💪`;

  return message;
}

/**
 * Generate WhatsApp message for staff invitation
 */
export function staffWhatsAppInvitationTemplate(data: StaffWhatsAppInvitationData): string {
  const {
    inviteeName,
    gymName,
    gymAddress,
    role,
    roleType,
    department,
    inviterName,
    acceptUrl,
    startDate,
    salary,
    currency,
    employmentDetails,
    message: customMessage,
    expiryDate
  } = data;

  let message = `💼 *Staff Position Invitation*\n\n`;
  message += `Hello ${inviteeName}! 👋\n\n`;
  message += `You've been invited to join *${gymName}* as a ${role}.`;

  if (roleType && roleType !== role) {
    message += `\n👔 *Position:* ${roleType}`;
  }

  if (department) {
    message += `\n🏢 *Department:* ${department}`;
  }

  if (gymAddress) {
    message += `\n📍 *Location:* ${gymAddress}`;
  }

  if (startDate) {
    message += `\n📅 *Start Date:* ${new Date(startDate).toLocaleDateString()}`;
  }

  if (salary && currency) {
    message += `\n💰 *Salary:* ${currency} ${salary.toLocaleString()}`;
  }

  if (employmentDetails) {
    if (employmentDetails.workingHours) {
      message += `\n⏰ *Working Hours:* ${employmentDetails.workingHours}`;
    }
    if (employmentDetails.probationPeriod) {
      message += `\n📋 *Probation Period:* ${employmentDetails.probationPeriod} months`;
    }
    if (employmentDetails.benefits && employmentDetails.benefits.length > 0) {
      message += `\n🎁 *Benefits:* ${employmentDetails.benefits.join(', ')}`;
    }
  }

  message += `\n\n👤 *Invited by:* ${inviterName}`;

  if (customMessage) {
    message += `\n\n📝 *Message:*\n${customMessage}`;
  }

  message += `\n\n🔗 *Accept your invitation:*\n${acceptUrl}`;

  if (expiryDate) {
    message += `\n\n⏰ *Expires:* ${new Date(expiryDate).toLocaleDateString()}`;
  }

  message += `\n\nLooking forward to having you on our team! 🤝`;

  return message;
}

/**
 * Generate simple WhatsApp invitation message (fallback for missing data)
 */
export function simpleWhatsAppInvitationTemplate(
  type: 'member' | 'staff',
  inviteeName: string,
  gymName: string,
  acceptUrl: string
): string {
  const emoji = type === 'member' ? '🏋️' : '💼';
  const title = type === 'member' ? 'Gym Membership' : 'Staff Position';
  
  let message = `${emoji} *${title} Invitation*\n\n`;
  message += `Hello ${inviteeName}! 👋\n\n`;
  message += `You've been invited to join *${gymName}*.`;
  message += `\n\n🔗 *Accept your invitation:*\n${acceptUrl}`;
  message += `\n\nWe look forward to having you! 🤝`;

  return message;
}