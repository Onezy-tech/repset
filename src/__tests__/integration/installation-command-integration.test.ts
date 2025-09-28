import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { TRPCError } from '@trpc/server';

// Mock environment variables
vi.mock('process', () => ({
  env: {
    INSTALLATION_COMMAND_SIGNING_SECRET: 'test-secret-key-for-testing-only',
    NEXTAUTH_URL: 'https://test.repset.com',
    NODE_ENV: 'test'
  }
}));

// Mock Prisma
const mockPrisma = {
  user: {
    findUnique: vi.fn()
  },
  gym: {
    findFirst: vi.fn(),
    update: vi.fn()
  },
  installationCommand: {
    findFirst: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
    update: vi.fn()
  },
  installationLog: {
    create: vi.fn()
  },
  bridgeDeployment: {
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn()
  }
};

vi.mock('@/db', () => ({
  prisma: mockPrisma
}));

// Mock logger
vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn()
  }
}));

// Import the router after mocks are set up
import { bridgeManagementRouter } from '../../server/api/routers/bridge-management';

describe('Installation Command Integration Tests', () => {
  const mockContext = {
    auth: {
      userId: 'clerk_user123'
    }
  };

  const mockUser = {
    id: 'user_internal123'
  };

  const mockGym = {
    id: 'gym123',
    name: 'Test Gym',
    pairCode: 'ABCD1234'
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-01-15T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('generateInstallationCommand', () => {
    it('should generate installation command successfully', async () => {
      // Setup mocks
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.gym.findFirst.mockResolvedValue(mockGym);
      mockPrisma.installationCommand.updateMany.mockResolvedValue({ count: 0 });
      mockPrisma.installationCommand.create.mockResolvedValue({
        id: 'cmd123',
        gymId: 'gym123',
        pairCode: 'ABCD1234',
        signature: 'test-signature',
        nonce: 'test-nonce',
        expiresAt: new Date('2024-01-16T12:00:00Z'),
        status: 'ACTIVE'
      });

      const caller = bridgeManagementRouter.createCaller(mockContext);
      const result = await caller.generateInstallationCommand({
        gymId: 'gym123',
        options: {
          autoStart: true,
          enableTelemetry: true,
          enableAutoUpdates: true
        }
      });

      expect(result.success).toBe(true);
      expect(result.command).toBeDefined();
      expect(result.command.powershellCommand).toContain('RepSet Bridge Automated Installation Command');
      expect(result.command.pairCode).toBe('ABCD1234');
      expect(result.command.gymId).toBe('gym123');

      // Verify database calls
      expect(mockPrisma.installationCommand.updateMany).toHaveBeenCalledWith({
        where: { gymId: 'gym123', status: 'ACTIVE' },
        data: { status: 'REVOKED', updatedAt: expect.any(Date) }
      });

      expect(mockPrisma.installationCommand.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          gymId: 'gym123',
          pairCode: 'ABCD1234',
          status: 'ACTIVE'
        })
      });
    });

    it('should create pair code if gym does not have one', async () => {
      const gymWithoutPairCode = { ...mockGym, pairCode: null };
      
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.gym.findFirst.mockResolvedValue(gymWithoutPairCode);
      mockPrisma.gym.update.mockResolvedValue({ ...gymWithoutPairCode, pairCode: 'NEW12345' });
      mockPrisma.installationCommand.updateMany.mockResolvedValue({ count: 0 });
      mockPrisma.installationCommand.create.mockResolvedValue({
        id: 'cmd123',
        gymId: 'gym123',
        pairCode: 'NEW12345',
        signature: 'test-signature',
        nonce: 'test-nonce',
        expiresAt: new Date('2024-01-16T12:00:00Z'),
        status: 'ACTIVE'
      });

      const caller = bridgeManagementRouter.createCaller(mockContext);
      const result = await caller.generateInstallationCommand({
        gymId: 'gym123'
      });

      expect(result.success).toBe(true);
      expect(mockPrisma.gym.update).toHaveBeenCalledWith({
        where: { id: 'gym123' },
        data: { pairCode: expect.stringMatching(/^[A-F0-9]{8}$/) }
      });
    });

    it('should reject unauthorized users', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const caller = bridgeManagementRouter.createCaller(mockContext);
      
      await expect(caller.generateInstallationCommand({
        gymId: 'gym123'
      })).rejects.toThrow(TRPCError);
    });

    it('should reject users without gym access', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.gym.findFirst.mockResolvedValue(null);

      const caller = bridgeManagementRouter.createCaller(mockContext);
      
      await expect(caller.generateInstallationCommand({
        gymId: 'gym123'
      })).rejects.toThrow(TRPCError);
    });
  });

  describe('validateInstallationCommand', () => {
    it('should validate and use installation command successfully', async () => {
      const mockInstallationCommand = {
        id: 'cmd123',
        gymId: 'gym123',
        pairCode: 'ABCD1234',
        platformEndpoint: 'https://test.repset.com',
        signature: 'valid-signature',
        nonce: 'test-nonce',
        expiresAt: new Date('2024-01-16T12:00:00Z'),
        status: 'ACTIVE',
        gym: mockGym
      };

      mockPrisma.installationCommand.findFirst.mockResolvedValue(mockInstallationCommand);
      mockPrisma.installationCommand.update.mockResolvedValue({
        ...mockInstallationCommand,
        status: 'USED'
      });
      mockPrisma.bridgeDeployment.findFirst.mockResolvedValue(null);
      mockPrisma.bridgeDeployment.create.mockResolvedValue({
        id: 'deployment123',
        gymId: 'gym123',
        deviceId: 'device123',
        deviceKey: 'key123',
        pairCode: 'ABCD1234'
      });

      // Mock the signature validation by importing the utils
      const { generateInstallationCommandSignature } = await import('../../lib/installation-command-utils');
      const validSignature = generateInstallationCommandSignature({
        gymId: 'gym123',
        pairCode: 'ABCD1234',
        platformEndpoint: 'https://test.repset.com',
        nonce: 'test-nonce',
        expiresAt: new Date('2024-01-16T12:00:00Z')
      });

      const caller = bridgeManagementRouter.createCaller({});
      const result = await caller.validateInstallationCommand({
        pairCode: 'ABCD1234',
        signature: validSignature,
        nonce: 'test-nonce',
        gymId: 'gym123',
        expiresAt: '2024-01-16T12:00:00Z',
        platformEndpoint: 'https://test.repset.com',
        ipAddress: '192.168.1.100',
        userAgent: 'PowerShell/7.0'
      });

      expect(result.success).toBe(true);
      expect(result.bridgeConfig).toBeDefined();
      expect(result.bridgeConfig.gymId).toBe('gym123');
      expect(result.bridgeConfig.gymName).toBe('Test Gym');
      expect(result.bridgeConfig.pairCode).toBe('ABCD1234');

      // Verify command was marked as used
      expect(mockPrisma.installationCommand.update).toHaveBeenCalledWith({
        where: { id: 'cmd123' },
        data: {
          status: 'USED',
          usedAt: expect.any(Date),
          ipAddress: '192.168.1.100',
          userAgent: 'PowerShell/7.0'
        }
      });
    });

    it('should reject expired commands', async () => {
      const caller = bridgeManagementRouter.createCaller({});
      
      await expect(caller.validateInstallationCommand({
        pairCode: 'ABCD1234',
        signature: 'test-signature',
        nonce: 'test-nonce',
        gymId: 'gym123',
        expiresAt: '2024-01-14T12:00:00Z', // Expired
        platformEndpoint: 'https://test.repset.com'
      })).rejects.toThrow(TRPCError);
    });

    it('should reject commands not found in database', async () => {
      mockPrisma.installationCommand.findFirst.mockResolvedValue(null);

      const caller = bridgeManagementRouter.createCaller({});
      
      await expect(caller.validateInstallationCommand({
        pairCode: 'ABCD1234',
        signature: 'test-signature',
        nonce: 'test-nonce',
        gymId: 'gym123',
        expiresAt: '2024-01-16T12:00:00Z',
        platformEndpoint: 'https://test.repset.com'
      })).rejects.toThrow(TRPCError);
    });
  });

  describe('logInstallationProgress', () => {
    it('should log installation progress successfully', async () => {
      const mockInstallationCommand = {
        id: 'cmd123',
        gymId: 'gym123',
        nonce: 'test-nonce'
      };

      mockPrisma.installationCommand.findFirst.mockResolvedValue(mockInstallationCommand);
      mockPrisma.installationLog.create.mockResolvedValue({
        id: 'log123',
        installationCommandId: 'cmd123',
        gymId: 'gym123',
        step: 'VALIDATION',
        status: 'COMPLETED',
        message: 'Validation completed successfully'
      });

      const caller = bridgeManagementRouter.createCaller({});
      const result = await caller.logInstallationProgress({
        nonce: 'test-nonce',
        step: 'VALIDATION',
        status: 'COMPLETED',
        message: 'Validation completed successfully',
        systemInfo: {
          os: 'Windows 11',
          powershellVersion: '7.0',
          architecture: 'x64'
        }
      });

      expect(result.success).toBe(true);
      expect(mockPrisma.installationLog.create).toHaveBeenCalledWith({
        data: {
          installationCommandId: 'cmd123',
          gymId: 'gym123',
          step: 'VALIDATION',
          status: 'COMPLETED',
          message: 'Validation completed successfully',
          errorDetails: undefined,
          systemInfo: {
            os: 'Windows 11',
            powershellVersion: '7.0',
            architecture: 'x64'
          }
        }
      });
    });

    it('should reject logging for non-existent commands', async () => {
      mockPrisma.installationCommand.findFirst.mockResolvedValue(null);

      const caller = bridgeManagementRouter.createCaller({});
      
      await expect(caller.logInstallationProgress({
        nonce: 'invalid-nonce',
        step: 'VALIDATION',
        status: 'STARTED',
        message: 'Starting validation'
      })).rejects.toThrow(TRPCError);
    });
  });
});