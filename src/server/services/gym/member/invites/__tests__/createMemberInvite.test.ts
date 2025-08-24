import { describe, it, expect, beforeEach, vi, Mock } from "vitest";
import { createMemberInvite } from "../createMemberInvite";
import { GymRole } from "@/types/types";
import {
  Gender,
  PaymentStatus,
  SubscriptionStatus,
  PlanScope,
  InviteStatus,
} from "@prisma/client";
import { generateUniqueTemporaryClerkId } from "@/lib/clerk-id-utils";

// Mock dependencies
vi.mock("@/lib/clerk-id-utils");
vi.mock("@/server/services/email/emailNotificationService");

const mockGenerateUniqueTemporaryClerkId =
  generateUniqueTemporaryClerkId as Mock;

// Mock email service
const mockEmailService = {
  sendMemberInvitation: vi.fn(),
};

vi.mock("@/server/services/email/emailNotificationService", () => ({
  getEmailNotificationService: () => mockEmailService,
}));

describe("CreateMemberInvite Service", () => {
  let mockPrisma: any;
  let mockContext: any;
  let mockTransaction: any;

  const baseInviteData = {
    gymId: "gym-123",
    name: "John Doe",
    email: "john@example.com",
    phone: "+1234567890",
    role: GymRole.MEMBER,
    planId: "plan-123",
    invitedByAdminProfileId: "admin-123",
  };

  const mockGymPlan = {
    id: "plan-123",
    gymId: "gym-123",
    durationDays: 30,
    name: "Monthly Plan",
  };

  const mockAdminProfile = {
    id: "admin-123",
    userId: "user-admin",
  };

  const mockGym = {
    id: "gym-123",
    name: "Test Gym",
    creatorId: "admin-123",
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Setup mock transaction
    mockTransaction = vi.fn();

    // Setup mock Prisma
    mockPrisma = {
      adminProfile: {
        findFirst: vi.fn(),
      },
      gym: {
        findFirst: vi.fn(),
      },
      user: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
      },
      memberInvite: {
        findUnique: vi.fn(),
        create: vi.fn(),
      },
      gymPlan: {
        findUnique: vi.fn(),
      },
      memberProfile: {
        create: vi.fn(),
      },
      gymSubscription: {
        create: vi.fn(),
      },
      payment: {
        create: vi.fn(),
      },
      userRole: {
        create: vi.fn(),
      },
      $transaction: mockTransaction,
    };

    // Setup mock context
    mockContext = {
      prisma: mockPrisma,
      user: {
        id: "user-admin",
      },
    };

    // Setup default mocks
    mockPrisma.adminProfile.findFirst.mockResolvedValue(mockAdminProfile);
    mockPrisma.gym.findFirst.mockResolvedValue(mockGym);
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.memberInvite.findUnique.mockResolvedValue(null);
    mockPrisma.gymPlan.findUnique.mockResolvedValue(mockGymPlan);
    mockPrisma.user.findMany.mockResolvedValue([]);
    mockGenerateUniqueTemporaryClerkId.mockReturnValue(
      "temp_1234567890_abcdef123"
    );
    mockEmailService.sendMemberInvitation.mockResolvedValue(true);
  });

  describe("Successful pre-population flow with all record creation", () => {
    it("should create all records when payment details are provided", async () => {
      const paymentDetails = {
        amount: 100,
        currency: "USD",
        paymentMethod: "credit_card",
        transactionId: "txn_123456789",
        paymentDate: new Date(),
        metadata: { source: "admin_portal" },
      };

      const subscriptionDetails = {
        startDate: new Date(), // Use current date to avoid past date validation
      };

      const memberDetails = {
        firstName: "John",
        lastName: "Doe",
        dateOfBirth: new Date("1990-01-01"),
        gender: Gender.MALE,
        address: "123 Main St",
        emergencyContact: "Jane Doe",
        emergencyPhone: "+1987654321",
      };

      const mockUser = {
        id: "user-123",
        clerkId: "temp_1234567890_abcdef123",
        name: "John Doe",
        email: "john@example.com",
        phone: "+1234567890",
      };
      const mockMemberProfile = {
        id: "profile-123",
        userId: "user-123",
        ...memberDetails,
      };
      const mockGymSubscription = {
        id: "sub-123",
        planId: "plan-123",
        memberProfileId: "profile-123",
        status: SubscriptionStatus.ACTIVE,
      };
      const mockPayment = {
        id: "payment-123",
        userId: "user-123",
        gymId: "gym-123",
        amount: 100,
        status: PaymentStatus.CAPTURED,
      };
      const mockUserRole = {
        id: "role-123",
        userId: "user-123",
        gymId: "gym-123",
        role: GymRole.MEMBER,
      };

      const mockCreatedRecords = {
        user: mockUser,
        memberProfile: mockMemberProfile,
        gymSubscription: mockGymSubscription,
        payment: mockPayment,
        userRole: mockUserRole,
        memberInvite: {
          id: "invite-123",
          ...baseInviteData,
          createdUserId: "user-123",
          createdMemberProfileId: "profile-123",
          createdSubscriptionId: "sub-123",
          createdPaymentId: "payment-123",
          gym: mockGym,
          invitedByAdminProfile: {
            ...mockAdminProfile,
            user: { name: "Admin User", email: "admin@example.com" },
          },
          createdUser: mockUser,
          createdMemberProfile: mockMemberProfile,
          createdSubscription: { ...mockGymSubscription, plan: mockGymPlan },
          createdPayment: mockPayment,
        },
      };

      // Mock transaction execution
      mockTransaction.mockImplementation(async (callback: any) => {
        const tx = {
          user: {
            findMany: vi.fn().mockResolvedValue([]),
            create: vi.fn().mockResolvedValue(mockCreatedRecords.user),
          },
          memberProfile: {
            create: vi.fn().mockResolvedValue(mockCreatedRecords.memberProfile),
          },
          gymSubscription: {
            create: vi
              .fn()
              .mockResolvedValue(mockCreatedRecords.gymSubscription),
          },
          payment: {
            create: vi.fn().mockResolvedValue(mockCreatedRecords.payment),
          },
          userRole: {
            create: vi.fn().mockResolvedValue(mockCreatedRecords.userRole),
          },
          memberInvite: {
            create: vi.fn().mockResolvedValue(mockCreatedRecords.memberInvite),
          },
        };
        return await callback(tx);
      });

      const result = await createMemberInvite(mockContext, {
        ...baseInviteData,
        paymentDetails,
        subscriptionDetails,
        memberDetails,
      });

      // Verify all records were created in the correct order
      expect(mockTransaction).toHaveBeenCalledTimes(1);
      expect(mockGenerateUniqueTemporaryClerkId).toHaveBeenCalledWith(
        new Set()
      );
      expect(result).toEqual(mockCreatedRecords.memberInvite);
      expect(mockEmailService.sendMemberInvitation).toHaveBeenCalledWith({
        inviteId: "invite-123",
        acceptUrl: `${process.env.NEXTAUTH_URL}/invitations/accept/invite-123`,
        isPrePopulated: true,
      });
    });

    it("should create records with minimal member details", async () => {
      const paymentDetails = {
        amount: 50,
        currency: "USD",
        paymentMethod: "cash",
        transactionId: "cash_123",
        paymentDate: new Date(),
      };

      const mockUser = {
        id: "user-123",
        clerkId: "temp_1234567890_abcdef123",
        name: "John Doe",
        email: "john@example.com",
        phone: "+1234567890",
      };
      const mockMemberProfile = { id: "profile-123", userId: "user-123" };
      const mockGymSubscription = {
        id: "sub-123",
        planId: "plan-123",
        memberProfileId: "profile-123",
        status: SubscriptionStatus.ACTIVE,
      };
      const mockPayment = {
        id: "payment-123",
        userId: "user-123",
        gymId: "gym-123",
        amount: 50,
        status: PaymentStatus.CAPTURED,
      };

      const mockCreatedRecords = {
        user: mockUser,
        memberProfile: mockMemberProfile,
        gymSubscription: mockGymSubscription,
        payment: mockPayment,
        memberInvite: {
          id: "invite-123",
          ...baseInviteData,
          createdUserId: "user-123",
          createdMemberProfileId: "profile-123",
          createdSubscriptionId: "sub-123",
          createdPaymentId: "payment-123",
          gym: mockGym,
          invitedByAdminProfile: {
            ...mockAdminProfile,
            user: { name: "Admin User", email: "admin@example.com" },
          },
          createdUser: mockUser,
          createdMemberProfile: mockMemberProfile,
          createdSubscription: { ...mockGymSubscription, plan: mockGymPlan },
          createdPayment: mockPayment,
        },
      };

      mockTransaction.mockImplementation(async (callback: any) => {
        const tx = {
          user: {
            findMany: vi.fn().mockResolvedValue([]),
            create: vi.fn().mockResolvedValue(mockCreatedRecords.user),
          },
          memberProfile: {
            create: vi.fn().mockResolvedValue(mockCreatedRecords.memberProfile),
          },
          gymSubscription: {
            create: vi
              .fn()
              .mockResolvedValue(mockCreatedRecords.gymSubscription),
          },
          payment: {
            create: vi.fn().mockResolvedValue(mockCreatedRecords.payment),
          },
          userRole: {
            create: vi.fn().mockResolvedValue({ id: "role-123" }),
          },
          memberInvite: {
            create: vi.fn().mockResolvedValue(mockCreatedRecords.memberInvite),
          },
        };
        return await callback(tx);
      });

      const result = await createMemberInvite(mockContext, {
        ...baseInviteData,
        paymentDetails,
      });

      expect(result).toEqual(mockCreatedRecords.memberInvite);
    });

    it("should create simple invite without pre-population when no payment details", async () => {
      const mockSimpleInvite = {
        id: "invite-123",
        ...baseInviteData,
        invitedByAdminProfileId: "admin-123",
        createdUserId: null,
        createdMemberProfileId: null,
        createdSubscriptionId: null,
        createdPaymentId: null,
        gym: mockGym,
        invitedByAdminProfile: {
          ...mockAdminProfile,
          user: { name: "Admin User", email: "admin@example.com" },
        },
        createdUser: null,
        createdMemberProfile: null,
        createdSubscription: null,
        createdPayment: null,
      };

      mockPrisma.memberInvite.create.mockResolvedValue(mockSimpleInvite);

      const result = await createMemberInvite(mockContext, baseInviteData);

      expect(result).toEqual(mockSimpleInvite);
      expect(mockTransaction).not.toHaveBeenCalled();
      expect(mockEmailService.sendMemberInvitation).toHaveBeenCalledWith({
        inviteId: "invite-123",
        acceptUrl: `${process.env.NEXTAUTH_URL}/invitations/accept/invite-123`,
        isPrePopulated: false,
      });
    });
  });

  describe("Transaction rollback scenarios for each failure point", () => {
    const paymentDetails = {
      amount: 100,
      currency: "USD",
      paymentMethod: "credit_card",
      transactionId: "txn_123456789",
      paymentDate: new Date(),
    };

    it("should rollback when User creation fails", async () => {
      mockTransaction.mockImplementation(async (callback: any) => {
        const tx = {
          user: {
            findMany: vi.fn().mockResolvedValue([]),
            create: vi
              .fn()
              .mockRejectedValue(new Error("Database constraint violation")),
          },
        };
        return await callback(tx);
      });

      await expect(
        createMemberInvite(mockContext, { ...baseInviteData, paymentDetails })
      ).rejects.toThrow("Failed to create user record. Please try again.");
    });

    it("should rollback when MemberProfile creation fails", async () => {
      mockTransaction.mockImplementation(async (callback: any) => {
        const tx = {
          user: {
            findMany: vi.fn().mockResolvedValue([]),
            create: vi.fn().mockResolvedValue({ id: "user-123" }),
          },
          memberProfile: {
            create: vi
              .fn()
              .mockRejectedValue(new Error("Profile creation failed")),
          },
        };
        return await callback(tx);
      });

      await expect(
        createMemberInvite(mockContext, { ...baseInviteData, paymentDetails })
      ).rejects.toThrow("Failed to create member profile. Please try again.");
    });

    it("should rollback when GymSubscription creation fails", async () => {
      mockTransaction.mockImplementation(async (callback: any) => {
        const tx = {
          user: {
            findMany: vi.fn().mockResolvedValue([]),
            create: vi.fn().mockResolvedValue({ id: "user-123" }),
          },
          memberProfile: {
            create: vi.fn().mockResolvedValue({ id: "profile-123" }),
          },
          gymSubscription: {
            create: vi
              .fn()
              .mockRejectedValue(new Error("Subscription creation failed")),
          },
        };
        return await callback(tx);
      });

      await expect(
        createMemberInvite(mockContext, { ...baseInviteData, paymentDetails })
      ).rejects.toThrow("Failed to create gym subscription. Please try again.");
    });

    it("should rollback when Payment creation fails", async () => {
      mockTransaction.mockImplementation(async (callback: any) => {
        const tx = {
          user: {
            findMany: vi.fn().mockResolvedValue([]),
            create: vi.fn().mockResolvedValue({ id: "user-123" }),
          },
          memberProfile: {
            create: vi.fn().mockResolvedValue({ id: "profile-123" }),
          },
          gymSubscription: {
            create: vi.fn().mockResolvedValue({ id: "sub-123" }),
          },
          payment: {
            create: vi
              .fn()
              .mockRejectedValue(new Error("Payment creation failed")),
          },
        };
        return await callback(tx);
      });

      await expect(
        createMemberInvite(mockContext, { ...baseInviteData, paymentDetails })
      ).rejects.toThrow(
        "Failed to create payment record. Please verify payment details and try again."
      );
    });

    it("should rollback when UserRole creation fails", async () => {
      mockTransaction.mockImplementation(async (callback: any) => {
        const tx = {
          user: {
            findMany: vi.fn().mockResolvedValue([]),
            create: vi.fn().mockResolvedValue({ id: "user-123" }),
          },
          memberProfile: {
            create: vi.fn().mockResolvedValue({ id: "profile-123" }),
          },
          gymSubscription: {
            create: vi.fn().mockResolvedValue({ id: "sub-123" }),
          },
          payment: {
            create: vi.fn().mockResolvedValue({ id: "payment-123" }),
          },
          userRole: {
            create: vi
              .fn()
              .mockRejectedValue(new Error("Role creation failed")),
          },
        };
        return await callback(tx);
      });

      await expect(
        createMemberInvite(mockContext, { ...baseInviteData, paymentDetails })
      ).rejects.toThrow("Failed to assign gym role. Please try again.");
    });

    it("should rollback when MemberInvite creation fails", async () => {
      mockTransaction.mockImplementation(async (callback: any) => {
        const tx = {
          user: {
            findMany: vi.fn().mockResolvedValue([]),
            create: vi.fn().mockResolvedValue({ id: "user-123" }),
          },
          memberProfile: {
            create: vi.fn().mockResolvedValue({ id: "profile-123" }),
          },
          gymSubscription: {
            create: vi.fn().mockResolvedValue({ id: "sub-123" }),
          },
          payment: {
            create: vi.fn().mockResolvedValue({ id: "payment-123" }),
          },
          userRole: {
            create: vi.fn().mockResolvedValue({ id: "role-123" }),
          },
          memberInvite: {
            create: vi
              .fn()
              .mockRejectedValue(new Error("Invite creation failed")),
          },
        };
        return await callback(tx);
      });

      await expect(
        createMemberInvite(mockContext, { ...baseInviteData, paymentDetails })
      ).rejects.toThrow("Failed to create member invite. Please try again.");
    });

    it("should continue execution when email sending fails", async () => {
      const mockCreatedInvite = {
        id: "invite-123",
        ...baseInviteData,
        gym: mockGym,
        invitedByAdminProfile: {
          ...mockAdminProfile,
          user: { name: "Admin User", email: "admin@example.com" },
        },
        createdUser: { id: "user-123" },
        createdMemberProfile: { id: "profile-123" },
        createdSubscription: { id: "sub-123", plan: mockGymPlan },
        createdPayment: { id: "payment-123" },
      };

      mockTransaction.mockImplementation(async (callback: any) => {
        const tx = {
          user: {
            findMany: vi.fn().mockResolvedValue([]),
            create: vi.fn().mockResolvedValue({ id: "user-123" }),
          },
          memberProfile: {
            create: vi.fn().mockResolvedValue({ id: "profile-123" }),
          },
          gymSubscription: {
            create: vi.fn().mockResolvedValue({ id: "sub-123" }),
          },
          payment: {
            create: vi.fn().mockResolvedValue({ id: "payment-123" }),
          },
          userRole: {
            create: vi.fn().mockResolvedValue({ id: "role-123" }),
          },
          memberInvite: {
            create: vi.fn().mockResolvedValue(mockCreatedInvite),
          },
        };
        return await callback(tx);
      });

      mockEmailService.sendMemberInvitation.mockRejectedValue(
        new Error("Email service unavailable")
      );

      const result = await createMemberInvite(mockContext, {
        ...baseInviteData,
        paymentDetails,
      });

      expect(result).toEqual(mockCreatedInvite);
      expect(mockEmailService.sendMemberInvitation).toHaveBeenCalled();
    });
  });

  describe("Duplicate prevention for users and invites", () => {
    it("should prevent creating invite for existing user with gym access", async () => {
      const existingUser = {
        id: "user-123",
        email: "john@example.com",
        userRoles: [{ id: "role-123", gymId: "gym-123", role: GymRole.MEMBER }],
      };

      mockPrisma.user.findUnique.mockResolvedValue(existingUser);

      await expect(
        createMemberInvite(mockContext, baseInviteData)
      ).rejects.toThrow("This user already has access to the gym");
    });

    it("should prevent creating duplicate invite for same email and gym", async () => {
      const existingInvite = {
        id: "existing-invite-123",
        gymId: "gym-123",
        email: "john@example.com",
        inviteStatus: InviteStatus.PENDING,
      };

      mockPrisma.memberInvite.findUnique.mockResolvedValue(existingInvite);

      await expect(
        createMemberInvite(mockContext, baseInviteData)
      ).rejects.toThrow("An invite for this email already exists for this gym");
    });

    it("should allow creating invite for user without gym access", async () => {
      const existingUserWithoutAccess = {
        id: "user-123",
        email: "john@example.com",
        userRoles: [], // No roles for this gym
      };

      mockPrisma.user.findUnique.mockResolvedValue(existingUserWithoutAccess);

      const mockSimpleInvite = {
        id: "invite-123",
        ...baseInviteData,
        gym: mockGym,
        invitedByAdminProfile: {
          ...mockAdminProfile,
          user: { name: "Admin User", email: "admin@example.com" },
        },
        createdUser: null,
        createdMemberProfile: null,
        createdSubscription: null,
        createdPayment: null,
      };

      mockPrisma.memberInvite.create.mockResolvedValue(mockSimpleInvite);

      const result = await createMemberInvite(mockContext, baseInviteData);

      expect(result).toEqual(mockSimpleInvite);
    });
  });

  describe("Payment validation and error handling", () => {
    it("should validate payment amount is greater than 0", async () => {
      const invalidPaymentDetails = {
        amount: 0,
        currency: "USD",
        paymentMethod: "credit_card",
        transactionId: "txn_123",
        paymentDate: new Date(),
      };

      await expect(
        createMemberInvite(mockContext, {
          ...baseInviteData,
          paymentDetails: invalidPaymentDetails,
        })
      ).rejects.toThrow("Payment amount must be greater than 0");
    });

    it("should validate payment amount is not negative", async () => {
      const invalidPaymentDetails = {
        amount: -50,
        currency: "USD",
        paymentMethod: "credit_card",
        transactionId: "txn_123",
        paymentDate: new Date(),
      };

      await expect(
        createMemberInvite(mockContext, {
          ...baseInviteData,
          paymentDetails: invalidPaymentDetails,
        })
      ).rejects.toThrow("Payment amount must be greater than 0");
    });

    it("should validate currency is provided", async () => {
      const invalidPaymentDetails = {
        amount: 100,
        currency: "",
        paymentMethod: "credit_card",
        transactionId: "txn_123",
        paymentDate: new Date(),
      };

      await expect(
        createMemberInvite(mockContext, {
          ...baseInviteData,
          paymentDetails: invalidPaymentDetails,
        })
      ).rejects.toThrow("Payment currency is required");
    });

    it("should validate currency format", async () => {
      const invalidPaymentDetails = {
        amount: 100,
        currency: "INVALID",
        paymentMethod: "credit_card",
        transactionId: "txn_123",
        paymentDate: new Date(),
      };

      await expect(
        createMemberInvite(mockContext, {
          ...baseInviteData,
          paymentDetails: invalidPaymentDetails,
        })
      ).rejects.toThrow("Currency must be a valid 3-letter ISO code");
    });

    it("should validate payment method is provided", async () => {
      const invalidPaymentDetails = {
        amount: 100,
        currency: "USD",
        paymentMethod: "",
        transactionId: "txn_123",
        paymentDate: new Date(),
      };

      await expect(
        createMemberInvite(mockContext, {
          ...baseInviteData,
          paymentDetails: invalidPaymentDetails,
        })
      ).rejects.toThrow("Payment method is required");
    });

    it("should validate transaction ID is provided", async () => {
      const invalidPaymentDetails = {
        amount: 100,
        currency: "USD",
        paymentMethod: "credit_card",
        transactionId: "",
        paymentDate: new Date(),
      };

      await expect(
        createMemberInvite(mockContext, {
          ...baseInviteData,
          paymentDetails: invalidPaymentDetails,
        })
      ).rejects.toThrow("Transaction ID is required");
    });

    it("should validate transaction ID length", async () => {
      const invalidPaymentDetails = {
        amount: 100,
        currency: "USD",
        paymentMethod: "credit_card",
        transactionId: "123",
        paymentDate: new Date(),
      };

      await expect(
        createMemberInvite(mockContext, {
          ...baseInviteData,
          paymentDetails: invalidPaymentDetails,
        })
      ).rejects.toThrow("Transaction ID must be at least 5 characters long");
    });

    it("should validate payment date is provided", async () => {
      const invalidPaymentDetails = {
        amount: 100,
        currency: "USD",
        paymentMethod: "credit_card",
        transactionId: "txn_123456",
        paymentDate: null as any,
      };

      await expect(
        createMemberInvite(mockContext, {
          ...baseInviteData,
          paymentDetails: invalidPaymentDetails,
        })
      ).rejects.toThrow("Payment date is required");
    });

    it("should validate payment date is not in the future", async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 1);

      const invalidPaymentDetails = {
        amount: 100,
        currency: "USD",
        paymentMethod: "credit_card",
        transactionId: "txn_123456",
        paymentDate: futureDate,
      };

      await expect(
        createMemberInvite(mockContext, {
          ...baseInviteData,
          paymentDetails: invalidPaymentDetails,
        })
      ).rejects.toThrow("Payment date cannot be in the future");
    });
  });

  describe("Admin permission validation", () => {
    it("should throw error when admin profile not found", async () => {
      mockPrisma.adminProfile.findFirst.mockResolvedValue(null);

      await expect(
        createMemberInvite(mockContext, baseInviteData)
      ).rejects.toThrow("Admin profile not found");
    });

    it("should throw error when admin has no permission to invite to gym", async () => {
      mockPrisma.gym.findFirst.mockResolvedValue(null);

      await expect(
        createMemberInvite(mockContext, baseInviteData)
      ).rejects.toThrow(
        "You don't have permission to invite members to this gym"
      );
    });
  });

  describe("Gym plan validation", () => {
    it("should throw error when gym plan not found", async () => {
      mockPrisma.gymPlan.findUnique.mockResolvedValue(null);

      await expect(
        createMemberInvite(mockContext, baseInviteData)
      ).rejects.toThrow(
        "Selected gym plan not found or is no longer available"
      );
    });

    it("should throw error when gym plan belongs to different gym", async () => {
      const wrongGymPlan = {
        ...mockGymPlan,
        gymId: "different-gym-123",
      };

      mockPrisma.gymPlan.findUnique.mockResolvedValue(wrongGymPlan);

      await expect(
        createMemberInvite(mockContext, baseInviteData)
      ).rejects.toThrow(
        "Selected gym plan does not belong to the specified gym"
      );
    });
  });

  describe("Subscription details validation", () => {
    it("should validate subscription start date is provided", async () => {
      const invalidSubscriptionDetails = {
        startDate: null as any,
      };

      await expect(
        createMemberInvite(mockContext, {
          ...baseInviteData,
          subscriptionDetails: invalidSubscriptionDetails,
        })
      ).rejects.toThrow("Subscription start date is required");
    });

    it("should validate subscription start date is not too far in the past", async () => {
      const twoYearsAgo = new Date();
      twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);

      const invalidSubscriptionDetails = {
        startDate: twoYearsAgo,
      };

      await expect(
        createMemberInvite(mockContext, {
          ...baseInviteData,
          subscriptionDetails: invalidSubscriptionDetails,
        })
      ).rejects.toThrow(
        "Subscription start date cannot be more than 1 year in the past"
      );
    });

    it("should validate custom period end is after start date", async () => {
      const startDate = new Date(); // Use current date to avoid past date validation
      const endDate = new Date(startDate.getTime() - 24 * 60 * 60 * 1000); // One day before start date

      const invalidSubscriptionDetails = {
        startDate,
        customPeriodEnd: endDate,
      };

      await expect(
        createMemberInvite(mockContext, {
          ...baseInviteData,
          subscriptionDetails: invalidSubscriptionDetails,
        })
      ).rejects.toThrow("Custom period end must be after start date");
    });
  });

  describe("Member details validation", () => {
    it("should validate date of birth is not in the future", async () => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 1);

      const invalidMemberDetails = {
        dateOfBirth: futureDate,
      };

      await expect(
        createMemberInvite(mockContext, {
          ...baseInviteData,
          memberDetails: invalidMemberDetails,
        })
      ).rejects.toThrow("Date of birth cannot be in the future");
    });

    it("should validate realistic age from date of birth", async () => {
      const unrealisticDate = new Date();
      unrealisticDate.setFullYear(unrealisticDate.getFullYear() - 150);

      const invalidMemberDetails = {
        dateOfBirth: unrealisticDate,
      };

      await expect(
        createMemberInvite(mockContext, {
          ...baseInviteData,
          memberDetails: invalidMemberDetails,
        })
      ).rejects.toThrow("Date of birth indicates an unrealistic age");
    });

    it("should validate first name is not empty if provided", async () => {
      const invalidMemberDetails = {
        firstName: "   ",
      };

      await expect(
        createMemberInvite(mockContext, {
          ...baseInviteData,
          memberDetails: invalidMemberDetails,
        })
      ).rejects.toThrow("First name cannot be empty if provided");
    });

    it("should validate last name is not empty if provided", async () => {
      const invalidMemberDetails = {
        lastName: "   ", // Use whitespace to trigger the trim validation
      };

      await expect(
        createMemberInvite(mockContext, {
          ...baseInviteData,
          memberDetails: invalidMemberDetails,
        })
      ).rejects.toThrow("Last name cannot be empty if provided");
    });

    it("should validate emergency phone is not empty if provided", async () => {
      const invalidMemberDetails = {
        emergencyPhone: "   ",
      };

      await expect(
        createMemberInvite(mockContext, {
          ...baseInviteData,
          memberDetails: invalidMemberDetails,
        })
      ).rejects.toThrow("Emergency phone cannot be empty if provided");
    });
  });
});
