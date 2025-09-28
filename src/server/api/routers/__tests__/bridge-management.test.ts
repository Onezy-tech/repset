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
    findUnique: vi.fn(),
    update: vi.fn()
  },
  installationCommand: {
    findFirst: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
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
import { bridgeManagementRouter } from '../bridge-management';

describe('Bridge Management Router - Installation Command API', () => {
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
    pairCode: 'ABCD1234',
    creator: { userId: 'user_internal123' },
    admins: [],
    userRoles: []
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
    it('should generate installation command with default options', async () => {
      // Setup mocks
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.gym.findFirst.mockResolvedValue(mockGym);
      mockPrisma.installationCommand.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.installationCommand.create.mockResolvedValue({
        id: 'cmd123',
        gymId: 'gym123',
        pairCode: 'ABCD1234',
        platformEndpoint: 'https://test.repset.com',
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
      expect(result.command).toBeDefined();
      expect(result.command.id).toBe('cmd123');
      expect(result.command.powershellCommand).toContain('RepSet Bridge Automated Installation Command');
      expect(result.command.powershellCommand).toContain('ABCD1234');
      expect(result.command.pairCode).toBe('ABCD1234');
      expect(result.command.gymId).toBe('gym123');
      expect(result.message).toBe('Installation command generated successfully');

      // Verify existing commands were revoked
      expect(mockPrisma.installationCommand.updateMany).toHaveBeenCalledWith({
        where: { gymId: 'gym123', status: 'ACTIVE' },
        data: { status: 'REVOKED', updatedAt: expect.any(Date) }
      });

      // Verify new command was created
      expect(mockPrisma.installationCommand.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          gymId: 'gym123',
          pairCode: 'ABCD1234',
          platformEndpoint: 'https://test.repset.com',
          status: 'ACTIVE',
          signature: expect.any(String),
          nonce: expect.any(String),
          expiresAt: expect.any(Date)
        })
      });
    });

    it('should generate installation command with custom options', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.gym.findFirst.mockResolvedValue(mockGym);
      mockPrisma.installationCommand.updateMany.mockResolvedValue({ count: 0 });
      mockPrisma.installationCommand.create.mockResolvedValue({
        id: 'cmd123',
        gymId: 'gym123',
        pairCode: 'ABCD1234',
        platformEndpoint: 'https://test.repset.com',
        signature: 'test-signature',
        nonce: 'test-nonce',
        expiresAt: new Date('2024-01-16T12:00:00Z'),
        status: 'ACTIVE'
      });

      const caller = bridgeManagementRouter.createCaller(mockContext);
      const result = await caller.generateInstallationCommand({
        gymId: 'gym123',
        options: {
          autoStart: false,
          enableTelemetry: false,
          enableAutoUpdates: false
        }
      });

      expect(result.success).toBe(true);
      expect(result.command).toBeDefined();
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
        platformEndpoint: 'https://test.repset.com',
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
      expect(result.command.pairCode).toBe('NEW12345');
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
      })).rejects.toThrow('User not found in database');
    });

    it('should reject users without gym access', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.gym.findFirst.mockResolvedValue(null);

      const caller = bridgeManagementRouter.createCaller(mockContext);
      
      await expect(caller.generateInstallationCommand({
        gymId: 'gym123'
      })).rejects.toThrow('Access denied to this gym');
    });
  });

  describe('validateInstallationCommand', () => {
    const validParams = {
      pairCode: 'ABCD1234',
      signature: '',
      nonce: 'test-nonce',
      gymId: 'gym123',
      expiresAt: '2024-01-16T12:00:00Z',
      platformEndpoint: 'https://test.repset.com',
      ipAddress: '192.168.1.100',
      userAgent: 'PowerShell/7.0'
    };

    beforeEach(async () => {
      // Generate valid signature for tests
      const { generateInstallationCommandSignature } = await import('../../../lib/installation-command-utils');
      validParams.signature = generateInstallationCommandSignature({
        gymId: 'gym123',
        pairCode: 'ABCD1234',
        platformEndpoint: 'https://test.repset.com',
        nonce: 'test-nonce',
        expiresAt: new Date('2024-01-16T12:00:00Z')
      });
    });

    it('should validate and use installation command successfully', async () => {
      const mockInstallationCommand = {
        id: 'cmd123',
        gymId: 'gym123',
        pairCode: 'ABCD1234',
        platformEndpoint: 'https://test.repset.com',
        signature: validParams.signature,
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

      const caller = bridgeManagementRouter.createCaller({});
      const result = await caller.validateInstallationCommand(validParams);

      expect(result.success).toBe(true);
      expect(result.bridgeConfig).toBeDefined();
      expect(result.bridgeConfig.gymId).toBe('gym123');
      expect(result.bridgeConfig.gymName).toBe('Test Gym');
      expect(result.bridgeConfig.pairCode).toBe('ABCD1234');
      expect(result.bridgeConfig.deviceId).toBeDefined();
      expect(result.bridgeConfig.deviceKey).toBeDefined();
      expect(result.bridgeConfig.serverUrl).toBe('https://test.repset.com');
      expect(result.bridgeConfig.tier).toBe('normal');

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

    it('should update existing bridge deployment', async () => {
      const mockInstallationCommand = {
        id: 'cmd123',
        gymId: 'gym123',
        pairCode: 'ABCD1234',
        platformEndpoint: 'https://test.repset.com',
        signature: validParams.signature,
        nonce: 'test-nonce',
        expiresAt: new Date('2024-01-16T12:00:00Z'),
        status: 'ACTIVE',
        gym: mockGym
      };

      const existingDeployment = {
        id: 'existing123',
        gymId: 'gym123',
        deviceId: 'old-device',
        deviceKey: 'old-key'
      };

      mockPrisma.installationCommand.findFirst.mockResolvedValue(mockInstallationCommand);
      mockPrisma.installationCommand.update.mockResolvedValue({
        ...mockInstallationCommand,
        status: 'USED'
      });
      mockPrisma.bridgeDeployment.findFirst.mockResolvedValue(existingDeployment);
      mockPrisma.bridgeDeployment.update.mockResolvedValue({
        ...existingDeployment,
        deviceId: 'new-device',
        deviceKey: 'new-key'
      });

      const caller = bridgeManagementRouter.createCaller({});
      const result = await caller.validateInstallationCommand(validParams);

      expect(result.success).toBe(true);
      expect(mockPrisma.bridgeDeployment.update).toHaveBeenCalledWith({
        where: { id: 'existing123' },
        data: expect.objectContaining({
          deviceId: expect.any(String),
          deviceKey: expect.any(String),
          pairCode: 'ABCD1234',
          status: 'pending'
        })
      });
    });

    it('should reject expired commands', async () => {
      const expiredParams = {
        ...validParams,
        expiresAt: '2024-01-14T12:00:00Z' // Expired
      };

      const caller = bridgeManagementRouter.createCaller({});
      
      await expect(caller.validateInstallationCommand(expiredParams))
        .rejects.toThrow('Installation command has expired');
    });

    it('should reject invalid signatures', async () => {
      const invalidParams = {
        ...validParams,
        signature: 'invalid-signature'
      };

      const caller = bridgeManagementRouter.createCaller({});
      
      await expect(caller.validateInstallationCommand(invalidParams))
        .rejects.toThrow('Invalid signature');
    });

    it('should reject commands not found in database', async () => {
      mockPrisma.installationCommand.findFirst.mockResolvedValue(null);

      const caller = bridgeManagementRouter.createCaller({});
      
      await expect(caller.validateInstallationCommand(validParams))
        .rejects.toThrow('Installation command not found or already used');
    });

    it('should reject commands with mismatched database signature', async () => {
      const mockInstallationCommand = {
        id: 'cmd123',
        gymId: 'gym123',
        pairCode: 'ABCD1234',
        platformEndpoint: 'https://test.repset.com',
        signature: 'different-signature', // Different from validParams.signature
        nonce: 'test-nonce',
        expiresAt: new Date('2024-01-16T12:00:00Z'),
        status: 'ACTIVE',
        gym: mockGym
      };

      mockPrisma.installationCommand.findFirst.mockResolvedValue(mockInstallationCommand);

      const caller = bridgeManagementRouter.createCaller({});
      
      await expect(caller.validateInstallationCommand(validParams))
        .rejects.toThrow('Installation command validation failed');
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
      expect(result.message).toBe('Installation progress logged successfully');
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

    it('should log installation progress with error details', async () => {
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
        step: 'DOWNLOAD',
        status: 'FAILED',
        message: 'Download failed',
        errorDetails: 'Network timeout after 30 seconds'
      });

      const caller = bridgeManagementRouter.createCaller({});
      const result = await caller.logInstallationProgress({
        nonce: 'test-nonce',
        step: 'DOWNLOAD',
        status: 'FAILED',
        message: 'Download failed',
        errorDetails: 'Network timeout after 30 seconds'
      });

      expect(result.success).toBe(true);
      expect(mockPrisma.installationLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          step: 'DOWNLOAD',
          status: 'FAILED',
          message: 'Download failed',
          errorDetails: 'Network timeout after 30 seconds'
        })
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
      })).rejects.toThrow('Installation command not found');
    });

    it('should handle all installation steps', async () => {
      const mockInstallationCommand = {
        id: 'cmd123',
        gymId: 'gym123',
        nonce: 'test-nonce'
      };

      const steps = ['VALIDATION', 'PREREQUISITES', 'DOWNLOAD', 'INSTALLATION', 'CONFIGURATION', 'SERVICE_SETUP', 'CONNECTION_TEST'] as const;
      
      for (const step of steps) {
        mockPrisma.installationCommand.findFirst.mockResolvedValue(mockInstallationCommand);
        mockPrisma.installationLog.create.mockResolvedValue({
          id: `log_${step}`,
          installationCommandId: 'cmd123',
          gymId: 'gym123',
          step,
          status: 'COMPLETED',
          message: `${step} completed`
        });

        const caller = bridgeManagementRouter.createCaller({});
        const result = await caller.logInstallationProgress({
          nonce: 'test-nonce',
          step,
          status: 'COMPLETED',
          message: `${step} completed`
        });

        expect(result.success).toBe(true);
      }
    });
  });

  describe('getInstallationCommandStatus', () => {
    it('should get installation command status and logs', async () => {
      const mockCommands = [{
        id: 'cmd123',
        status: 'USED',
        createdAt: new Date('2024-01-15T10:00:00Z'),
        expiresAt: new Date('2024-01-16T10:00:00Z'),
        usedAt: new Date('2024-01-15T11:00:00Z'),
        ipAddress: '192.168.1.100',
        userAgent: 'PowerShell/7.0',
        logs: [{
          id: 'log123',
          step: 'VALIDATION',
          status: 'COMPLETED',
          message: 'Validation completed successfully',
          errorDetails: null,
          systemInfo: { os: 'Windows 11' },
          timestamp: new Date('2024-01-15T11:01:00Z')
        }]
      }];

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.gym.findFirst.mockResolvedValue(mockGym);
      mockPrisma.installationCommand.findMany.mockResolvedValue(mockCommands);

      const caller = bridgeManagementRouter.createCaller(mockContext);
      const result = await caller.getInstallationCommandStatus({
        gymId: 'gym123'
      });

      expect(result.commands).toHaveLength(1);
      expect(result.commands[0]).toEqual({
        id: 'cmd123',
        status: 'USED',
        createdAt: expect.any(Date),
        expiresAt: expect.any(Date),
        usedAt: expect.any(Date),
        ipAddress: '192.168.1.100',
        userAgent: 'PowerShell/7.0',
        logs: [{
          id: 'log123',
          step: 'VALIDATION',
          status: 'COMPLETED',
          message: 'Validation completed successfully',
          errorDetails: null,
          systemInfo: { os: 'Windows 11' },
          timestamp: expect.any(Date)
        }]
      });
    });

    it('should get specific command by ID', async () => {
      const mockCommand = {
        id: 'cmd123',
        status: 'ACTIVE',
        createdAt: new Date('2024-01-15T10:00:00Z'),
        expiresAt: new Date('2024-01-16T10:00:00Z'),
        usedAt: null,
        ipAddress: null,
        userAgent: null,
        logs: []
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.gym.findFirst.mockResolvedValue(mockGym);
      mockPrisma.installationCommand.findMany.mockResolvedValue([mockCommand]);

      const caller = bridgeManagementRouter.createCaller(mockContext);
      const result = await caller.getInstallationCommandStatus({
        gymId: 'gym123',
        commandId: 'cmd123'
      });

      expect(result.commands).toHaveLength(1);
      expect(result.commands[0].id).toBe('cmd123');
      expect(mockPrisma.installationCommand.findMany).toHaveBeenCalledWith({
        where: { gymId: 'gym123', id: 'cmd123' },
        include: { logs: { orderBy: { timestamp: 'desc' } } },
        orderBy: { createdAt: 'desc' },
        take: 1
      });
    });

    it('should reject unauthorized users', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const caller = bridgeManagementRouter.createCaller(mockContext);
      
      await expect(caller.getInstallationCommandStatus({
        gymId: 'gym123'
      })).rejects.toThrow('User not found in database');
    });

    it('should reject users without gym access', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.gym.findFirst.mockResolvedValue(null);

      const caller = bridgeManagementRouter.createCaller(mockContext);
      
      await expect(caller.getInstallationCommandStatus({
        gymId: 'gym123'
      })).rejects.toThrow('Access denied to this gym');
    });
  });

  describe('revokeInstallationCommand', () => {
    it('should revoke installation command successfully', async () => {
      const mockCommand = {
        id: 'cmd123',
        gym: {
          creator: { userId: 'user_internal123' },
          admins: [],
          userRoles: []
        }
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.installationCommand.findUnique.mockResolvedValue(mockCommand);
      mockPrisma.installationCommand.update.mockResolvedValue({
        ...mockCommand,
        status: 'REVOKED'
      });

      const caller = bridgeManagementRouter.createCaller(mockContext);
      const result = await caller.revokeInstallationCommand({
        commandId: 'cmd123'
      });

      expect(result.success).toBe(true);
      expect(result.message).toBe('Installation command revoked successfully');
      expect(mockPrisma.installationCommand.update).toHaveBeenCalledWith({
        where: { id: 'cmd123' },
        data: {
          status: 'REVOKED',
          updatedAt: expect.any(Date)
        }
      });
    });

    it('should reject unauthorized users', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const caller = bridgeManagementRouter.createCaller(mockContext);
      
      await expect(caller.revokeInstallationCommand({
        commandId: 'cmd123'
      })).rejects.toThrow('User not found in database');
    });

    it('should reject non-existent commands', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.installationCommand.findUnique.mockResolvedValue(null);

      const caller = bridgeManagementRouter.createCaller(mockContext);
      
      await expect(caller.revokeInstallationCommand({
        commandId: 'nonexistent'
      })).rejects.toThrow('Installation command not found');
    });

    it('should reject users without access to the command', async () => {
      const mockCommand = {
        id: 'cmd123',
        gym: {
          creator: { userId: 'different_user' },
          admins: [],
          userRoles: []
        }
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.installationCommand.findUnique.mockResolvedValue(mockCommand);

      const caller = bridgeManagementRouter.createCaller(mockContext);
      
      await expect(caller.revokeInstallationCommand({
        commandId: 'cmd123'
      })).rejects.toThrow('Access denied to this installation command');
    });

    it('should allow gym admins to revoke commands', async () => {
      const mockCommand = {
        id: 'cmd123',
        gym: {
          creator: { userId: 'different_user' },
          admins: [{ userId: 'user_internal123' }],
          userRoles: []
        }
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.installationCommand.findUnique.mockResolvedValue(mockCommand);
      mockPrisma.installationCommand.update.mockResolvedValue({
        ...mockCommand,
        status: 'REVOKED'
      });

      const caller = bridgeManagementRouter.createCaller(mockContext);
      const result = await caller.revokeInstallationCommand({
        commandId: 'cmd123'
      });

      expect(result.success).toBe(true);
    });

    it('should allow users with ADMIN role to revoke commands', async () => {
      const mockCommand = {
        id: 'cmd123',
        gym: {
          creator: { userId: 'different_user' },
          admins: [],
          userRoles: [{ role: 'ADMIN' }]
        }
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.installationCommand.findUnique.mockResolvedValue(mockCommand);
      mockPrisma.installationCommand.update.mockResolvedValue({
        ...mockCommand,
        status: 'REVOKED'
      });

      const caller = bridgeManagementRouter.createCaller(mockContext);
      const result = await caller.revokeInstallationCommand({
        commandId: 'cmd123'
      });

      expect(result.success).toBe(true);
    });
  });
});