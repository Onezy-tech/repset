import { prisma } from "@/db";
import { generateUniqueTemporaryClerkId } from "@/lib/clerk-id-utils";
import { DiscountType, Gender, PaymentType } from "@/lib/prisma/generated/client";
import { getEmailNotificationService } from "@/server/services/email/emailNotificationService";
import { triggerMemberInvitationNotification } from "@/server/services/whatsapp/eventHooks";
import { whatsappInvitationService } from "@/server/services/whatsapp/invitationService";
import { GymRole } from "@/types/types";
import { AuditTrailService, FinancialCalculationService } from "../../financial";
import { DiscountInput, createPaymentProcessingService } from "../../subscription";

/**
 * Helper function to find or create a user for member invites
 */
async function findOrCreateUserForMemberInvite(
  tx: any,
  email: string,
  gymId: string,
  userData: {
    name: string;
    phone: string;
    tempClerkId: string;
  }
) {
  // Check if user with email already exists
  let user = await tx.user.findUnique({
    where: { email },
    include: {
      memberProfile: {
        include: {
          gymSubscriptions: {
            include: {
              plan: {
                include: {
                  gym: true
                }
              }
            }
          }
        }
      },
      userRoles: true
    }
  });

  if (!user) {
    // Create new user with temporary Clerk ID
    user = await tx.user.create({
      data: {
        clerkId: userData.tempClerkId,
        name: userData.name,
        email,
        phone: userData.phone,
      },
      include: {
        memberProfile: {
          include: {
            gymSubscriptions: {
              include: {
                plan: {
                  include: {
                    gym: true
                  }
                }
              }
            }
          }
        },
        userRoles: true
      }
    }).catch((error: any) => {
      process.env.NODE_ENV === "development" && console.error("Failed to create User record:", error);
      throw new Error("Failed to create user record. Please try again.");
    });
  } else {
    // User exists, update their information
    user = await tx.user.update({
      where: { id: user.id },
      data: {
        name: userData.name,
        phone: userData.phone,
      },
      include: {
        memberProfile: {
          include: {
            gymSubscriptions: {
              include: {
                plan: {
                  include: {
                    gym: true
                  }
                }
              }
            }
          }
        },
        userRoles: true
      }
    });

    // Check for active subscriptions in other gyms
    if (user.memberProfile) {
      const activeSubscriptionsInOtherGyms = user.memberProfile.gymSubscriptions.filter(
        (sub: any) => sub.status === 'ACTIVE' && sub.plan.gymId !== gymId
      );

      if (activeSubscriptionsInOtherGyms.length > 0) {
        const gymNames = activeSubscriptionsInOtherGyms.map((sub: any) => sub.plan.gym.name).join(', ');
        console.log(`Info: User ${email} has active subscriptions in other gyms: ${gymNames}. Multi-gym membership is allowed.`);
      }

      // Check for subscriptions in the current gym
      const currentGymSubscriptions = user.memberProfile.gymSubscriptions.filter(
        (sub: any) => sub.plan.gymId === gymId
      );

      const hasActiveSubscriptionInCurrentGym = currentGymSubscriptions.some(
        (sub: any) => sub.status === 'ACTIVE'
      );

      if (hasActiveSubscriptionInCurrentGym) {
        throw new Error("User already has an active membership to this gym.");
      }

      // Clean up user roles only from gyms where all subscriptions are expired/cancelled
      // Keep roles for gyms with active subscriptions (multi-gym membership support)
      const otherGymRoles = user.userRoles.filter((role: any) => role.gymId !== gymId);
      for (const role of otherGymRoles) {
        const hasActiveSubInThatGym = user.memberProfile.gymSubscriptions.some(
          (sub: any) => sub.status === 'ACTIVE' && sub.plan.gymId === role.gymId
        );

        const hasAnySubInThatGym = user.memberProfile.gymSubscriptions.some(
          (sub: any) => sub.plan.gymId === role.gymId
        );

        // Only remove role if they have no active subscriptions in that gym
        // and either have no subscriptions at all, or all are expired/cancelled
        if (!hasActiveSubInThatGym) {
          if (!hasAnySubInThatGym) {
            // No subscriptions at all in that gym
            await tx.userRole.delete({
              where: { id: role.id }
            });
            console.log(`Removed user role from gym ${role.gymId} due to no subscriptions`);
          } else {
            // Check if all subscriptions are expired/cancelled
            const allSubsExpiredOrCancelled = user.memberProfile.gymSubscriptions
              .filter((sub: any) => sub.plan.gymId === role.gymId)
              .every((sub: any) => sub.status === 'EXPIRED' || sub.status === 'CANCELLED');

            if (allSubsExpiredOrCancelled) {
              await tx.userRole.delete({
                where: { id: role.id }
              });
              console.log(`Removed user role from gym ${role.gymId} due to all subscriptions being expired/cancelled`);
            }
          }
        } else {
          console.log(`Keeping user role for gym ${role.gymId} due to active subscription (multi-gym membership)`);
        }
      }

      // If they have expired subscriptions in current gym, log it
      if (currentGymSubscriptions.length > 0) {
        console.log(`User ${email} has expired subscriptions in current gym, proceeding with new membership`);
      }
    }
  }

  return user;
}

interface CreateMemberInviteData {
  gymId: string;
  name: string;
  email: string;
  phone: string;
  role: GymRole;
  planId: string;
  invitedByAdminProfileId: string;

  // Enhanced payment-related fields with discount support
  paymentDetails?: {
    amount: number;
    currency: string;
    paymentType: PaymentType;
    transactionId: string;
    paymentDate: Date;
    discount?: DiscountInput;
    notes?: string;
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

  if (!paymentDetails.paymentType) {
    throw new Error("Payment type is required");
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

  // Validate discount if provided
  if (paymentDetails.discount) {
    if (paymentDetails.discount.value < 0) {
      throw new Error("Discount value cannot be negative");
    }

    if (paymentDetails.discount.type === DiscountType.PERCENTAGE && paymentDetails.discount.value > 100) {
      throw new Error("Percentage discount cannot exceed 100%");
    }

    if (paymentDetails.discount.type === DiscountType.FIXED_AMOUNT && paymentDetails.discount.value > paymentDetails.amount) {
      throw new Error("Fixed discount amount cannot exceed payment amount");
    }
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
    // Check if user already exists and get all their gym subscriptions
    ctx.prisma.user.findUnique({
      where: { email },
      include: {
        userRoles: true, // Get all user roles, not just for current gym
        memberProfile: {
          include: {
            gymSubscriptions: {
              include: {
                plan: {
                  include: {
                    gym: true // Include gym details for better error messages
                  }
                }
              }
            },
          },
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

  // Enhanced validation for existing users
  if (existingUser) {
    // Check for active subscriptions in the current gym
    const activeSubscriptionsInCurrentGym = existingUser.memberProfile?.gymSubscriptions?.filter(
      sub => sub.status === 'ACTIVE' && sub.plan.gymId === gymId
    ) || [];

    if (activeSubscriptionsInCurrentGym.length > 0) {
      throw new Error("This user already has an active membership to this gym");
    }

    // Check for active subscriptions in other gyms (informational only - multi-gym is allowed)
    const activeSubscriptionsInOtherGyms = existingUser.memberProfile?.gymSubscriptions?.filter(
      sub => sub.status === 'ACTIVE' && sub.plan.gymId !== gymId
    ) || [];

    if (activeSubscriptionsInOtherGyms.length > 0) {
      const gymNames = activeSubscriptionsInOtherGyms.map(sub => sub.plan.gym.name).join(', ');
      console.log(`Info: User ${email} has active memberships in other gyms: ${gymNames}. Adding membership to current gym (multi-gym membership allowed).`);
    }

    // Check for expired/cancelled subscriptions in current gym (former member)
    const expiredSubscriptionsInCurrentGym = existingUser.memberProfile?.gymSubscriptions?.filter(
      sub => (sub.status === 'EXPIRED' || sub.status === 'CANCELLED') && sub.plan.gymId === gymId
    ) || [];

    if (expiredSubscriptionsInCurrentGym.length > 0) {
      console.log(`User ${email} is a former member of this gym, allowing re-invitation`);
    }

    // Check if user has roles in current gym but no active subscription (cleanup needed)
    const hasRoleInCurrentGym = existingUser.userRoles.some(role => role.gymId === gymId);
    const hasActiveSubInCurrentGym = activeSubscriptionsInCurrentGym.length > 0;

    if (hasRoleInCurrentGym && !hasActiveSubInCurrentGym) {
      console.log(`User ${email} has role in current gym but no active subscription, will clean up and re-add`);
    }
  }

  if (existingInvite) {
    // Check if the existing invite is recent (within last 5 minutes) - might be a duplicate request
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    if (existingInvite.createdAt > fiveMinutesAgo) {
      // Return the existing invite instead of throwing an error for recent duplicates
      console.log(`Returning existing recent invite for ${email} to avoid duplicate processing`);

      // Still send WhatsApp message if it wasn't sent before
      const acceptUrl = `${process.env.NEXTAUTH_URL}/invitations/accept/${existingInvite.id}`;
      try {
        await whatsappInvitationService.sendMemberInvitation({
          inviteId: existingInvite.id,
          acceptUrl,
          isPrePopulated: !!paymentDetails,
        });
      } catch (error) {
        // WhatsApp failures are non-critical
        console.error('WhatsApp invitation service error (non-critical):', error);
      }

      return existingInvite;
    }

    throw new Error("An invite for this email already exists for this gym");
  }

  if (!gymPlanExists) {
    throw new Error("Selected gym plan not found or is no longer available");
  }

  if (gymPlanExists.gymId !== gymId) {
    throw new Error("Selected gym plan does not belong to the specified gym");
  }

  // Enhanced validation for pre-population using payment service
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

    // Use payment processing service for enhanced validation
    try {
      const paymentService = createPaymentProcessingService(ctx);
      const validationResult = await paymentService.validatePaymentInput({
        gymId,
        amount: paymentDetails.amount,
        paymentType: paymentDetails.paymentType,
        discount: paymentDetails.discount,
        receiptNumber: paymentDetails.transactionId
      });

      if (!validationResult.isValid) {
        throw new Error(`Payment validation failed: ${validationResult.errors.join(', ')}`);
      }
    } catch (error) {
      // If validation service fails, continue with basic validation
    }
  }

  // Determine if we should pre-populate (when payment details are provided)
  const shouldPrePopulate = !!paymentDetails;

  // Determine if we should create subscription (when subscription details are provided)
  const shouldCreateSubscription = !!subscriptionDetails;

  let memberInvite;

  if (shouldPrePopulate) {
    // Pre-population flow: Create all records in a transaction
    // Calculate discount and final amount before transaction for audit logging
    let discountAmount = 0;
    let finalAmount = paymentDetails?.amount || 0;

    if (paymentDetails?.discount) {
      const financialService = new FinancialCalculationService();
      discountAmount = financialService.calculateDiscountAmount(
        paymentDetails.amount,
        paymentDetails.discount
      );
      finalAmount = financialService.calculateFinalAmount(
        paymentDetails.amount,
        discountAmount
      );
    }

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

          // 1. Find or create User record
          const user = await findOrCreateUserForMemberInvite(tx, email, gymId, {
            name: memberDetails?.firstName && memberDetails?.lastName
              ? `${memberDetails.firstName} ${memberDetails.lastName}`
              : name,
            phone,
            tempClerkId
          });

          // 2. Find or create MemberProfile with provided details
          let memberProfile = user.memberProfile;

          if (!memberProfile) {
            // Create new member profile
            memberProfile = await tx.memberProfile.create({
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
              process.env.NODE_ENV === "development" && console.error("Failed to create MemberProfile record:", error);
              throw new Error("Failed to create member profile. Please try again.");
            });
          } else {
            // Update existing member profile with new details
            memberProfile = await tx.memberProfile.update({
              where: { id: memberProfile.id },
              data: {
                firstName: memberDetails?.firstName || memberProfile.firstName,
                lastName: memberDetails?.lastName || memberProfile.lastName,
                dateOfBirth: memberDetails?.dateOfBirth || memberProfile.dateOfBirth,
                gender: memberDetails?.gender || memberProfile.gender,
                address: memberDetails?.address || memberProfile.address,
                emergencyContact: memberDetails?.emergencyContact || memberProfile.emergencyContact,
                emergencyPhone: memberDetails?.emergencyPhone || memberProfile.emergencyPhone,
              }
            }).catch((error) => {
              process.env.NODE_ENV === "development" && console.error("Failed to update MemberProfile record:", error);
              throw new Error("Failed to update member profile. Please try again.");
            });
          }

          // 3. Create subscription directly within transaction
          // Use provided start date or default to today
          const subscriptionStartDate = subscriptionDetails?.startDate || new Date();

          // Calculate end date: use custom end date if provided, otherwise calculate from start date + plan duration
          const currentPeriodEnd = subscriptionDetails?.customPeriodEnd ||
            new Date(subscriptionStartDate.getTime() + (gymPlanExists.durationDays * 24 * 60 * 60 * 1000));

          const gymSubscription = await tx.gymSubscription.create({
            data: {
              planId,
              memberProfileId: memberProfile.id,
              startDate: subscriptionStartDate,
              currentPeriodEnd,
              status: "ACTIVE",
              autoRenewal: false,
              gracePeriodDays: 0,
              // Remove: outstandingAmount, totalPaid (calculated dynamically)
              lastStatusChange: new Date(),
              statusChangedBy: adminProfile.id
            }
          }).catch((error) => {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to create subscription:", error);
            throw new Error("Failed to create gym subscription. Please try again.");
          });

          // 4. Validate payment using FinancialCalculationService
          const financialService = new FinancialCalculationService();

          const validation = financialService.validatePayment({
            amount: paymentDetails!.amount,
            planPrice: gymPlanExists.price,
            discount: paymentDetails!.discount
          });

          if (!validation.isValid) {
            throw new Error(`Payment validation failed: ${validation.errors.join(', ')}`);
          }

          // Log warnings if any
          if (validation.warnings.length > 0) {
            console.warn(`Payment warnings: ${validation.warnings.join(', ')}`);
          }

          // 5. Use pre-calculated discount and final amount (calculated before transaction)

          // 6. Record payment directly within transaction
          // Store metadata with discount information for audit trail
          const paymentMetadata = {
            ...(paymentDetails!.metadata || {}),
            discountType: paymentDetails!.discount?.type,
            discountAmount,
            originalAmount: paymentDetails!.amount,
            discountApplied: !!paymentDetails!.discount
          };

          const payment = await tx.payment.create({
            data: {
              userId: user.id,
              gymId,
              gymSubscriptionId: gymSubscription.id,
              planScope: "GYM",
              amount: finalAmount, // Store final amount after discount in amount field
              originalAmount: paymentDetails!.amount, // Store original plan price
              discountAmount, // Store calculated discount amount
              discountType: paymentDetails!.discount?.type,
              discountReason: paymentDetails!.discount?.reason,
              finalAmount, // Store final amount after discount
              paymentType: paymentDetails!.paymentType,
              isManual: true,
              recordedByAdminId: adminProfile.id, // Use adminProfile.id instead of ctx.user.id
              receiptNumber: paymentDetails!.transactionId,
              notes: paymentDetails!.notes || `Initial payment for member invite: ${name}`,
              status: "CAPTURED",
              providerOrderId: `manual_${paymentDetails!.transactionId}`,
              currency: paymentDetails!.currency,
              createdAt: paymentDetails!.paymentDate,
              metadata: paymentMetadata
            }
          }).catch((error) => {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to record payment:", error);
            throw new Error("Failed to record payment. Please verify payment details and try again.");
          });

          // 7. Update subscription with lastPaymentDate only (no totalPaid or outstandingAmount)
          await tx.gymSubscription.update({
            where: { id: gymSubscription.id },
            data: {
              lastPaymentDate: paymentDetails!.paymentDate
            }
          });

          // 8. Create UserRole for gym access
          await tx.userRole.create({
            data: {
              userId: user.id,
              gymId,
              role,
            }
          }).catch((error) => {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to create UserRole record:", error);
            throw new Error("Failed to assign gym role. Please try again.");
          });

          // 9. Create MemberInvite record with references to pre-created records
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
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to create MemberInvite record:", error);
            throw new Error("Failed to create member invite. Please try again.");
          });

          return invite;
        } catch (error) {
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Transaction failed, rolling back:", error);
          throw error; // Re-throw to trigger transaction rollback
        }
      });

      // Create audit logs after transaction completes (Requirement 8.1)
      if (memberInvite && paymentDetails) {
        const auditTrailService = new AuditTrailService(ctx.prisma, ctx.user.id);

        // Log payment creation
        await auditTrailService.logPaymentCreation({
          subscriptionId: memberInvite.createdSubscriptionId || undefined,
          paymentId: memberInvite.createdPaymentId!,
          amount: paymentDetails.amount,
          paymentType: paymentDetails.paymentType,
          discountAmount,
          finalAmount,
          reason: `Initial payment for member invite: ${name}`
        });

        // Log discount application if applicable
        if (paymentDetails.discount && discountAmount > 0) {
          await auditTrailService.logDiscountApplication({
            subscriptionId: memberInvite.createdSubscriptionId || undefined,
            paymentId: memberInvite.createdPaymentId!,
            discountType: paymentDetails.discount.type,
            discountValue: paymentDetails.discount.value,
            discountAmount,
            originalAmount: paymentDetails.amount,
            finalAmount,
            reason: paymentDetails.discount.reason || 'Initial member invite discount'
          });
        }
      }
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Pre-population transaction failed:", error);
      // If it's already a user-friendly error, re-throw it
      if (error instanceof Error && error.message.includes("Failed to")) {
        throw error;
      }
      // Otherwise, provide a generic error message
      throw new Error("Failed to create pre-populated member invite. Please check your data and try again.");
    }
  } else if (shouldCreateSubscription) {
    // Create subscription without payment (outstanding amount flow)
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

          // 1. Find or create User record
          const user = await findOrCreateUserForMemberInvite(tx, email, gymId, {
            name: memberDetails?.firstName && memberDetails?.lastName
              ? `${memberDetails.firstName} ${memberDetails.lastName}`
              : name,
            phone,
            tempClerkId
          });

          // 2. Find or create MemberProfile with provided details
          let memberProfile = user.memberProfile;

          if (!memberProfile) {
            // Create new member profile
            memberProfile = await tx.memberProfile.create({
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
              process.env.NODE_ENV === "development" && console.error("Failed to create MemberProfile record:", error);
              throw new Error("Failed to create member profile. Please try again.");
            });
          } else {
            // Update existing member profile with new details
            memberProfile = await tx.memberProfile.update({
              where: { id: memberProfile.id },
              data: {
                firstName: memberDetails?.firstName || memberProfile.firstName,
                lastName: memberDetails?.lastName || memberProfile.lastName,
                dateOfBirth: memberDetails?.dateOfBirth || memberProfile.dateOfBirth,
                gender: memberDetails?.gender || memberProfile.gender,
                address: memberDetails?.address || memberProfile.address,
                emergencyContact: memberDetails?.emergencyContact || memberProfile.emergencyContact,
                emergencyPhone: memberDetails?.emergencyPhone || memberProfile.emergencyPhone,
              }
            }).catch((error) => {
              process.env.NODE_ENV === "development" && console.error("Failed to update MemberProfile record:", error);
              throw new Error("Failed to update member profile. Please try again.");
            });
          }

          // 3. Create subscription with INACTIVE status and outstanding amount
          const subscriptionStartDate = subscriptionDetails.startDate || new Date();
          const currentPeriodEnd = subscriptionDetails.customPeriodEnd ||
            new Date(subscriptionStartDate.getTime() + (gymPlanExists.durationDays * 24 * 60 * 60 * 1000));

          const gymSubscription = await tx.gymSubscription.create({
            data: {
              planId,
              memberProfileId: memberProfile.id,
              startDate: subscriptionStartDate,
              currentPeriodEnd,
              status: "ACTIVE", // Member gets immediate access, outstanding tracked separately
              autoRenewal: false,
              gracePeriodDays: 0,
              // Remove: outstandingAmount, totalPaid (calculated dynamically)
              lastStatusChange: new Date(),
              statusChangedBy: adminProfile.id
            }
          }).catch((error) => {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to create subscription:", error);
            throw new Error("Failed to create gym subscription. Please try again.");
          });

          // 4. Create UserRole for gym access
          await tx.userRole.create({
            data: {
              userId: user.id,
              gymId,
              role,
            }
          }).catch((error) => {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to create UserRole record:", error);
            throw new Error("Failed to assign gym role. Please try again.");
          });

          // 5. Create MemberInvite record with references to created records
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
              // No createdPaymentId since no payment was collected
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
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to create MemberInvite record:", error);
            throw new Error("Failed to create member invite. Please try again.");
          });

          return invite;
        } catch (error) {
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Transaction failed, rolling back:", error);
          throw error; // Re-throw to trigger transaction rollback
        }
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Subscription creation transaction failed:", error);
      // If it's already a user-friendly error, re-throw it
      if (error instanceof Error && error.message.includes("Failed to")) {
        throw error;
      }
      // Otherwise, provide a generic error message
      throw new Error("Failed to create member invite with subscription. Please check your data and try again.");
    }
  } else {
    // Original flow: Just create the invite (no subscription, no payment)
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
  const acceptUrl = `${process.env.NEXTAUTH_URL}/invitations/accept/${memberInvite.id}`;

  try {
    const emailService = getEmailNotificationService();
    const emailSent = await emailService.sendMemberInvitation({
      inviteId: memberInvite.id,
      acceptUrl,
    });

    if (emailSent) {
    } else {
    }
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send invitation email:', error);
    // Don't fail the invitation creation if email fails
    // The invite is still valid and can be resent later
  }

  // Send WhatsApp invitation (optional, fails gracefully)
  try {
    const whatsappResult = await whatsappInvitationService.sendMemberInvitation({
      inviteId: memberInvite.id,
      acceptUrl,
      isPrePopulated: shouldPrePopulate,
    });

    if (whatsappResult.sent) {
    } else if (whatsappResult.reason === 'no_phone') {
    } else if (whatsappResult.reason === 'whatsapp_not_connected') {
    } else if (whatsappResult.error) {
    }
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('WhatsApp invitation service error (non-critical):', error);
    // WhatsApp failures are non-critical and shouldn't affect the invitation process
  }

  // Trigger official WhatsApp notification (non-blocking)
  if (phone) {
    triggerMemberInvitationNotification(ctx.prisma, {
      gymId,
      inviteId: memberInvite.id,
      recipientPhone: phone,
    }).catch((error: any) => {
      console.error('Failed to trigger member invitation WhatsApp notification:', error);
      // Don't fail the invitation creation if WhatsApp notification fails
    });
  }

  return memberInvite;
}
