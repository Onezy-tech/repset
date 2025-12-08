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
    message += `\n📅 *Start Date:* ${new Date(subscriptionDetails.startDate).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}`;
    message += `\n📅 *End Date:* ${new Date(subscriptionDetails.endDate).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}`;
    message += `\n📊 *Status:* ${subscriptionDetails.status}`;
  }

  if (paymentDetails) {
    message += `\n\n💳 *Payment Recorded:*`;
    message += `\n💰 *Amount:* ${paymentDetails.currency} ${paymentDetails.amount}`;
    message += `\n📅 *Date:* ${new Date(paymentDetails.paymentDate).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}`;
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
    message += `\n📅 *Start Date:* ${new Date(startDate).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}`;
  }

  if (salary && currency) {
    message += `\n💰 *Salary:* ${currency} ${salary.toLocaleString()}`;
  }

  if (employmentDetails) {
    if (employmentDetails.workingHours) {
      // Handle working hours object or string - FIXED VERSION
      let workingHoursText = '';
      if (typeof employmentDetails.workingHours === 'object' && employmentDetails.workingHours !== null) {
        if (employmentDetails.workingHours.startTime && employmentDetails.workingHours.endTime) {
          // Format time from 24-hour to 12-hour
          const formatTime = (time: string) => {
            const [hours, minutes] = time.split(':');
            const hour = parseInt(hours ?? "0");
            const ampm = hour >= 12 ? 'PM' : 'AM';
            const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
            return `${displayHour}:${minutes} ${ampm}`;
          };
          workingHoursText = `${formatTime(employmentDetails.workingHours.startTime)} - ${formatTime(employmentDetails.workingHours.endTime)}`;

          // Add work days if available
          if (employmentDetails.workingHours.workDays && employmentDetails.workingHours.workDays.length > 0) {
            const days = employmentDetails.workingHours.workDays;
            // Shorten day names for space efficiency
            const shortDays = days.map((day: string) => {
              const dayMap: { [key: string]: string } = {
                'Monday': 'Mon',
                'Tuesday': 'Tue',
                'Wednesday': 'Wed',
                'Thursday': 'Thu',
                'Friday': 'Fri',
                'Saturday': 'Sat',
                'Sunday': 'Sun'
              };
              return dayMap[day] || day.substring(0, 3);
            });
            workingHoursText += ` (${shortDays.join(', ')})`;
          }
        } else if (employmentDetails.workingHours.start && employmentDetails.workingHours.end) {
          workingHoursText = `${employmentDetails.workingHours.start} - ${employmentDetails.workingHours.end}`;
        } else if (employmentDetails.workingHours.schedule) {
          workingHoursText = employmentDetails.workingHours.schedule;
        } else {
          workingHoursText = 'As per schedule';
        }
      } else if (typeof employmentDetails.workingHours === 'string') {
        workingHoursText = employmentDetails.workingHours;
      } else {
        workingHoursText = 'As per schedule';
      }
      message += `\n⏰ *Working Hours:* ${workingHoursText}`;
    }

    if (employmentDetails.probationPeriod) {
      // Handle probation period in days, convert to months if needed
      let probationText = '';
      if (typeof employmentDetails.probationPeriod === 'number') {
        if (employmentDetails.probationPeriod > 30) {
          // Assume it's in days, convert to months
          const months = Math.round(employmentDetails.probationPeriod / 30);
          probationText = `${months} month${months !== 1 ? 's' : ''}`;
        } else {
          // Assume it's in months
          probationText = `${employmentDetails.probationPeriod} month${employmentDetails.probationPeriod !== 1 ? 's' : ''}`;
        }
      } else {
        probationText = employmentDetails.probationPeriod.toString();
      }
      message += `\n📋 *Probation Period:* ${probationText}`;
    }

    if (employmentDetails.benefits && Array.isArray(employmentDetails.benefits) && employmentDetails.benefits.length > 0) {
      message += `\n🎁 *Benefits:* ${employmentDetails.benefits.join(', ')}`;
    }
  }

  message += `\n\n👤 *Invited by:* ${inviterName}`;

  message += `\n\n🔗 *Accept your invitation:*\n${acceptUrl}`;

  if (expiryDate) {
    message += `\n\n⏰ *Expires:* ${new Date(expiryDate).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}`;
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

interface QueryMemberWhatsAppData {
  memberName: string;
  gymName: string;
  gymAddress?: string;
  plans?: Array<{
    name: string;
    price: number;
    durationDays: number;
  }>;
  gymPhone?: string;
  gymEmail?: string;
  facilities?: string[];
}

/**
 * Generate WhatsApp message for query member (thank you + gym info)
 */
export function queryMemberWhatsAppTemplate(data: QueryMemberWhatsAppData): string {
  const {
    memberName,
    gymName,
    gymAddress,
    plans,
    gymPhone,
    gymEmail,
    facilities
  } = data;

  let message = `🏋️ *Thank You for Visiting ${gymName}!*\n\n`;
  message += `Hello ${memberName}! 👋\n\n`;
  message += `Thank you for your interest in *${gymName}*. We're excited to help you achieve your fitness goals! 💪\n\n`;

  if (gymAddress) {
    message += `📍 *Location:*\n${gymAddress}\n\n`;
  }

  if (facilities && facilities.length > 0) {
    message += `✨ *Our Facilities:*\n`;
    facilities.slice(0, 5).forEach(facility => {
      message += `• ${facility}\n`;
    });
    if (facilities.length > 5) {
      message += `• And ${facilities.length - 5} more!\n`;
    }
    message += `\n`;
  }

  if (plans && plans.length > 0) {
    message += `💳 *Membership Plans:*\n\n`;
    plans.forEach(plan => {
      const duration = plan.durationDays >= 365
        ? `${Math.round(plan.durationDays / 365)} Year${Math.round(plan.durationDays / 365) > 1 ? 's' : ''}`
        : plan.durationDays >= 30
          ? `${Math.round(plan.durationDays / 30)} Month${Math.round(plan.durationDays / 30) > 1 ? 's' : ''}`
          : `${plan.durationDays} Days`;

      message += `*${plan.name}*\n`;
      message += `₹${plan.price.toLocaleString()} - ${duration}\n\n`;
    });
  }

  message += `📞 *Get in Touch:*\n`;
  if (gymPhone) {
    message += `Phone: ${gymPhone}\n`;
  }
  if (gymEmail) {
    message += `Email: ${gymEmail}\n`;
  }

  message += `\n🎯 *Ready to Start Your Fitness Journey?*\n`;
  message += `Visit us or call to join today!\n\n`;
  message += `We look forward to welcoming you to our fitness family! 🤝`;

  return message;
}