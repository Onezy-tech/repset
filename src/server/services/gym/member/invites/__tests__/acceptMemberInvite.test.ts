import { describe, it, expect, beforeEach, vi, Mock } from "vitest";
import { acceptMemberInvite } from "../acceptMemberInvite";
import { InviteStatus, GymRole } from "@/types/types";
import { SubscriptionStatus } from "@prisma/client";
import {
  isTempClerkId,
  validateClerkIdFormat,
  validateClerkIdUpdate,
} from "@/lib/clerk-id-utils";
import { prisma } from "@/db";

// Mock dependencies
vi.mock("@/lib/clerk-id-utils");
vi.mock("@/db");

const mockIsTempClerkId = isTempClerkId as Mock;
const mockValidateClerkIdFormat = validateClerkIdFormat as Mock;
const mockValidateClerkIdUpdate = validateClerkIdUpdate as Mock;

vi.mock("@/db", () => ({
  prisma: {
    memberInvite: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    userRole: {
      upsert: vi.fn(),
    },
    gymSubscription: {
      update: vi.fn(),
      create: vi.fn(),
    },
    memberProfile: {
      upsert: vi.fn(),
      findUnique: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

describe("AcceptMemberInvite Service", () => {
  const mockPrisma = prisma as any;

  const baseAcceptData = {
    inviteId: "invite-123",
    clerkUserId: "user_real_clerk_id_123",
  };

  const mockGym = {
    id: "gym-123",
    name: "Test Gym",
  };

  const mockPreCreatedUser = {
    id: "user-123",
    clerkId: "temp_1234567890_abcdef123",
    email: "john@example.com",
    name: "John Doe",
    phone: "+1234567890",
  };

  const mockRealUser = {
    id: "user-456",
    clerkId: "user_real_clerk_id_123",
    email: "john@example.com",
    name: "John Doe",
    phone: "+1234567890",
  };

  const mockPrePopulatedInvite = {
    id: "invite-123",
    gymId: "gym-123",
    email: "john@example.com",
    role: GymRole.MEMBER,
    planId: "plan-123",
    inviteStatus: InviteStatus.PENDING,
    gym: mockGym,
    createdUser: mockPreCreatedUser,
    createdMemberProfile: { id: "profile-123", userId: "user-123" },
    createdSubscription: { id: "sub-123", status: SubscriptionStatus.ACTIVE },
    createdPayment: { id: "payment-123" },
  };

  const mockTraditionalInvite = {
    id: "invite-456",
    gymId: "gym-123",
    email: "john@example.com",
    role: GymRole.MEMBER,
    planId: "plan-123",
    phone: "+1234567890",
    inviteStatus: InviteStatus.PENDING,
    gym: mockGym,
    createdUser: null,
    createdMemberProfile: null,
    createdSubscription: null,
    createdPayment: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Setup default mocks
    mockValidateClerkIdFormat.mockReturnValue(true);
    mockIsTempClerkId.mockImplementation((id: string) =>
      id.startsWith("temp_")
    );
    mockValidateClerkIdUpdate.mockReturnValue({ isValid: true });
    mockPrisma.user.findMany.mockResolvedValue([]);
  });

  describe("Successful invite acceptance with Clerk ID update", () => {
    it("should successfully accept pre-populated invite and update Clerk ID", async () => {
      mockPrisma.memberInvite.findUnique.mockResolvedValue(
        mockPrePopulatedInvite
      );
      mockPrisma.user.findMany.mockResolvedValue([]);

      const mockUpdatedInvite = {
        ...mockPrePopulatedInvite,
        inviteStatus: InviteStatus.ACCEPTED,
      };

      mockPrisma.$transaction.mockImplementation(async (callback: any) => {
        const tx = {
          user: {
            update: vi
              .fn()
              .mockResolvedValue({
                ...mockPreCreatedUser,
                clerkId: baseAcceptData.clerkUserId,
              }),
          },
          userRole: {
            upsert: vi
              .fn()
              .mockResolvedValue({
                id: "role-123",
                userId: "user-123",
                gymId: "gym-123",
                role: GymRole.MEMBER,
              }),
          },
          gymSubscription: {
            update: vi
              .fn()
              .mockResolvedValue({
                id: "sub-123",
                status: SubscriptionStatus.ACTIVE,
              }),
          },
          memberInvite: {
            update: vi.fn().mockResolvedValue(mockUpdatedInvite),
          },
        };
        return await callback(tx);
      });

      const result = await acceptMemberInvite(baseAcceptData);

      expect(result).toEqual({
        gymName: "Test Gym",
        role: GymRole.MEMBER,
        redirectUrl: "/gym-123/member/me/dashboard",
        isPrePopulated: true,
        hasActiveSubscription: true,
      });

      expect(mockValidateClerkIdFormat).toHaveBeenCalledWith(
        baseAcceptData.clerkUserId
      );
      expect(mockIsTempClerkId).toHaveBeenCalledWith(
        baseAcceptData.clerkUserId
      );
      expect(mockValidateClerkIdUpdate).toHaveBeenCalledWith(
        mockPreCreatedUser.clerkId,
        baseAcceptData.clerkUserId,
        new Set()
      );
    });

    it("should successfully accept traditional invite", async () => {
      mockPrisma.memberInvite.findUnique.mockResolvedValue(
        mockTraditionalInvite
      );
      mockPrisma.user.findUnique.mockResolvedValue(mockRealUser);

      const mockUpdatedInvite = {
        ...mockTraditionalInvite,
        inviteStatus: InviteStatus.ACCEPTED,
      };

      mockPrisma.$transaction.mockImplementation(async (callback: any) => {
        const tx = {
          userRole: {
            upsert: vi
              .fn()
              .mockResolvedValue({
                id: "role-456",
                userId: "user-456",
                gymId: "gym-123",
                role: GymRole.MEMBER,
              }),
          },
          user: {
            update: vi.fn().mockResolvedValue(mockRealUser),
          },
          memberProfile: {
            upsert: vi
              .fn()
              .mockResolvedValue({ id: "profile-456", userId: "user-456" }),
            findUnique: vi.fn().mockResolvedValue({ id: "profile-456" }),
          },
          gymSubscription: {
            create: vi
              .fn()
              .mockResolvedValue({
                id: "sub-456",
                status: SubscriptionStatus.INACTIVE,
              }),
          },
          memberInvite: {
            update: vi.fn().mockResolvedValue(mockUpdatedInvite),
          },
        };
        return await callback(tx);
      });

      const result = await acceptMemberInvite({
        inviteId: "invite-456",
        clerkUserId: "user_real_clerk_id_123",
      });

      expect(result).toEqual({
        gymName: "Test Gym",
        role: GymRole.MEMBER,
        redirectUrl: "/gym-123/member/me/dashboard",
        isPrePopulated: false,
        hasActiveSubscription: false,
      });
    });

    it("should handle admin role redirect correctly", async () => {
      const adminInvite = {
        ...mockPrePopulatedInvite,
        role: GymRole.ADMIN,
      };

      mockPrisma.memberInvite.findUnique.mockResolvedValue(adminInvite);
      mockPrisma.user.findMany.mockResolvedValue([]);

      mockPrisma.$transaction.mockImplementation(async (callback: any) => {
        const tx = {
          user: {
            update: vi
              .fn()
              .mockResolvedValue({
                ...mockPreCreatedUser,
                clerkId: baseAcceptData.clerkUserId,
              }),
          },
          userRole: {
            upsert: vi
              .fn()
              .mockResolvedValue({ id: "role-123", role: GymRole.ADMIN }),
          },
          gymSubscription: {
            update: vi
              .fn()
              .mockResolvedValue({
                id: "sub-123",
                status: SubscriptionStatus.ACTIVE,
              }),
          },
          memberInvite: {
            update: vi
              .fn()
              .mockResolvedValue({
                ...adminInvite,
                inviteStatus: InviteStatus.ACCEPTED,
              }),
          },
        };
        return await callback(tx);
      });

      const result = await acceptMemberInvite(baseAcceptData);

      expect(result.redirectUrl).toBe("/gym-123/admin/dashboard");
      expect(result.role).toBe(GymRole.ADMIN);
    });

    it("should handle staff role redirect correctly", async () => {
      const staffInvite = {
        ...mockPrePopulatedInvite,
        role: GymRole.STAFF,
      };

      mockPrisma.memberInvite.findUnique.mockResolvedValue(staffInvite);
      mockPrisma.user.findMany.mockResolvedValue([]);

      mockPrisma.$transaction.mockImplementation(async (callback: any) => {
        const tx = {
          user: {
            update: vi
              .fn()
              .mockResolvedValue({
                ...mockPreCreatedUser,
                clerkId: baseAcceptData.clerkUserId,
              }),
          },
          userRole: {
            upsert: vi
              .fn()
              .mockResolvedValue({ id: "role-123", role: GymRole.STAFF }),
          },
          gymSubscription: {
            update: vi
              .fn()
              .mockResolvedValue({
                id: "sub-123",
                status: SubscriptionStatus.ACTIVE,
              }),
          },
          memberInvite: {
            update: vi
              .fn()
              .mockResolvedValue({
                ...staffInvite,
                inviteStatus: InviteStatus.ACCEPTED,
              }),
          },
        };
        return await callback(tx);
      });

      const result = await acceptMemberInvite(baseAcceptData);

      expect(result.redirectUrl).toBe("/gym-123/staff/dashboard");
      expect(result.role).toBe(GymRole.STAFF);
    });
  });

  describe("Error scenarios", () => {
    describe("Expired invite", () => {
      it("should throw error when invite not found", async () => {
        mockPrisma.memberInvite.findUnique.mockResolvedValue(null);

        await expect(acceptMemberInvite(baseAcceptData)).rejects.toThrow(
          "Invitation not found or has expired"
        );
      });

      it("should throw error when invite already processed", async () => {
        const processedInvite = {
          ...mockPrePopulatedInvite,
          inviteStatus: InviteStatus.ACCEPTED,
        };

        mockPrisma.memberInvite.findUnique.mockResolvedValue(processedInvite);

        await expect(acceptMemberInvite(baseAcceptData)).rejects.toThrow(
          "This invitation has already been processed"
        );
      });
    });

    describe("Email mismatch", () => {
      it("should throw error when pre-populated invite email does not match user email", async () => {
        const mismatchedInvite = {
          ...mockPrePopulatedInvite,
          createdUser: {
            ...mockPreCreatedUser,
            email: "different@example.com",
          },
        };

        mockPrisma.memberInvite.findUnique.mockResolvedValue(mismatchedInvite);

        await expect(acceptMemberInvite(baseAcceptData)).rejects.toThrow(
          "Data integrity error: invite email doesn't match pre-created user"
        );
      });

      it("should throw error when traditional invite email does not match authenticated user email", async () => {
        const mismatchedUser = {
          ...mockRealUser,
          email: "different@example.com",
        };

        mockPrisma.memberInvite.findUnique.mockResolvedValue(
          mockTraditionalInvite
        );
        mockPrisma.user.findUnique.mockResolvedValue(mismatchedUser);

        await expect(
          acceptMemberInvite({
            inviteId: "invite-456",
            clerkUserId: "user_real_clerk_id_123",
          })
        ).rejects.toThrow(
          "This invitation was sent to a different email address"
        );
      });
    });

    describe("Clerk ID conflict", () => {
      it("should throw error when Clerk ID format is invalid", async () => {
        mockValidateClerkIdFormat.mockReturnValue(false);

        await expect(
          acceptMemberInvite({
            ...baseAcceptData,
            clerkUserId: "invalid_format",
          })
        ).rejects.toThrow("Invalid Clerk ID format");
      });

      it("should throw error when trying to accept with temporary Clerk ID", async () => {
        mockIsTempClerkId.mockReturnValue(true);

        await expect(
          acceptMemberInvite({
            ...baseAcceptData,
            clerkUserId: "temp_123_abc",
          })
        ).rejects.toThrow("Cannot accept invite with temporary Clerk ID");
      });

      it("should throw error when Clerk ID update validation fails", async () => {
        mockPrisma.memberInvite.findUnique.mockResolvedValue(
          mockPrePopulatedInvite
        );
        mockValidateClerkIdUpdate.mockReturnValue({
          isValid: false,
          error: "Clerk ID already exists",
        });

        await expect(acceptMemberInvite(baseAcceptData)).rejects.toThrow(
          "Clerk ID update validation failed: Clerk ID already exists"
        );
      });

      it("should throw error when Clerk ID is already in use for traditional invite", async () => {
        const existingUser = {
          id: "different-user-123",
          clerkId: "user_real_clerk_id_123",
          email: "existing@example.com",
        };

        mockPrisma.memberInvite.findUnique.mockResolvedValue(
          mockTraditionalInvite
        );
        mockPrisma.user.findUnique
          .mockResolvedValueOnce(mockRealUser) // First call for finding authenticated user
          .mockResolvedValueOnce(existingUser); // Second call for checking Clerk ID conflict

        await expect(
          acceptMemberInvite({
            inviteId: "invite-456",
            clerkUserId: "user_real_clerk_id_123",
          })
        ).rejects.toThrow(
          "This Clerk ID is already associated with another user account"
        );
      });
    });

    describe("Pre-populated invite validation errors", () => {
      it("should throw error when pre-populated invite has no created user", async () => {
        const invalidPrePopulatedInvite = {
          ...mockPrePopulatedInvite,
          createdUser: null,
        };

        mockPrisma.memberInvite.findUnique.mockResolvedValue(
          invalidPrePopulatedInvite
        );
        // Mock user not found for traditional flow
        mockPrisma.user.findUnique.mockResolvedValue(null);

        await expect(acceptMemberInvite(baseAcceptData)).rejects.toThrow(
          "User profile not found"
        );
      });

      it("should throw error when pre-created user does not have temporary Clerk ID", async () => {
        const invalidPrePopulatedInvite = {
          ...mockPrePopulatedInvite,
          createdUser: {
            ...mockPreCreatedUser,
            clerkId: "user_real_id_already", // Not a temp ID
          },
        };

        mockPrisma.memberInvite.findUnique.mockResolvedValue(
          invalidPrePopulatedInvite
        );
        mockIsTempClerkId.mockReturnValue(false);

        await expect(acceptMemberInvite(baseAcceptData)).rejects.toThrow(
          "Invalid pre-populated invite: user record not found or already linked"
        );
      });
    });

    describe("Traditional invite validation errors", () => {
      it("should throw error when authenticated user profile not found", async () => {
        mockPrisma.memberInvite.findUnique.mockResolvedValue(
          mockTraditionalInvite
        );
        mockPrisma.user.findUnique.mockResolvedValue(null);

        await expect(
          acceptMemberInvite({
            inviteId: "invite-456",
            clerkUserId: "user_real_clerk_id_123",
          })
        ).rejects.toThrow("User profile not found");
      });
    });
  });

  describe("Access granting with pre-created subscription", () => {
    it("should ensure gym subscription is activated for pre-populated invite", async () => {
      mockPrisma.memberInvite.findUnique.mockResolvedValue(
        mockPrePopulatedInvite
      );
      mockPrisma.user.findMany.mockResolvedValue([]);

      const mockUpdatedSubscription = {
        id: "sub-123",
        status: SubscriptionStatus.ACTIVE,
      };

      mockPrisma.$transaction.mockImplementation(async (callback: any) => {
        const tx = {
          user: {
            update: vi
              .fn()
              .mockResolvedValue({
                ...mockPreCreatedUser,
                clerkId: baseAcceptData.clerkUserId,
              }),
          },
          userRole: {
            upsert: vi
              .fn()
              .mockResolvedValue({
                id: "role-123",
                userId: "user-123",
                gymId: "gym-123",
                role: GymRole.MEMBER,
              }),
          },
          gymSubscription: {
            update: vi.fn().mockResolvedValue(mockUpdatedSubscription),
          },
          memberInvite: {
            update: vi
              .fn()
              .mockResolvedValue({
                ...mockPrePopulatedInvite,
                inviteStatus: InviteStatus.ACCEPTED,
              }),
          },
        };
        return await callback(tx);
      });

      const result = await acceptMemberInvite(baseAcceptData);

      expect(result.hasActiveSubscription).toBe(true);
    });

    it("should throw error when subscription activation fails", async () => {
      mockPrisma.memberInvite.findUnique.mockResolvedValue(
        mockPrePopulatedInvite
      );
      mockPrisma.user.findMany.mockResolvedValue([]);

      mockPrisma.$transaction.mockImplementation(async (callback: any) => {
        const tx = {
          user: {
            update: vi
              .fn()
              .mockResolvedValue({
                ...mockPreCreatedUser,
                clerkId: baseAcceptData.clerkUserId,
              }),
          },
          userRole: {
            upsert: vi.fn().mockResolvedValue({ id: "role-123" }),
          },
          gymSubscription: {
            update: vi
              .fn()
              .mockResolvedValue({
                id: "sub-123",
                status: SubscriptionStatus.INACTIVE,
              }), // Failed to activate
          },
          memberInvite: {
            update: vi.fn(),
          },
        };
        return await callback(tx);
      });

      await expect(acceptMemberInvite(baseAcceptData)).rejects.toThrow(
        "Failed to activate gym subscription"
      );
    });

    it("should throw error when user role configuration fails", async () => {
      mockPrisma.memberInvite.findUnique.mockResolvedValue(
        mockPrePopulatedInvite
      );
      mockPrisma.user.findMany.mockResolvedValue([]);

      mockPrisma.$transaction.mockImplementation(async (callback: any) => {
        const tx = {
          user: {
            update: vi
              .fn()
              .mockResolvedValue({
                ...mockPreCreatedUser,
                clerkId: baseAcceptData.clerkUserId,
              }),
          },
          userRole: {
            upsert: vi.fn().mockResolvedValue(null), // Failed to create/update role
          },
          gymSubscription: {
            update: vi
              .fn()
              .mockResolvedValue({
                id: "sub-123",
                status: SubscriptionStatus.ACTIVE,
              }),
          },
          memberInvite: {
            update: vi.fn(),
          },
        };
        return await callback(tx);
      });

      await expect(acceptMemberInvite(baseAcceptData)).rejects.toThrow(
        "Failed to configure user role for gym access"
      );
    });

    it("should throw error when invite status update fails", async () => {
      mockPrisma.memberInvite.findUnique.mockResolvedValue(
        mockPrePopulatedInvite
      );
      mockPrisma.user.findMany.mockResolvedValue([]);

      mockPrisma.$transaction.mockImplementation(async (callback: any) => {
        const tx = {
          user: {
            update: vi
              .fn()
              .mockResolvedValue({
                ...mockPreCreatedUser,
                clerkId: baseAcceptData.clerkUserId,
              }),
          },
          userRole: {
            upsert: vi.fn().mockResolvedValue({ id: "role-123" }),
          },
          gymSubscription: {
            update: vi
              .fn()
              .mockResolvedValue({
                id: "sub-123",
                status: SubscriptionStatus.ACTIVE,
              }),
          },
          memberInvite: {
            update: vi
              .fn()
              .mockResolvedValue({
                ...mockPrePopulatedInvite,
                inviteStatus: InviteStatus.PENDING,
              }), // Failed to update status
          },
        };
        return await callback(tx);
      });

      await expect(acceptMemberInvite(baseAcceptData)).rejects.toThrow(
        "Failed to update invite status to ACCEPTED"
      );
    });
  });

  describe("Traditional invite flow", () => {
    it("should create subscription with INACTIVE status for traditional invite", async () => {
      const traditionalInviteWithPlan = {
        ...mockTraditionalInvite,
        planId: "plan-123",
      };

      mockPrisma.memberInvite.findUnique.mockResolvedValue(
        traditionalInviteWithPlan
      );
      mockPrisma.user.findUnique.mockResolvedValue(mockRealUser);

      mockPrisma.$transaction.mockImplementation(async (callback: any) => {
        const tx = {
          userRole: {
            upsert: vi.fn().mockResolvedValue({ id: "role-456" }),
          },
          user: {
            update: vi.fn().mockResolvedValue(mockRealUser),
          },
          memberProfile: {
            upsert: vi
              .fn()
              .mockResolvedValue({ id: "profile-456", userId: "user-456" }),
            findUnique: vi.fn().mockResolvedValue({ id: "profile-456" }),
          },
          gymSubscription: {
            create: vi
              .fn()
              .mockResolvedValue({
                id: "sub-456",
                status: SubscriptionStatus.INACTIVE,
              }),
          },
          memberInvite: {
            update: vi
              .fn()
              .mockResolvedValue({
                ...traditionalInviteWithPlan,
                inviteStatus: InviteStatus.ACCEPTED,
              }),
          },
        };
        return await callback(tx);
      });

      const result = await acceptMemberInvite({
        inviteId: "invite-456",
        clerkUserId: "user_real_clerk_id_123",
      });

      expect(result.hasActiveSubscription).toBe(false);
    });

    it("should update user phone number if provided in invite", async () => {
      const inviteWithPhone = {
        ...mockTraditionalInvite,
        phone: "+1987654321",
      };

      mockPrisma.memberInvite.findUnique.mockResolvedValue(inviteWithPhone);
      mockPrisma.user.findUnique.mockResolvedValue(mockRealUser);

      const mockUserUpdate = vi
        .fn()
        .mockResolvedValue({ ...mockRealUser, phone: "+1987654321" });

      mockPrisma.$transaction.mockImplementation(async (callback: any) => {
        const tx = {
          userRole: {
            upsert: vi.fn().mockResolvedValue({ id: "role-456" }),
          },
          user: {
            update: mockUserUpdate,
          },
          memberProfile: {
            upsert: vi.fn().mockResolvedValue({ id: "profile-456" }),
            findUnique: vi.fn().mockResolvedValue({ id: "profile-456" }),
          },
          gymSubscription: {
            create: vi.fn().mockResolvedValue({ id: "sub-456" }),
          },
          memberInvite: {
            update: vi
              .fn()
              .mockResolvedValue({
                ...inviteWithPhone,
                inviteStatus: InviteStatus.ACCEPTED,
              }),
          },
        };
        return await callback(tx);
      });

      await acceptMemberInvite({
        inviteId: "invite-456",
        clerkUserId: "user_real_clerk_id_123",
      });

      expect(mockUserUpdate).toHaveBeenCalledWith({
        where: { id: "user-456" },
        data: { phone: "+1987654321" },
      });
    });

    it("should skip subscription creation when no plan specified", async () => {
      const inviteWithoutPlan = {
        ...mockTraditionalInvite,
        planId: null,
      };

      mockPrisma.memberInvite.findUnique.mockResolvedValue(inviteWithoutPlan);
      mockPrisma.user.findUnique.mockResolvedValue(mockRealUser);

      const mockSubscriptionCreate = vi.fn();

      mockPrisma.$transaction.mockImplementation(async (callback: any) => {
        const tx = {
          userRole: {
            upsert: vi.fn().mockResolvedValue({ id: "role-456" }),
          },
          user: {
            update: vi.fn().mockResolvedValue(mockRealUser),
          },
          memberProfile: {
            upsert: vi.fn().mockResolvedValue({ id: "profile-456" }),
          },
          gymSubscription: {
            create: mockSubscriptionCreate,
          },
          memberInvite: {
            update: vi
              .fn()
              .mockResolvedValue({
                ...inviteWithoutPlan,
                inviteStatus: InviteStatus.ACCEPTED,
              }),
          },
        };
        return await callback(tx);
      });

      await acceptMemberInvite({
        inviteId: "invite-456",
        clerkUserId: "user_real_clerk_id_123",
      });

      expect(mockSubscriptionCreate).not.toHaveBeenCalled();
    });
  });
});
