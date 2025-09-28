import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { DefaultInstallationCommandGenerator } from '../installation-command-generator';

// Mock environment variables for integration test
vi.mock('process', () => ({
  env: {
    INSTALLATION_COMMAND_SIGNING_SECRET: 'test-secret-key-for-integration-testing',
    NEXTAUTH_URL: 'https://test.repset.com'
  }
}));

describe('InstallationCommandGenerator Integration Tests', () => {
  let generator: DefaultInstallationCommandGenerator;

  beforeEach(() => {
    generator = new DefaultInstallationCommandGenerator();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-01-01T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('End-to-End Command Generation and Validation', () => {
    it('should generate a command and validate its signature', async () => {
      // This test verifies the signature generation and validation work together
      const testData = {
        gymId: 'gym_test123',
        pairCode: 'ABCD1234',
        platformEndpoint: 'https://test.repset.com',
        nonce: 'test-nonce-123',
        expiresAt: new Date('2024-01-02T12:00:00Z')
      };

      // Test signature generation
      const { generateInstallationCommandSignature, verifyInstallationCommandSignature } = 
        await import('../../lib/installation-command-utils');

      const signature = generateInstallationCommandSignature(testData);
      expect(signature).toBeDefined();
      expect(signature).toMatch(/^[a-f0-9]{64}$/);

      // Test signature verification
      const isValid = verifyInstallationCommandSignature(signature, testData);
      expect(isValid).toBe(true);

      // Test with tampered data
      const tamperedData = { ...testData, gymId: 'tampered_gym' };
      const isValidTampered = verifyInstallationCommandSignature(signature, tamperedData);
      expect(isValidTampered).toBe(false);
    });

    it('should generate unique nonces for security', async () => {
      const { generateNonce } = await import('../../lib/installation-command-utils');
      
      const nonce1 = generateNonce();
      const nonce2 = generateNonce();
      const nonce3 = generateNonce();

      expect(nonce1).not.toBe(nonce2);
      expect(nonce2).not.toBe(nonce3);
      expect(nonce1).not.toBe(nonce3);
      
      // All nonces should be 32-character hex strings
      expect(nonce1).toMatch(/^[a-f0-9]{32}$/);
      expect(nonce2).toMatch(/^[a-f0-9]{32}$/);
      expect(nonce3).toMatch(/^[a-f0-9]{32}$/);
    });

    it('should handle time-based expiration correctly', async () => {
      const { generateExpirationDate, isInstallationCommandExpired } = 
        await import('../../lib/installation-command-utils');

      // Test future expiration
      const futureExpiration = generateExpirationDate();
      expect(isInstallationCommandExpired(futureExpiration)).toBe(false);

      // Test past expiration
      const pastExpiration = new Date('2023-12-31T12:00:00Z');
      expect(isInstallationCommandExpired(pastExpiration)).toBe(true);

      // Test current time (should not be expired)
      const currentTime = new Date('2024-01-01T12:00:00Z');
      expect(isInstallationCommandExpired(currentTime)).toBe(false);
    });

    it('should generate secure bridge credentials', async () => {
      const { generateBridgeDeviceId, generateBridgeApiKey } = 
        await import('../../lib/installation-command-utils');

      const gymId = 'gym_test123';
      
      // Test device ID generation
      const deviceId1 = generateBridgeDeviceId(gymId);
      const deviceId2 = generateBridgeDeviceId(gymId);
      
      expect(deviceId1).not.toBe(deviceId2); // Should be unique
      expect(deviceId1).toContain('bridge_');
      expect(deviceId1).toContain(gymId.slice(0, 8));
      
      // Test API key generation
      const apiKey1 = generateBridgeApiKey(gymId, deviceId1);
      const apiKey2 = generateBridgeApiKey(gymId, deviceId2);
      
      expect(apiKey1).not.toBe(apiKey2); // Should be unique
      expect(apiKey1).toMatch(/^[a-f0-9]{64}$/); // 64-char hex string
      expect(apiKey2).toMatch(/^[a-f0-9]{64}$/);
    });

    it('should generate valid PowerShell commands', async () => {
      const { generatePowerShellCommand } = await import('../../lib/installation-command-utils');

      const commandData = {
        pairCode: 'ABCD1234',
        signature: 'test-signature-123',
        nonce: 'test-nonce-456',
        gymId: 'gym_test123',
        expiresAt: new Date('2024-01-02T12:00:00Z')
      };

      const powershellCommand = generatePowerShellCommand(commandData);

      // Verify command structure
      expect(powershellCommand).toContain('RepSet Bridge Automated Installation Command');
      expect(powershellCommand).toContain('Generated: 2024-01-01T12:00:00.000Z');
      expect(powershellCommand).toContain('Expires: 2024-01-02T12:00:00.000Z');
      expect(powershellCommand).toContain('Gym ID: gym_test123');
      expect(powershellCommand).toContain('Invoke-Expression');
      
      // Verify embedded parameters
      expect(powershellCommand).toContain(`-PairCode '${commandData.pairCode}'`);
      expect(powershellCommand).toContain(`-Signature '${commandData.signature}'`);
      expect(powershellCommand).toContain(`-Nonce '${commandData.nonce}'`);
      expect(powershellCommand).toContain(`-GymId '${commandData.gymId}'`);
      expect(powershellCommand).toContain(`-ExpiresAt '${commandData.expiresAt.toISOString()}'`);
    });

    it('should validate installation command parameters correctly', async () => {
      const { 
        validateInstallationCommandParams, 
        generateInstallationCommandSignature,
        generateExpirationDate 
      } = await import('../../lib/installation-command-utils');

      const validParams = {
        gymId: 'gym_test123',
        pairCode: 'ABCD1234',
        platformEndpoint: 'https://test.repset.com',
        nonce: 'test-nonce',
        expiresAt: generateExpirationDate()
      };

      const signature = generateInstallationCommandSignature(validParams);
      const paramsWithSignature = { ...validParams, signature };

      // Test valid parameters
      const validResult = validateInstallationCommandParams(paramsWithSignature);
      expect(validResult.isValid).toBe(true);
      expect(validResult.error).toBeUndefined();

      // Test missing parameters
      const invalidParams = { ...paramsWithSignature, pairCode: '' };
      const invalidResult = validateInstallationCommandParams(invalidParams);
      expect(invalidResult.isValid).toBe(false);
      expect(invalidResult.error).toBe('Missing required parameters');

      // Test expired command
      const expiredParams = {
        ...paramsWithSignature,
        expiresAt: new Date('2023-12-31T12:00:00Z')
      };
      const expiredResult = validateInstallationCommandParams(expiredParams);
      expect(expiredResult.isValid).toBe(false);
      expect(expiredResult.error).toBe('Installation command has expired');

      // Test invalid signature
      const tamperedParams = { ...paramsWithSignature, signature: 'invalid-signature' };
      const tamperedResult = validateInstallationCommandParams(tamperedParams);
      expect(tamperedResult.isValid).toBe(false);
      expect(tamperedResult.error).toBe('Invalid signature - command may have been tampered with');
    });
  });

  describe('Security Features Integration', () => {
    it('should prevent replay attacks with unique nonces', async () => {
      const { generateNonce, generateInstallationCommandSignature } = 
        await import('../../lib/installation-command-utils');

      const baseParams = {
        gymId: 'gym_test123',
        pairCode: 'ABCD1234',
        platformEndpoint: 'https://test.repset.com',
        expiresAt: new Date('2024-01-02T12:00:00Z')
      };

      // Generate two commands with different nonces
      const nonce1 = generateNonce();
      const nonce2 = generateNonce();

      const params1 = { ...baseParams, nonce: nonce1 };
      const params2 = { ...baseParams, nonce: nonce2 };

      const signature1 = generateInstallationCommandSignature(params1);
      const signature2 = generateInstallationCommandSignature(params2);

      // Signatures should be different due to different nonces
      expect(signature1).not.toBe(signature2);
    });

    it('should generate time-sensitive signatures', async () => {
      const { generateInstallationCommandSignature } = 
        await import('../../lib/installation-command-utils');

      const baseParams = {
        gymId: 'gym_test123',
        pairCode: 'ABCD1234',
        platformEndpoint: 'https://test.repset.com',
        nonce: 'test-nonce'
      };

      // Generate signatures with different expiration times
      const params1 = { ...baseParams, expiresAt: new Date('2024-01-02T12:00:00Z') };
      const params2 = { ...baseParams, expiresAt: new Date('2024-01-03T12:00:00Z') };

      const signature1 = generateInstallationCommandSignature(params1);
      const signature2 = generateInstallationCommandSignature(params2);

      // Signatures should be different due to different expiration times
      expect(signature1).not.toBe(signature2);
    });

    it('should validate signature integrity against tampering', async () => {
      const { 
        generateInstallationCommandSignature, 
        verifyInstallationCommandSignature 
      } = await import('../../lib/installation-command-utils');

      const originalParams = {
        gymId: 'gym_test123',
        pairCode: 'ABCD1234',
        platformEndpoint: 'https://test.repset.com',
        nonce: 'test-nonce',
        expiresAt: new Date('2024-01-02T12:00:00Z')
      };

      const signature = generateInstallationCommandSignature(originalParams);

      // Test various tampering scenarios
      const tamperingTests = [
        { ...originalParams, gymId: 'tampered_gym' },
        { ...originalParams, pairCode: 'TAMPERED' },
        { ...originalParams, platformEndpoint: 'https://malicious.com' },
        { ...originalParams, nonce: 'tampered-nonce' },
        { ...originalParams, expiresAt: new Date('2025-01-01T12:00:00Z') }
      ];

      for (const tamperedParams of tamperingTests) {
        const isValid = verifyInstallationCommandSignature(signature, tamperedParams);
        expect(isValid).toBe(false);
      }

      // Original should still be valid
      const isOriginalValid = verifyInstallationCommandSignature(signature, originalParams);
      expect(isOriginalValid).toBe(true);
    });
  });
});