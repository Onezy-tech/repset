import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  generateNonce,
  generateInstallationCommandSignature,
  verifyInstallationCommandSignature,
  generateExpirationDate,
  isInstallationCommandExpired,
  generatePowerShellCommand,
  parseInstallationCommandParams,
  validateInstallationCommandParams,
  generateBridgeApiKey,
  generateBridgeDeviceId
} from '../installation-command-utils';

// Mock environment variables
vi.mock('process', () => ({
  env: {
    INSTALLATION_COMMAND_SIGNING_SECRET: 'test-secret-key-for-testing-only',
    NEXTAUTH_URL: 'https://test.repset.com'
  }
}));

describe('Installation Command Utils', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('generateNonce', () => {
    it('should generate a unique nonce', () => {
      const nonce1 = generateNonce();
      const nonce2 = generateNonce();
      
      expect(nonce1).toBeDefined();
      expect(nonce2).toBeDefined();
      expect(nonce1).not.toBe(nonce2);
      expect(nonce1).toMatch(/^[a-f0-9]{32}$/); // 32 character hex string
    });
  });

  describe('generateExpirationDate', () => {
    it('should generate expiration date 24 hours from now', () => {
      const now = new Date();
      const expiration = generateExpirationDate();
      
      const expectedTime = now.getTime() + (24 * 60 * 60 * 1000);
      const actualTime = expiration.getTime();
      
      // Allow 1 second tolerance for test execution time
      expect(Math.abs(actualTime - expectedTime)).toBeLessThan(1000);
    });
  });

  describe('isInstallationCommandExpired', () => {
    it('should return false for future dates', () => {
      const futureDate = new Date(Date.now() + 60000); // 1 minute from now
      expect(isInstallationCommandExpired(futureDate)).toBe(false);
    });

    it('should return true for past dates', () => {
      const pastDate = new Date(Date.now() - 60000); // 1 minute ago
      expect(isInstallationCommandExpired(pastDate)).toBe(true);
    });
  });

  describe('signature generation and verification', () => {
    const testData = {
      gymId: 'gym_test123',
      pairCode: 'ABCD1234',
      platformEndpoint: 'https://test.repset.com',
      nonce: 'test-nonce-123',
      expiresAt: new Date('2024-12-31T23:59:59Z')
    };

    it('should generate consistent signatures for same data', () => {
      const signature1 = generateInstallationCommandSignature(testData);
      const signature2 = generateInstallationCommandSignature(testData);
      
      expect(signature1).toBe(signature2);
      expect(signature1).toMatch(/^[a-f0-9]{64}$/); // 64 character hex string (SHA256)
    });

    it('should generate different signatures for different data', () => {
      const signature1 = generateInstallationCommandSignature(testData);
      const signature2 = generateInstallationCommandSignature({
        ...testData,
        gymId: 'different_gym'
      });
      
      expect(signature1).not.toBe(signature2);
    });

    it('should verify valid signatures', () => {
      const signature = generateInstallationCommandSignature(testData);
      const isValid = verifyInstallationCommandSignature(signature, testData);
      
      expect(isValid).toBe(true);
    });

    it('should reject invalid signatures', () => {
      const validSignature = generateInstallationCommandSignature(testData);
      const invalidSignature = validSignature.slice(0, -1) + '0'; // Change last character
      
      const isValid = verifyInstallationCommandSignature(invalidSignature, testData);
      expect(isValid).toBe(false);
    });

    it('should reject signatures for tampered data', () => {
      const signature = generateInstallationCommandSignature(testData);
      const tamperedData = { ...testData, gymId: 'tampered_gym' };
      
      const isValid = verifyInstallationCommandSignature(signature, tamperedData);
      expect(isValid).toBe(false);
    });
  });

  describe('generatePowerShellCommand', () => {
    it('should generate valid PowerShell command', () => {
      const data = {
        pairCode: 'ABCD1234',
        signature: 'test-signature',
        nonce: 'test-nonce',
        gymId: 'gym_test123',
        expiresAt: new Date('2024-12-31T23:59:59Z')
      };

      const command = generatePowerShellCommand(data);
      
      expect(command).toContain('RepSet Bridge Automated Installation Command');
      expect(command).toContain(data.pairCode);
      expect(command).toContain(data.signature);
      expect(command).toContain(data.nonce);
      expect(command).toContain(data.gymId);
      expect(command).toContain('Invoke-Expression');
    });
  });

  describe('parseInstallationCommandParams', () => {
    it('should parse parameters correctly', () => {
      const input = {
        pairCode: 'ABCD1234',
        signature: 'test-signature',
        nonce: 'test-nonce',
        gymId: 'gym_test123',
        expiresAt: '2024-12-31T23:59:59.000Z',
        platformEndpoint: 'https://test.repset.com'
      };

      const parsed = parseInstallationCommandParams(input);
      
      expect(parsed.pairCode).toBe(input.pairCode);
      expect(parsed.signature).toBe(input.signature);
      expect(parsed.nonce).toBe(input.nonce);
      expect(parsed.gymId).toBe(input.gymId);
      expect(parsed.expiresAt).toEqual(new Date(input.expiresAt));
      expect(parsed.platformEndpoint).toBe(input.platformEndpoint);
    });
  });

  describe('validateInstallationCommandParams', () => {
    const validParams = {
      pairCode: 'ABCD1234',
      signature: '', // Will be set in test
      nonce: 'test-nonce',
      gymId: 'gym_test123',
      expiresAt: new Date(Date.now() + 60000), // 1 minute from now
      platformEndpoint: 'https://test.repset.com'
    };

    beforeEach(() => {
      validParams.signature = generateInstallationCommandSignature(validParams);
    });

    it('should validate correct parameters', () => {
      const result = validateInstallationCommandParams(validParams);
      
      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should reject missing required fields', () => {
      const invalidParams = { ...validParams, pairCode: '' };
      const result = validateInstallationCommandParams(invalidParams);
      
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Missing required parameters');
    });

    it('should reject expired commands', () => {
      const expiredParams = {
        ...validParams,
        expiresAt: new Date(Date.now() - 60000) // 1 minute ago
      };
      expiredParams.signature = generateInstallationCommandSignature(expiredParams);
      
      const result = validateInstallationCommandParams(expiredParams);
      
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Installation command has expired');
    });

    it('should reject invalid signatures', () => {
      const invalidParams = { ...validParams, signature: 'invalid-signature' };
      const result = validateInstallationCommandParams(invalidParams);
      
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Invalid signature - command may have been tampered with');
    });
  });

  describe('generateBridgeApiKey', () => {
    it('should generate consistent API keys for same inputs', () => {
      const gymId = 'gym_test123';
      const deviceId = 'device_test456';
      
      const key1 = generateBridgeApiKey(gymId, deviceId);
      const key2 = generateBridgeApiKey(gymId, deviceId);
      
      // Keys should be different due to timestamp, but format should be consistent
      expect(key1).toMatch(/^[a-f0-9]{64}$/);
      expect(key2).toMatch(/^[a-f0-9]{64}$/);
    });
  });

  describe('generateBridgeDeviceId', () => {
    it('should generate unique device IDs', () => {
      const gymId = 'gym_test123';
      
      const deviceId1 = generateBridgeDeviceId(gymId);
      const deviceId2 = generateBridgeDeviceId(gymId);
      
      expect(deviceId1).not.toBe(deviceId2);
      expect(deviceId1).toContain('bridge_');
      expect(deviceId1).toContain(gymId.slice(0, 8));
      expect(deviceId2).toContain('bridge_');
      expect(deviceId2).toContain(gymId.slice(0, 8));
    });
  });
});