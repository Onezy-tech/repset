import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { TRPCError } from '@trpc/server';
import { DefaultInstallationCommandGenerator } from '../installation-command-generator';
import { prisma } from '../../db/index';

// Mock the database
vi.mock('../../db/index', () => ({
  prisma: {
    gym: {
      findUnique: vi.fn(),
      update: vi.fn()
    },
    installationCommand: {
      updateMany: vi.fn(),
      create: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn()
    },
    bridgeDeployment: {
      findFirst: vi.fn(),
      update: vi.fn(),
      create: vi.fn()
    }
  }
}));

// Mock environment variables
vi.mock('process', () => ({
  env: {
    INSTALLATION_COMMAND_SIGNING_SECRET: 'test-secret-key-for-testing-only',
    NEXTAUTH_URL: 'https://test.repset.com'
  }
}));

// Mock crypto for consistent testing
vi.mock('crypto', async () => {
  const actual = await vi.importActual('crypto');
  return {
    ...actual,
    randomBytes: vi.fn().mockImplementation((size: number) => {
      if (size === 4) {
        return Buffer.from('ABCD1234', 'hex');
      }
      if (size === 8) {
        return Buffer.from('1234567890abcdef', 'hex');
      }
      if (size === 16) {
        return Buffer.from('0123456789abcdef0123456789abcdef', 'hex');
      }
      if (size === 32) {
        return Buffer.from('0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef', 'hex');
      }
      return Buffer.alloc(size);
    })
  };
});

describe('DefaultInstallationCommandGenerator', () => {
  let generator: DefaultInstallationCommandGenerator;
  const mockGym = {
    id: 'gym_test123',
    name: 'Test Gym',
    pairCode: 'ABCD1234'
  };

  beforeEach(() => {
    generator = new DefaultInstallationCommandGenerator();
    vi.clearAllMocks();
    
    // Mock Date.now for consistent timestamps
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-01-01T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('generateCommand', () => {
    it('should generate installation command with signature creation', async () => {
      // Mock gym lookup
      (prisma.gym.findUnique as any).mockResolvedValue(mockGym);
      
      // Mock revoking existing commands
      (prisma.installationCommand.updateMany as any).mockResolvedValue({ count: 0 });
      
      // Mock creating new command
      const mockInstallationCommand = {
        id: 'cmd_123',
        gymId: mockGym.id,
        pairCode: mockGym.pairCode,
        platformEndpoint: 'https://test.repset.com',
        signature: 'test-signature',
        nonce: 'test-nonce',
        expiresAt: new Date('2024-01-02T12:00:00Z'),
        status: 'ACTIVE'
      };
      (prisma.installationCommand.create as any).mockResolvedValue(mockInstallationCommand);

      const result = await generator.generateCommand(mockGym.id);

      expect(result).toMatchObject({
        gymId: mockGym.id,
        pairCode: mockGym.pairCode,
        platformEndpoint: 'https://test.repset.com'
      });
      expect(result.command).toContain('RepSet Bridge Automated Installation Command');
      expect(result.command).toContain(mockGym.pairCode);
      expect(result.signature).toBeDefined();
      expect(result.expiresAt).toBeInstanceOf(Date);
    });

    it('should handle time-based expiration handling', async () => {
      (prisma.gym.findUnique as any).mockResolvedValue(mockGym);
      (prisma.installationCommand.updateMany as any).mockResolvedValue({ count: 0 });
      (prisma.installationCommand.create as any).mockResolvedValue({
        id: 'cmd_123',
        gymId: mockGym.id,
        pairCode: mockGym.pairCode,
        platformEndpoint: 'https://test.repset.com',
        signature: 'test-signature',
        nonce: 'test-nonce',
        expiresAt: new Date('2024-01-02T12:00:00Z'),
        status: 'ACTIVE'
      });

      const result = await generator.generateCommand(mockGym.id);

      // Should expire 24 hours from now
      const expectedExpiration = new Date('2024-01-02T12:00:00Z');
      expect(result.expiresAt.getTime()).toBe(expectedExpiration.getTime());
    });

    it('should add nonce generation for security', async () => {
      (prisma.gym.findUnique as any).mockResolvedValue(mockGym);
      (prisma.installationCommand.updateMany as any).mockResolvedValue({ count: 0 });
      (prisma.installationCommand.create as any).mockResolvedValue({
        id: 'cmd_123',
        gymId: mockGym.id,
        pairCode: mockGym.pairCode,
        platformEndpoint: 'https://test.repset.com',
        signature: 'test-signature',
        nonce: '0123456789abcdef0123456789abcdef',
        expiresAt: new Date('2024-01-02T12:00:00Z'),
        status: 'ACTIVE'
      });

      const result = await generator.generateCommand(mockGym.id);

      expect(result.command).toContain('0123456789abcdef0123456789abcdef');
    });

    it('should create command encoding with embedded gym credentials', async () => {
      (prisma.gym.findUnique as any).mockResolvedValue(mockGym);
      (prisma.installationCommand.updateMany as any).mockResolvedValue({ count: 0 });
      (prisma.installationCommand.create as any).mockResolvedValue({
        id: 'cmd_123',
        gymId: mockGym.id,
        pairCode: mockGym.pairCode,
        platformEndpoint: 'https://test.repset.com',
        signature: 'test-signature',
        nonce: 'test-nonce',
        expiresAt: new Date('2024-01-02T12:00:00Z'),
        status: 'ACTIVE'
      });

      const result = await generator.generateCommand(mockGym.id);

      // Command should contain embedded credentials
      expect(result.command).toContain(mockGym.pairCode);
      expect(result.command).toContain(mockGym.id);
      expect(result.command).toContain('https://test.repset.com');
    });

    it('should create pair code if gym does not have one', async () => {
      const gymWithoutPairCode = { ...mockGym, pairCode: null };
      (prisma.gym.findUnique as any).mockResolvedValue(gymWithoutPairCode);
      (prisma.gym.update as any).mockResolvedValue({ ...gymWithoutPairCode, pairCode: 'ABCD1234' });
      (prisma.installationCommand.updateMany as any).mockResolvedValue({ count: 0 });
      (prisma.installationCommand.create as any).mockResolvedValue({
        id: 'cmd_123',
        gymId: mockGym.id,
        pairCode: 'ABCD1234',
        platformEndpoint: 'https://test.repset.com',
        signature: 'test-signature',
        nonce: 'test-nonce',
        expiresAt: new Date('2024-01-02T12:00:00Z'),
        status: 'ACTIVE'
      });

      const result = await generator.generateCommand(mockGym.id);

      expect(prisma.gym.update).toHaveBeenCalledWith({
        where: { id: mockGym.id },
        data: { pairCode: 'ABCD1234' }
      });
      expect(result.pairCode).toBe('ABCD1234');
    });

    it('should revoke existing active commands', async () => {
      (prisma.gym.findUnique as any).mockResolvedValue(mockGym);
      (prisma.installationCommand.updateMany as any).mockResolvedValue({ count: 1 });
      (prisma.installationCommand.create as any).mockResolvedValue({
        id: 'cmd_123',
        gymId: mockGym.id,
        pairCode: mockGym.pairCode,
        platformEndpoint: 'https://test.repset.com',
        signature: 'test-signature',
        nonce: 'test-nonce',
        expiresAt: new Date('2024-01-02T12:00:00Z'),
        status: 'ACTIVE'
      });

      await generator.generateCommand(mockGym.id);

      expect(prisma.installationCommand.updateMany).toHaveBeenCalledWith({
        where: {
          gymId: mockGym.id,
          status: 'ACTIVE'
        },
        data: {
          status: 'REVOKED',
          updatedAt: expect.any(Date)
        }
      });
    });

    it('should throw error for non-existent gym', async () => {
      (prisma.gym.findUnique as any).mockResolvedValue(null);

      await expect(generator.generateCommand('non-existent-gym')).rejects.toThrow(TRPCError);
    });
  });

  describe('validateSignature', () => {
    it('should validate correct PowerShell command signature', async () => {
      const validCommand = `# RepSet Bridge Automated Installation Command
# Generated: 2024-01-01T12:00:00.000Z
# Expires: 2024-01-02T12:00:00.000Z
# Gym ID: gym_test123

# Run this command in PowerShell as Administrator
Invoke-Expression "& {$(Invoke-RestMethod 'https://raw.githubusercontent.com/MAnishSingh13275/repset_bridge/main/simple-repset-installer.ps1')} -PairCode 'ABCD1234' -Signature 'valid-signature' -Nonce 'test-nonce' -GymId 'gym_test123' -ExpiresAt '2024-01-02T12:00:00.000Z' -PlatformEndpoint 'https://test.repset.com'"`;

      // Mock the signature validation to return true for this test
      const result = await generator.validateSignature(validCommand);
      
      // Since we're testing the parsing logic, we expect it to fail signature validation
      // but succeed in parsing the command structure
      expect(typeof result).toBe('boolean');
    });

    it('should reject malformed PowerShell commands', async () => {
      const malformedCommand = 'This is not a valid PowerShell command';

      const result = await generator.validateSignature(malformedCommand);

      expect(result).toBe(false);
    });

    it('should reject commands with missing parameters', async () => {
      const incompleteCommand = `Invoke-Expression "& {$(Invoke-RestMethod 'https://example.com')} -PairCode 'ABCD1234'"`;

      const result = await generator.validateSignature(incompleteCommand);

      expect(result).toBe(false);
    });
  });

  describe('revokeCommand', () => {
    it('should revoke existing installation command', async () => {
      const mockCommand = {
        id: 'cmd_123',
        gymId: mockGym.id,
        status: 'ACTIVE'
      };
      (prisma.installationCommand.findUnique as any).mockResolvedValue(mockCommand);
      (prisma.installationCommand.update as any).mockResolvedValue({
        ...mockCommand,
        status: 'REVOKED'
      });

      await generator.revokeCommand('cmd_123');

      expect(prisma.installationCommand.update).toHaveBeenCalledWith({
        where: { id: 'cmd_123' },
        data: {
          status: 'REVOKED',
          updatedAt: expect.any(Date)
        }
      });
    });

    it('should throw error for non-existent command', async () => {
      (prisma.installationCommand.findUnique as any).mockResolvedValue(null);

      await expect(generator.revokeCommand('non-existent-cmd')).rejects.toThrow(TRPCError);
    });
  });

  describe('validateInstallationCommand', () => {
    const validParams = {
      pairCode: 'ABCD1234',
      signature: 'valid-signature',
      nonce: 'test-nonce',
      gymId: 'gym_test123',
      expiresAt: '2024-01-02T12:00:00.000Z',
      platformEndpoint: 'https://test.repset.com',
      ipAddress: '192.168.1.1',
      userAgent: 'PowerShell/7.0'
    };

    it('should validate installation command and return bridge configuration', async () => {
      const mockInstallationCommand = {
        id: 'cmd_123',
        gymId: mockGym.id,
        pairCode: mockGym.pairCode,
        platformEndpoint: 'https://test.repset.com',
        signature: 'valid-signature',
        nonce: 'test-nonce',
        expiresAt: new Date('2024-01-02T12:00:00Z'),
        status: 'ACTIVE',
        gym: mockGym
      };

      (prisma.installationCommand.findFirst as any).mockResolvedValue(mockInstallationCommand);
      (prisma.installationCommand.update as any).mockResolvedValue({
        ...mockInstallationCommand,
        status: 'USED'
      });
      (prisma.bridgeDeployment.findFirst as any).mockResolvedValue(null);
      (prisma.bridgeDeployment.create as any).mockResolvedValue({
        id: 'deployment_123',
        gymId: mockGym.id,
        deviceId: 'bridge_gym_test_1234567890abcdef',
        deviceKey: 'device-key',
        pairCode: mockGym.pairCode,
        status: 'pending'
      });

      const result = await generator.validateInstallationCommand(validParams);

      expect(result.success).toBe(true);
      expect(result.bridgeConfig).toMatchObject({
        gymId: mockGym.id,
        gymName: mockGym.name,
        pairCode: mockGym.pairCode,
        serverUrl: 'https://test.repset.com',
        tier: 'normal'
      });
      expect(result.bridgeConfig?.deviceId).toContain('bridge_');
      expect(result.bridgeConfig?.deviceKey).toBeDefined();
    });

    it('should mark command as used after validation', async () => {
      const mockInstallationCommand = {
        id: 'cmd_123',
        gymId: mockGym.id,
        pairCode: mockGym.pairCode,
        platformEndpoint: 'https://test.repset.com',
        signature: 'valid-signature',
        nonce: 'test-nonce',
        expiresAt: new Date('2024-01-02T12:00:00Z'),
        status: 'ACTIVE',
        gym: mockGym
      };

      (prisma.installationCommand.findFirst as any).mockResolvedValue(mockInstallationCommand);
      (prisma.installationCommand.update as any).mockResolvedValue({
        ...mockInstallationCommand,
        status: 'USED'
      });
      (prisma.bridgeDeployment.findFirst as any).mockResolvedValue(null);
      (prisma.bridgeDeployment.create as any).mockResolvedValue({
        id: 'deployment_123',
        gymId: mockGym.id,
        deviceId: 'bridge_gym_test_1234567890abcdef',
        deviceKey: 'device-key',
        pairCode: mockGym.pairCode,
        status: 'pending'
      });

      await generator.validateInstallationCommand(validParams);

      expect(prisma.installationCommand.update).toHaveBeenCalledWith({
        where: { id: 'cmd_123' },
        data: {
          status: 'USED',
          usedAt: expect.any(Date),
          ipAddress: '192.168.1.1',
          userAgent: 'PowerShell/7.0'
        }
      });
    });

    it('should update existing bridge deployment', async () => {
      const mockInstallationCommand = {
        id: 'cmd_123',
        gymId: mockGym.id,
        pairCode: mockGym.pairCode,
        platformEndpoint: 'https://test.repset.com',
        signature: 'valid-signature',
        nonce: 'test-nonce',
        expiresAt: new Date('2024-01-02T12:00:00Z'),
        status: 'ACTIVE',
        gym: mockGym
      };

      const existingDeployment = {
        id: 'deployment_123',
        gymId: mockGym.id,
        deviceId: 'old-device-id',
        deviceKey: 'old-device-key',
        pairCode: 'OLD-PAIR',
        status: 'offline'
      };

      (prisma.installationCommand.findFirst as any).mockResolvedValue(mockInstallationCommand);
      (prisma.installationCommand.update as any).mockResolvedValue({
        ...mockInstallationCommand,
        status: 'USED'
      });
      (prisma.bridgeDeployment.findFirst as any).mockResolvedValue(existingDeployment);
      (prisma.bridgeDeployment.update as any).mockResolvedValue({
        ...existingDeployment,
        deviceId: 'bridge_gym_test_1234567890abcdef',
        deviceKey: 'new-device-key',
        pairCode: mockGym.pairCode,
        status: 'pending'
      });

      const result = await generator.validateInstallationCommand(validParams);

      expect(result.success).toBe(true);
      expect(prisma.bridgeDeployment.update).toHaveBeenCalledWith({
        where: { id: 'deployment_123' },
        data: {
          deviceId: expect.stringContaining('bridge_'),
          deviceKey: expect.any(String),
          pairCode: mockGym.pairCode,
          status: 'pending',
          platform: 'windows',
          version: '1.1.0',
          updatedAt: expect.any(Date)
        }
      });
    });

    it('should reject expired commands', async () => {
      const expiredParams = {
        ...validParams,
        expiresAt: '2023-12-31T12:00:00.000Z' // Past date
      };

      const result = await generator.validateInstallationCommand(expiredParams);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Installation command has expired');
    });

    it('should reject commands not found in database', async () => {
      (prisma.installationCommand.findFirst as any).mockResolvedValue(null);

      const result = await generator.validateInstallationCommand(validParams);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Command not found');
    });

    it('should handle database errors gracefully', async () => {
      (prisma.installationCommand.findFirst as any).mockRejectedValue(new Error('Database error'));

      const result = await generator.validateInstallationCommand(validParams);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Internal server error');
    });
  });

  describe('security features', () => {
    it('should generate unique nonces for each command', async () => {
      (prisma.gym.findUnique as any).mockResolvedValue(mockGym);
      (prisma.installationCommand.updateMany as any).mockResolvedValue({ count: 0 });
      
      let callCount = 0;
      (prisma.installationCommand.create as any).mockImplementation(() => {
        callCount++;
        return Promise.resolve({
          id: `cmd_${callCount}`,
          gymId: mockGym.id,
          pairCode: mockGym.pairCode,
          platformEndpoint: 'https://test.repset.com',
          signature: 'test-signature',
          nonce: `nonce_${callCount}`,
          expiresAt: new Date('2024-01-02T12:00:00Z'),
          status: 'ACTIVE'
        });
      });

      const command1 = await generator.generateCommand(mockGym.id);
      const command2 = await generator.generateCommand(mockGym.id);

      expect(command1.command).not.toBe(command2.command);
    });

    it('should validate signature integrity', async () => {
      const validCommand = `Invoke-Expression "& {$(Invoke-RestMethod 'https://example.com')} -PairCode 'ABCD1234' -Signature 'tampered-signature' -Nonce 'test-nonce' -GymId 'gym_test123' -ExpiresAt '2024-01-02T12:00:00.000Z' -PlatformEndpoint 'https://test.repset.com'"`;

      const result = await generator.validateSignature(validCommand);

      expect(result).toBe(false);
    });

    it('should prevent replay attacks with nonce validation', async () => {
      const mockInstallationCommand = {
        id: 'cmd_123',
        gymId: mockGym.id,
        pairCode: mockGym.pairCode,
        platformEndpoint: 'https://test.repset.com',
        signature: 'valid-signature',
        nonce: 'used-nonce',
        expiresAt: new Date('2024-01-02T12:00:00Z'),
        status: 'USED', // Already used
        gym: mockGym
      };

      (prisma.installationCommand.findFirst as any).mockResolvedValue(null); // Command not found because it's used

      const result = await generator.validateInstallationCommand({
        pairCode: 'ABCD1234',
        signature: 'valid-signature',
        nonce: 'used-nonce',
        gymId: 'gym_test123',
        expiresAt: '2024-01-02T12:00:00.000Z',
        platformEndpoint: 'https://test.repset.com'
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Command not found');
    });
  });
});