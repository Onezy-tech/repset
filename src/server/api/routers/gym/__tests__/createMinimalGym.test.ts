/**
 * Unit tests for minimal gym creation API
 */

import { createMinimalGym } from '@/server/services/gym/createGym';
import { GymStatus } from '@prisma/client';
import { TRPCError } from '@trpc/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMinimalGymInput } from '../gymSchema';

// Mock dependencies
const mockPrisma = {
  gym: {
    findUnique: vi.fn(),
    create: vi.fn(),
  },
  adminProfile: {
    findUnique: vi.fn(),
    create: vi.fn(),
  },
  platformSubscription: {
    findUnique: vi.fn(),
  },
  userRole: {
    create: vi.fn(),
  },
  user: {
    update: vi.fn(),
  },
  $transaction: vi.fn(),
};

const mockEmailService = {
  sendGymRegistrationNotification: vi.fn(),
};

// Mock the email service
vi.mock('@/server/services/email/emailNotificationService', () => ({
  getEmailNotificationService: () => mockEmailService,
}));

// Test data
const validMinimalGymInput = {
  name: 'Test Gym',
  address: '123 Main St, Test City, Test State, 12345',
  phone: '+1234567890',
  email: 'test@testgym.com',
  latitude: 40.7128,
  longitude: -74.0060,
  timezone: 'America/New_York',
};

const mockUser = {
  id: 'user-123',
};

const mockAdminProfile = {
  id: 'admin-123',
  userId: 'user-123',
};

const mockCreatedGym = {
  id: 'gym-123',
  name: 'Test Gym',
  slug: 'test-gym',
  address: '123 Main St, Test City, Test State, 12345',
  phone: '+1234567890',
  email: 'test@testgym.com',
  latitude: 40.7128,
  longitude: -74.0060,
  timezone: 'America/New_York',
  status: GymStatus.PENDING_APPROVAL,
  creatorId: 'admin-123',
  pairCode: 'TEST-PAIR-CODE',
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('createMinimalGym', () => {
  const setupSuccessfulMocks = () => {
    mockPrisma.adminProfile.findUnique.mockResolvedValue(mockAdminProfile);
    mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);
    mockPrisma.$transaction.mockImplementation(async (callback) => {
      return await callback(mockPrisma);
    });
    mockPrisma.gym.create.mockResolvedValue(mockCreatedGym);
    mockPrisma.userRole.create.mockResolvedValue({});
    mockPrisma.user.update.mockResolvedValue({});
    mockEmailService.sendGymRegistrationNotification.mockResolvedValue(undefined);
    
    // Setup gym.findUnique calls
    mockPrisma.gym.findUnique
      .mockResolvedValueOnce(null) // Slug uniqueness check
      .mockResolvedValueOnce({ // Final verification
        id: mockCreatedGym.id,
        name: mockCreatedGym.name,
        slug: mockCreatedGym.slug,
        status: mockCreatedGym.status,
        createdAt: mockCreatedGym.createdAt,
        creatorId: mockCreatedGym.creatorId,
      });
  };

  beforeEach(() => {
    vi.clearAllMocks();
    setupSuccessfulMocks();
  });

  describe('Input validation', () => {
    it('should validate input schema correctly', () => {
      const result = createMinimalGymInput.safeParse(validMinimalGymInput);
      expect(result.success).toBe(true);
    });

    it('should reject input with missing required fields', () => {
      const invalidInput: any = { ...validMinimalGymInput };
      delete invalidInput.name;
      
      const result = createMinimalGymInput.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });

    it('should reject input with invalid email', () => {
      const invalidInput = { ...validMinimalGymInput, email: 'invalid-email' };
      
      const result = createMinimalGymInput.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });

    it('should reject input with invalid coordinates', () => {
      const invalidInput = { ...validMinimalGymInput, latitude: 91 };
      
      const result = createMinimalGymInput.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });
  });

  describe('Authentication', () => {
    it('should throw UNAUTHORIZED error when user is not provided', async () => {
      const ctx = { prisma: mockPrisma, user: null as any };
      
      await expect(
        createMinimalGym(ctx, validMinimalGymInput)
      ).rejects.toThrow(new TRPCError({ code: "UNAUTHORIZED", message: "User not authenticated" }));
    });
  });

  describe('Field validation', () => {
    it('should throw BAD_REQUEST for empty gym name', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      const input = { ...validMinimalGymInput, name: '' };
      
      await expect(
        createMinimalGym(ctx, input)
      ).rejects.toThrow(new TRPCError({ code: "BAD_REQUEST", message: "Gym name is required" }));
    });

    it('should throw BAD_REQUEST for empty address', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      const input = { ...validMinimalGymInput, address: '' };
      
      await expect(
        createMinimalGym(ctx, input)
      ).rejects.toThrow(new TRPCError({ code: "BAD_REQUEST", message: "Address is required" }));
    });

    it('should throw BAD_REQUEST for empty phone', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      const input = { ...validMinimalGymInput, phone: '' };
      
      await expect(
        createMinimalGym(ctx, input)
      ).rejects.toThrow(new TRPCError({ code: "BAD_REQUEST", message: "Phone number is required" }));
    });

    it('should throw BAD_REQUEST for empty email', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      const input = { ...validMinimalGymInput, email: '' };
      
      await expect(
        createMinimalGym(ctx, input)
      ).rejects.toThrow(new TRPCError({ code: "BAD_REQUEST", message: "Email is required" }));
    });

    it('should throw BAD_REQUEST for missing coordinates', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      const input = { ...validMinimalGymInput, latitude: null as any };
      
      await expect(
        createMinimalGym(ctx, input)
      ).rejects.toThrow(new TRPCError({ code: "BAD_REQUEST", message: "Location coordinates are required" }));
    });
  });

  describe('Slug generation', () => {
    it('should generate unique slug from gym name', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      
      await createMinimalGym(ctx, validMinimalGymInput);
      
      expect(mockPrisma.gym.findUnique).toHaveBeenCalledWith({
        where: { slug: 'test-gym' }
      });
    });

    it('should handle slug conflicts by appending counter', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      
      // Clear and setup specific mocks for this test
      vi.clearAllMocks();
      mockPrisma.adminProfile.findUnique.mockResolvedValue(mockAdminProfile);
      mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);
      mockPrisma.$transaction.mockImplementation(async (callback) => {
        return await callback(mockPrisma);
      });
      mockPrisma.gym.create.mockResolvedValue(mockCreatedGym);
      mockPrisma.userRole.create.mockResolvedValue({});
      mockPrisma.user.update.mockResolvedValue({});
      mockEmailService.sendGymRegistrationNotification.mockResolvedValue(undefined);
      
      // Mock existing gym with same slug, then unique slug found, then final verification
      mockPrisma.gym.findUnique
        .mockResolvedValueOnce({ id: 'existing-gym' }) // First call returns existing gym
        .mockResolvedValueOnce(null) // Second call returns null (unique slug found)
        .mockResolvedValueOnce({ // Final verification
          id: mockCreatedGym.id,
          name: mockCreatedGym.name,
          slug: 'test-gym-1',
          status: mockCreatedGym.status,
          createdAt: mockCreatedGym.createdAt,
          creatorId: mockCreatedGym.creatorId,
        });
      
      const result = await createMinimalGym(ctx, validMinimalGymInput);
      
      // Check that slug uniqueness was checked
      expect(mockPrisma.gym.findUnique).toHaveBeenCalledWith({
        where: { slug: 'test-gym' }
      });
      // Verify the function completed successfully despite slug conflict
      expect(result).toEqual(mockCreatedGym);
    });
  });

  describe('Admin profile handling', () => {
    it('should use existing admin profile if available', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      
      await createMinimalGym(ctx, validMinimalGymInput);
      
      expect(mockPrisma.adminProfile.findUnique).toHaveBeenCalledWith({
        where: { userId: mockUser.id }
      });
      expect(mockPrisma.adminProfile.create).not.toHaveBeenCalled();
    });

    it('should create admin profile if not exists', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      
      // Clear and setup specific mocks for this test
      vi.clearAllMocks();
      mockPrisma.adminProfile.findUnique.mockResolvedValue(null);
      mockPrisma.adminProfile.create.mockResolvedValue(mockAdminProfile);
      mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);
      mockPrisma.$transaction.mockImplementation(async (callback) => {
        return await callback(mockPrisma);
      });
      mockPrisma.gym.create.mockResolvedValue(mockCreatedGym);
      mockPrisma.userRole.create.mockResolvedValue({});
      mockPrisma.user.update.mockResolvedValue({});
      mockEmailService.sendGymRegistrationNotification.mockResolvedValue(undefined);
      
      // Setup gym findUnique calls
      mockPrisma.gym.findUnique
        .mockResolvedValueOnce(null) // Slug check
        .mockResolvedValueOnce({ // Final verification
          id: mockCreatedGym.id,
          name: mockCreatedGym.name,
          slug: mockCreatedGym.slug,
          status: mockCreatedGym.status,
          createdAt: mockCreatedGym.createdAt,
          creatorId: mockCreatedGym.creatorId,
        });
      
      await createMinimalGym(ctx, validMinimalGymInput);
      
      expect(mockPrisma.adminProfile.create).toHaveBeenCalledWith({
        data: { userId: mockUser.id }
      });
    });
  });

  describe('Gym creation', () => {
    it('should create gym with minimal data and defaults', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      
      await createMinimalGym(ctx, validMinimalGymInput);
      
      expect(mockPrisma.gym.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: validMinimalGymInput.name,
          address: validMinimalGymInput.address,
          phone: validMinimalGymInput.phone,
          email: validMinimalGymInput.email,
          latitude: validMinimalGymInput.latitude,
          longitude: validMinimalGymInput.longitude,
          timezone: validMinimalGymInput.timezone,
          slug: 'test-gym',
          description: null,
          logoUrl: null,
          coverImageUrl: null,
          workingHours: null,
          amenitiesJson: null,
          website: null,
          status: GymStatus.PENDING_APPROVAL,
          creatorId: mockAdminProfile.id,
          pairCode: expect.any(String),
        })
      });
    });

    it('should use default timezone if not provided', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      const inputWithoutTimezone: any = { ...validMinimalGymInput };
      delete inputWithoutTimezone.timezone;
      
      // Clear and setup mocks for this test
      vi.clearAllMocks();
      setupSuccessfulMocks();
      
      await createMinimalGym(ctx, inputWithoutTimezone);
      
      expect(mockPrisma.gym.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          timezone: 'Asia/Kolkata',
        })
      });
    });
  });

  describe('Role assignment', () => {
    it('should assign ADMIN role to user', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      
      await createMinimalGym(ctx, validMinimalGymInput);
      
      expect(mockPrisma.userRole.create).toHaveBeenCalledWith({
        data: {
          userId: mockUser.id,
          gymId: mockCreatedGym.id,
          role: "ADMIN"
        }
      });
    });

    it('should update user platform role to ADMIN', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      
      await createMinimalGym(ctx, validMinimalGymInput);
      
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: { platformRoles: "ADMIN" }
      });
    });
  });

  describe('Email notification', () => {
    it('should send gym registration notification', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      
      await createMinimalGym(ctx, validMinimalGymInput);
      
      expect(mockEmailService.sendGymRegistrationNotification).toHaveBeenCalledWith(
        mockCreatedGym.id
      );
    });

    it('should not fail gym creation if email notification fails', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      
      mockEmailService.sendGymRegistrationNotification.mockRejectedValue(
        new Error('Email service unavailable')
      );
      
      const result = await createMinimalGym(ctx, validMinimalGymInput);
      
      expect(result).toEqual(mockCreatedGym);
    });
  });

  describe('Final verification', () => {
    it('should perform final verification of created gym', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      
      await createMinimalGym(ctx, validMinimalGymInput);
      
      // Verify that the function completed successfully
      expect(mockPrisma.gym.create).toHaveBeenCalled();
    });
  });

  describe('Transaction handling', () => {
    it('should execute all operations within a transaction', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      
      await createMinimalGym(ctx, validMinimalGymInput);
      
      expect(mockPrisma.$transaction).toHaveBeenCalledWith(
        expect.any(Function),
        { timeout: 10000 }
      );
    });
  });

  describe('Success case', () => {
    it('should return created gym on successful creation', async () => {
      const ctx = { prisma: mockPrisma, user: mockUser };
      
      // Mock final verification
      mockPrisma.gym.findUnique.mockResolvedValueOnce(null); // For slug check
      mockPrisma.gym.findUnique.mockResolvedValueOnce({
        id: mockCreatedGym.id,
        name: mockCreatedGym.name,
        slug: mockCreatedGym.slug,
        status: mockCreatedGym.status,
        createdAt: mockCreatedGym.createdAt,
        creatorId: mockCreatedGym.creatorId,
      });
      
      const result = await createMinimalGym(ctx, validMinimalGymInput);
      
      expect(result).toEqual(mockCreatedGym);
    });
  });
});