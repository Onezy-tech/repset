import { prisma } from "@/db";
import { GymRole } from "@/types/types";
import { getEmailNotificationService } from "@/server/services/email/emailNotificationService";
import { Gender, PaymentStatus, SubscriptionStatus, PlanScope } from "@prisma/client";
import { generateUniqueTemporaryClerkId } from "@/lib/clerk-id-utils";

interface CreateMemberInviteData {
  gymId: string;
  name: string;
  email: string;
  phone: string;
  role: GymRole;
  planId: string;
  invitedByAdminProfileId: string;
  
  // New payment-related fields
  paymentDetails?: {
    amount: number;
    currency: string;
    paymentMethod: string;
    transactionId: string;
    paymentDate: Date;
    metadata?: Record<string, any>;
  };
  
  // New subscription details
  subscriptionDetails?: {
    startDate: Date;
    customPeriodEnd?: Date;
  };
  
  // Optional member profile details
  memberDetails?: {
    firstName?: string;
    lastName?: string;
    dateOfBirth?: Date;
    gender?: Gender;
    address?: string;
    emergencyContact?: string;
    emergencyPhone?: string;
  };
}

interface ServiceContext {
  prisma: typeof prisma;
  user: {
    id: string;
  };
}

/**
 * Validates payment details if provided
 */
function validatePaymentDetails(paymentDetails?: CreateMemberInviteData['paymentDetails']): void {
  if (!paymentDetails) return;
  
  if (!paymentDetails.amount || paymentDetails.amount <= 0) {
    throw new Error("Payment amount must be greater than 0");
  }
  
  if (!paymentDetails.currency || paymentDetails.currency.trim().length === 0) {
    throw new Error("Payment currency is required");
  }
  
  if (!paymentDetails.paymentMethod || paymentDetails.paymentMethod.trim().length === 0) {
    throw new Error("Payment method is required");
  }
  
  if (!paymentDetails.transactionId || paymentDetails.transactionId.trim().length === 0) {
    throw new Error("Transaction ID is required");
  }
  
  if (!paymentDetails.paymentDate) {
    throw new Error("Payment date is required");
  }
  
  // Validate payment date is not in the future
  if (paymentDetails.paymentDate > new Date()) {
    throw new Error("Payment date cannot be in the future");
  }
}

/**
 * Validates subscription details if provided
 */
function validateSubscriptionDetails(subscriptionDetails?: CreateMemberInviteData['subscriptionDetails']): void {
  if (!subscriptionDetails) return;
  
  if (!subscriptionDetails.startDate) {
    throw new Error("Subscription start date is required");
  }
  
  // Validate start date is not too far in the past (more than 1 year)
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
  if (subscriptionDetails.startDate < oneYearAgo) {
    throw new Error("Subscription start date cannot be more than 1 year in the past");
  }
  
  // If custom period end is provided, validate it's after start date
  if (subscriptionDetails.customPeriodEnd && subscriptionDetails.customPeriodEnd <= subscriptionDetails.startDate) {
    throw new Error("Custom period end must be after start date");
  }
}

/**
 * Validates member details if provided
 */
function validateMemberDetails(memberDetails?: CreateMemberInviteData['memberDetails']): void {
  if (!memberDetails) return;
  
  // Validate date of birth if provided
  if (memberDetails.dateOfBirth) {
    const today = new Date();
    const age = today.getFullYear() - memberDetails.dateOfBirth.getFullYear();
    
    if (memberDetails.dateOfBirth > today) {
      throw new Error("Date of birth cannot be in the future");
    }
    
    if (age > 120) {
      throw new Error("Date of birth indicates an unrealistic age");
    }
  }
  
  // Validate name fields if provided
  if (memberDetails.firstName && memberDetails.firstName.trim().length === 0) {
    throw new Error("First name cannot be empty if provided");
  }
  
  if (memberDetails.lastName && memberDetails.lastName.trim().length === 0) {
    throw new Error("Last name cannot be empty if provided");
  }
  
  // Validate phone numbers if provided
  if (memberDetails.emergencyPhone && memberDetails.emergencyPhone.trim().length === 0) {
    throw new Error("Emergency phone cannot be empty if provided");
  }
}

export async function createMemberInvite(
  ctx: ServiceContext,
  data: CreateMemberInviteData
) {
  const { 
    gymId, 
    name, 
    email, 
    phone, 
    role, 
    planId, 
    invitedByAdminProfileId,
    paymentDetails,
    subscriptionDetails,
    memberDetails
  } = data;

  console.log("Creating member invite with data:", {
    gymId,
    email,
    invitedByAdminProfileId,
    hasPaymentDetails: !!paymentDetails,
    hasSubscriptionDetails: !!subscriptionDetails,
    hasMemberDetails: !!memberDetails,
  });

  // Validate input data
  validatePaymentDetails(paymentDetails);
  validateSubscriptionDetails(subscriptionDetails);
  validateMemberDetails(memberDetails);

  // Get the admin profile for the current user (who is making the request)
  const adminProfile = await ctx.prisma.adminProfile.findFirst({
    where: {
      userId: ctx.user.id,
    },
  });

  if (!adminProfile) {
    throw new Error("Admin profile not found");
  }

  // Check if admin has permission to invite to this gym
  const gymAccess = await ctx.prisma.gym.findFirst({
    where: {
      id: gymId,
      OR: [
        { creatorId: adminProfile.id },
        { admins: { some: { id: adminProfile.id } } },
      ],
    },
  });

  if (!gymAccess) {
    throw new Error("You don't have permission to invite members to this gym");
  }

  // Enhanced validation for duplicate users and invites
  const [existingUser, existingInvite, gymPlanExists] = await Promise.all([
    // Check if user already has access to the gym
    ctx.prisma.user.findUnique({
      where: { email },
      include: {
        userRoles: {
          where: { gymId },
        },
      },
    }),
    // Check if there's already a pending invite for this email and gym
    ctx.prisma.memberInvite.findUnique({
      where: {
        gymId_email: {
          gymId,
          email,
        },
      },
    }),
    // Validate that the gym plan exists and is available
    ctx.prisma.gymPlan.findUnique({
      where: { id: planId },
      include: { gym: true },
    }),
  ]);

  // Validation errors
  if (existingUser && existingUser.userRoles.length > 0) {
    throw new Error("This user already has access to the gym");
  }

  if (existingInvite) {
    throw new Error("An invite for this email already exists for this gym");
  }

  if (!gymPlanExists) {
    throw new Error("Selected gym plan not found or is no longer available");
  }

  if (gymPlanExists.gymId !== gymId) {
    throw new Error("Selected gym plan does not belong to the specified gym");
  }

  // Additional validation for pre-population
  if (paymentDetails) {
    // Validate payment amount matches or is reasonable for the plan
    if (paymentDetails.amount < 0) {
      throw new Error("Payment amount cannot be negative");
    }
    
    // Validate currency format
    if (!/^[A-Z]{3}$/.test(paymentDetails.currency)) {
      throw new Error("Currency must be a valid 3-letter ISO code (e.g., USD, INR)");
    }
    
    // Validate transaction ID format (basic check)
    if (paymentDetails.transactionId.length < 5) {
      throw new Error("Transaction ID must be at least 5 characters long");
    }
  }

  // Determine if we should pre-populate (when payment details are provided)
  const shouldPrePopulate = !!paymentDetails;
  
  let memberInvite;
  
  if (shouldPrePopulate) {
    // Pre-population flow: Create all records in a transaction
    try {
      memberInvite = await ctx.prisma.$transaction(async (tx) => {
        try {
          // Get existing Clerk IDs to ensure uniqueness
          const existingUsers = await tx.user.findMany({
            select: { clerkId: true }
          });
          const existingClerkIds = new Set(existingUsers.map(u => u.clerkId));
          
          // Generate unique temporary Clerk ID
          const tempClerkId = generateUniqueTemporaryClerkId(existingClerkIds);
          
          // Calculate subscription end date
          const startDate = subscriptionDetails?.startDate || new Date();
          const endDate = subscriptionDetails?.customPeriodEnd || 
            new Date(startDate.getTime() + (gymPlanExists.durationDays * 24 * 60 * 60 * 1000));
          
          // Validate subscription dates
          if (endDate <= startDate) {
            throw new Error("Subscription end date must be after start date");
          }
          
          // 1. Create User record with temporary Clerk ID
          const user = await tx.user.create({
            data: {
              clerkId: tempClerkId,
              name: memberDetails?.firstName && memberDetails?.lastName 
                ? `${memberDetails.firstName} ${memberDetails.lastName}` 
                : name,
              email,
              phone,
            }
          }).catch((error) => {
            console.error("Failed to create User record:", error);
            throw new Error("Failed to create user record. Please try again.");
          });
          
          // 2. Create MemberProfile with provided details
          const memberProfile = await tx.memberProfile.create({
            data: {
              userId: user.id,
              firstName: memberDetails?.firstName,
              lastName: memberDetails?.lastName,
              dateOfBirth: memberDetails?.dateOfBirth,
              gender: memberDetails?.gender,
              address: memberDetails?.address,
              emergencyContact: memberDetails?.emergencyContact,
              emergencyPhone: memberDetails?.emergencyPhone,
            }
          }).catch((error) => {
            console.error("Failed to create MemberProfile record:", error);
            throw new Error("Failed to create member profile. Please try again.");
          });
          
          // 3. Create ACTIVE GymSubscription
          const gymSubscription = await tx.gymSubscription.create({
            data: {
              planId,
              memberProfileId: memberProfile.id,
              startDate,
              currentPeriodEnd: endDate,
              status: SubscriptionStatus.ACTIVE,
            }
          }).catch((error) => {
            console.error("Failed to create GymSubscription record:", error);
            throw new Error("Failed to create gym subscription. Please try again.");
          });
          
          // 4. Create Payment record with CAPTURED status
          const payment = await tx.payment.create({
            data: {
              userId: user.id,
              gymId,
              planScope: PlanScope.GYM,
              gymSubscriptionId: gymSubscription.id,
              amount: paymentDetails!.amount,
              currency: paymentDetails!.currency,
              providerOrderId: paymentDetails!.transactionId,
              providerPaymentId: paymentDetails!.transactionId,
              metadata: paymentDetails!.metadata || {},
              status: PaymentStatus.CAPTURED,
              createdAt: paymentDetails!.paymentDate,
            }
          }).catch((error) => {
            console.error("Failed to create Payment record:", error);
            throw new Error("Failed to create payment record. Please verify payment details and try again.");
          });
          
          // 5. Create UserRole for gym access
          await tx.userRole.create({
            data: {
              userId: user.id,
              gymId,
              role,
            }
          }).catch((error) => {
            console.error("Failed to create UserRole record:", error);
            throw new Error("Failed to assign gym role. Please try again.");
          });
          
          // 6. Create MemberInvite record with references to pre-created records
          const invite = await tx.memberInvite.create({
            data: {
              gymId,
              name,
              email,
              phone,
              role,
              planId,
              invitedByAdminProfileId: adminProfile.id,
              createdUserId: user.id,
              createdMemberProfileId: memberProfile.id,
              createdSubscriptionId: gymSubscription.id,
              createdPaymentId: payment.id,
            },
            include: {
              gym: true,
              invitedByAdminProfile: {
                include: {
                  user: {
                    select: {
                      name: true,
                      email: true,
                    },
                  },
                },
              },
              createdUser: true,
              createdMemberProfile: true,
              createdSubscription: {
                include: {
                  plan: true,
                },
              },
              createdPayment: true,
            },
          }).catch((error) => {
            console.error("Failed to create MemberInvite record:", error);
            throw new Error("Failed to create member invite. Please try again.");
          });
          
          return invite;
        } catch (error) {
          console.error("Transaction failed, rolling back:", error);
          throw error; // Re-throw to trigger transaction rollback
        }
      });
    } catch (error) {
      console.error("Pre-population transaction failed:", error);
      // If it's already a user-friendly error, re-throw it
      if (error instanceof Error && error.message.includes("Failed to")) {
        throw error;
      }
      // Otherwise, provide a generic error message
      throw new Error("Failed to create pre-populated member invite. Please check your data and try again.");
    }
  } else {
    // Original flow: Just create the invite
    memberInvite = await ctx.prisma.memberInvite.create({
      data: {
        gymId,
        name,
        email,
        phone,
        role,
        planId,
        invitedByAdminProfileId: adminProfile.id,
      },
      include: {
        gym: true,
        invitedByAdminProfile: {
          include: {
            user: {
              select: {
                name: true,
                email: true,
              },
            },
          },
        },
        // Include the same related records for consistency (will be null for non-pre-populated)
        createdUser: true,
        createdMemberProfile: true,
        createdSubscription: {
          include: {
            plan: true,
          },
        },
        createdPayment: true,
      },
    });
  }

  // Send invitation email (outside transaction to prevent rollback on email failure)
  try {
    const emailService = getEmailNotificationService();
    const acceptUrl = `${process.env.NEXTAUTH_URL}/invitations/accept/${memberInvite.id}`;
    const emailSent = await emailService.sendMemberInvitation({
      inviteId: memberInvite.id,
      acceptUrl,
      isPrePopulated: shouldPrePopulate,
    });
    
    if (emailSent) {
      console.log('Invitation email sent successfully');
    } else {
      console.warn('Failed to send invitation email, but invite was created successfully');
    }
  } catch (error) {
    console.error('Failed to send invitation email:', error);
    // Don't fail the invitation creation if email fails
    // The invite is still valid and can be resent later
  }

  return memberInvite;
}
