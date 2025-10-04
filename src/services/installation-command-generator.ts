import { TRPCError } from '@trpc/server';
import { prisma } from '../db/index';
import {
  generateBridgeApiKey,
  generateBridgeDeviceId,
  generateExpirationDate,
  generateInstallationCommandSignature,
  generateNonce,
  generatePowerShellCommand,
  parseInstallationCommandParams,
  validateInstallationCommandParams
} from '../lib/installation-command-utils';

/**
 * Installation command data structure
 */
export interface InstallationCommand {
  command: string;
  signature: string;
  expiresAt: Date;
  gymId: string;
  pairCode: string;
  platformEndpoint: string;
}

/**
 * Installation options for customizing the installation process
 */
export interface InstallationOptions {
  autoStart?: boolean;
  enableTelemetry?: boolean;
  enableAutoUpdates?: boolean;
  platform?: 'windows' | 'linux' | 'macos';
}

/**
 * Bridge configuration returned after successful validation
 */
export interface BridgeConfiguration {
  deviceId: string;
  deviceKey: string;
  gymId: string;
  gymName: string;
  pairCode: string;
  serverUrl: string;
  tier: string;
}

/**
 * Installation command validation result
 */
export interface ValidationResult {
  success: boolean;
  bridgeConfig?: BridgeConfiguration;
  message: string;
  error?: string;
}

/**
 * Installation command generator service interface
 */
export interface InstallationCommandGenerator {
  generateCommand(gymId: string, options?: InstallationOptions): Promise<InstallationCommand>;
  validateSignature(command: string): Promise<boolean>;
  revokeCommand(commandId: string): Promise<void>;
  validateInstallationCommand(params: {
    pairCode: string;
    signature: string;
    nonce: string;
    gymId: string;
    expiresAt: string;
    platformEndpoint: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<ValidationResult>;
}

/**
 * Default implementation of the InstallationCommandGenerator service
 */
export class DefaultInstallationCommandGenerator implements InstallationCommandGenerator {

  /**
   * Generate a new installation command for a gym
   */
  async generateCommand(gymId: string, options: InstallationOptions = {}): Promise<InstallationCommand> {
    // Verify gym exists
    const gym = await prisma.gym.findUnique({
      where: { id: gymId },
      select: { id: true, name: true, pairCode: true }
    });

    if (!gym) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Gym not found"
      });
    }

    // Get or create pair code using the new PairCode table
    let activePairCode = await prisma.pairCode.findFirst({
      where: {
        gymId: gymId,
        used: false,
        expiresAt: { gt: new Date() }
      },
      orderBy: { createdAt: 'desc' }
    });

    let pairCode: string;
    if (!activePairCode) {
      // Generate new pair code if none exists
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let code = '';

      for (let i = 0; i < 12; i++) {
        if (i > 0 && i % 4 === 0) code += '-';
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }

      const expiresAt = new Date(Date.now() + (30 * 60 * 1000)); // 30 minutes

      activePairCode = await prisma.pairCode.create({
        data: {
          code: code,
          gymId: gymId,
          expiresAt: expiresAt
        }
      });
    }

    pairCode = activePairCode.code;

    // Generate command parameters with time-based expiration
    const nonce = generateNonce();
    const expiresAt = generateExpirationDate();
    const platformEndpoint = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://repset.onezy.in';

    // Create signature with embedded gym credentials
    const signature = generateInstallationCommandSignature({
      gymId,
      pairCode,
      platformEndpoint,
      nonce,
      expiresAt
    });

    // Revoke any existing active commands for this gym to prevent multiple active commands
    await prisma.installationCommand.updateMany({
      where: {
        gymId,
        status: 'ACTIVE'
      },
      data: {
        status: 'REVOKED',
        updatedAt: new Date()
      }
    });

    // Create new installation command record
    const installationCommand = await prisma.installationCommand.create({
      data: {
        gymId,
        pairCode,
        platformEndpoint,
        signature,
        nonce,
        expiresAt,
        status: 'ACTIVE'
      }
    });

    // Generate device credentials for the bridge
    const deviceId = generateBridgeDeviceId(gymId);
    const deviceKey = generateBridgeApiKey(gymId, deviceId);

    // Create or update bridge deployment with pre-generated credentials
    let deployment = await prisma.bridgeDeployment.findFirst({
      where: { gymId }
    });

    if (deployment) {
      // Update existing deployment with new credentials
      deployment = await prisma.bridgeDeployment.update({
        where: { id: deployment.id },
        data: {
          deviceId,
          deviceKey,
          pairCode,
          status: 'pending',
          platform: options.platform || 'windows',
          version: '1.4.0',
          updatedAt: new Date()
        }
      });
    } else {
      // Create new deployment with pre-generated credentials
      deployment = await prisma.bridgeDeployment.create({
        data: {
          gymId,
          deviceId,
          deviceKey,
          pairCode,
          status: 'pending',
          platform: options.platform || 'windows',
          version: '1.4.0'
        }
      });
    }

    // Generate PowerShell command with embedded device credentials
    const powershellCommand = generatePowerShellCommand({
      pairCode,
      signature,
      nonce,
      gymId,
      expiresAt,
      deviceId,
      deviceKey
    });

    return {
      command: powershellCommand,
      signature,
      expiresAt,
      gymId,
      pairCode,
      platformEndpoint
    };
  }

  /**
   * Validate installation command signature
   */
  async validateSignature(command: string): Promise<boolean> {
    try {
      // Extract parameters from PowerShell command
      const pairCodeMatch = command.match(/-PairCode '([^']+)'/);
      const signatureMatch = command.match(/-Signature '([^']+)'/);
      const nonceMatch = command.match(/-Nonce '([^']+)'/);
      const gymIdMatch = command.match(/-GymId '([^']+)'/);
      const expiresAtMatch = command.match(/-ExpiresAt '([^']+)'/);
      const platformEndpointMatch = command.match(/-PlatformEndpoint '([^']+)'/);

      if (!pairCodeMatch || !signatureMatch || !nonceMatch || !gymIdMatch || !expiresAtMatch || !platformEndpointMatch) {
        return false;
      }

      const params = parseInstallationCommandParams({
        pairCode: pairCodeMatch[1]!,
        signature: signatureMatch[1]!,
        nonce: nonceMatch[1]!,
        gymId: gymIdMatch[1]!,
        expiresAt: expiresAtMatch[1]!,
        platformEndpoint: platformEndpointMatch[1]!
      });

      const validation = validateInstallationCommandParams(params);
      return validation.isValid;
    } catch (error) {
      return false;
    }
  }

  /**
   * Revoke an installation command
   */
  async revokeCommand(commandId: string): Promise<void> {
    const command = await prisma.installationCommand.findUnique({
      where: { id: commandId }
    });

    if (!command) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Installation command not found"
      });
    }

    await prisma.installationCommand.update({
      where: { id: commandId },
      data: {
        status: 'REVOKED',
        updatedAt: new Date()
      }
    });
  }

  /**
   * Validate installation command and return bridge configuration
   */
  async validateInstallationCommand(params: {
    pairCode: string;
    signature: string;
    nonce: string;
    gymId: string;
    expiresAt: string;
    platformEndpoint: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<ValidationResult> {
    try {
      // Parse and validate parameters with time-based expiration handling
      const parsedParams = parseInstallationCommandParams({
        ...params,
        expiresAt: params.expiresAt
      });

      const validation = validateInstallationCommandParams(parsedParams);
      if (!validation.isValid) {
        return {
          success: false,
          message: validation.error || "Invalid installation command",
          error: validation.error
        };
      }

      // Find the installation command in database with nonce generation
      const installationCommand = await prisma.installationCommand.findFirst({
        where: {
          nonce: parsedParams.nonce,
          gymId: parsedParams.gymId,
          status: 'ACTIVE'
        },
        include: {
          gym: true
        }
      });

      if (!installationCommand) {
        return {
          success: false,
          message: "Installation command not found or already used",
          error: "Command not found"
        };
      }

      // Double-check signature with database values for security
      const dbValidation = validateInstallationCommandParams({
        gymId: installationCommand.gymId,
        pairCode: installationCommand.pairCode,
        platformEndpoint: installationCommand.platformEndpoint,
        nonce: installationCommand.nonce,
        expiresAt: installationCommand.expiresAt,
        signature: installationCommand.signature
      });

      if (!dbValidation.isValid) {
        return {
          success: false,
          message: "Installation command validation failed",
          error: "Signature validation failed"
        };
      }

      // Mark command as used
      await prisma.installationCommand.update({
        where: { id: installationCommand.id },
        data: {
          status: 'USED',
          usedAt: new Date(),
          ipAddress: params.ipAddress,
          userAgent: params.userAgent
        }
      });

      // Generate bridge credentials with command encoding
      const deviceId = generateBridgeDeviceId(parsedParams.gymId);
      const deviceKey = generateBridgeApiKey(parsedParams.gymId, deviceId);

      // Create or update bridge deployment
      let deployment = await prisma.bridgeDeployment.findFirst({
        where: { gymId: parsedParams.gymId }
      });

      if (deployment) {
        // Update existing deployment
        deployment = await prisma.bridgeDeployment.update({
          where: { id: deployment.id },
          data: {
            deviceId,
            deviceKey,
            pairCode: parsedParams.pairCode,
            status: 'pending',
            platform: 'windows',
            version: '1.1.0',
            updatedAt: new Date()
          }
        });
      } else {
        // Create new deployment
        deployment = await prisma.bridgeDeployment.create({
          data: {
            gymId: parsedParams.gymId,
            deviceId,
            deviceKey,
            pairCode: parsedParams.pairCode,
            status: 'pending',
            platform: 'windows',
            version: '1.1.0'
          }
        });
      }

      return {
        success: true,
        bridgeConfig: {
          deviceId,
          deviceKey,
          gymId: parsedParams.gymId,
          gymName: installationCommand.gym.name,
          pairCode: parsedParams.pairCode,
          serverUrl: parsedParams.platformEndpoint,
          tier: 'normal'
        },
        message: "Installation command validated successfully"
      };

    } catch (error) {
      if (error instanceof TRPCError) {
        return {
          success: false,
          message: error.message,
          error: error.message
        };
      }

      return {
        success: false,
        message: "Failed to validate installation command",
        error: "Internal server error"
      };
    }
  }
}

/**
 * Default instance of the installation command generator
 */
export const installationCommandGenerator = new DefaultInstallationCommandGenerator();