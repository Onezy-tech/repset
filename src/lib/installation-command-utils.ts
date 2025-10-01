import * as crypto from 'crypto';
import { TRPCError } from '@trpc/server';

// Configuration constants
const INSTALLATION_COMMAND_EXPIRY_HOURS = 24;
const HMAC_ALGORITHM = 'sha256';

/**
 * Get the signing secret from environment variables
 */
function getSigningSecret(): string {
  const secret = process.env.INSTALLATION_COMMAND_SIGNING_SECRET || process.env.BRIDGE_SIGNING_SECRET;
  if (!secret) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Installation command signing secret not configured'
    });
  }
  return secret;
}

/**
 * Generate a unique nonce for the installation command
 */
export function generateNonce(): string {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * Generate HMAC signature for installation command
 */
export function generateInstallationCommandSignature(data: {
  gymId: string;
  pairCode: string;
  platformEndpoint: string;
  nonce: string;
  expiresAt: Date;
}): string {
  const secret = getSigningSecret();
  
  // Create payload string for signing
  const payload = [
    data.gymId,
    data.pairCode,
    data.platformEndpoint,
    data.nonce,
    data.expiresAt.toISOString()
  ].join('|');

  return crypto
    .createHmac(HMAC_ALGORITHM, secret)
    .update(payload)
    .digest('hex');
}

/**
 * Verify installation command signature
 */
export function verifyInstallationCommandSignature(
  signature: string,
  data: {
    gymId: string;
    pairCode: string;
    platformEndpoint: string;
    nonce: string;
    expiresAt: Date;
  }
): boolean {
  try {
    const expectedSignature = generateInstallationCommandSignature(data);
    
    // Use crypto.timingSafeEqual to prevent timing attacks
    const signatureBuffer = Buffer.from(signature, 'hex');
    const expectedBuffer = Buffer.from(expectedSignature, 'hex');
    
    if (signatureBuffer.length !== expectedBuffer.length) {
      return false;
    }
    
    return crypto.timingSafeEqual(signatureBuffer, expectedBuffer);
  } catch (error) {
    return false;
  }
}

/**
 * Generate expiration date for installation command
 */
export function generateExpirationDate(): Date {
  const now = new Date();
  return new Date(now.getTime() + (INSTALLATION_COMMAND_EXPIRY_HOURS * 60 * 60 * 1000));
}

/**
 * Check if installation command is expired
 */
export function isInstallationCommandExpired(expiresAt: Date): boolean {
  return new Date() > expiresAt;
}

/**
 * Generate PowerShell installation command with device credentials
 */
export function generatePowerShellCommand(data: {
  pairCode: string;
  signature: string;
  nonce: string;
  gymId: string;
  expiresAt: Date;
  deviceId?: string;
  deviceKey?: string;
}): string {
  const baseUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://repset.onezy.in';
  const installerUrl = 'https://raw.githubusercontent.com/MAnishSingh13275/repset_bridge/main/simple-repset-installer.ps1';
  
  // Build the PowerShell command with device credentials if provided
  let commandParams = `-PairCode '${data.pairCode}'`;
  
  // Add device credentials if provided
  if (data.deviceId && data.deviceKey) {
    commandParams += ` -DeviceId '${data.deviceId}' -DeviceKey '${data.deviceKey}'`;
  }
  
  // Add other parameters for validation (optional for now)
  commandParams += ` -Signature '${data.signature}' -Nonce '${data.nonce}' -GymId '${data.gymId}' -ExpiresAt '${data.expiresAt.toISOString()}' -PlatformEndpoint '${baseUrl}'`;

  return `# RepSet Bridge Automated Installation Command
# Generated: ${new Date().toISOString()}
# Expires: ${data.expiresAt.toISOString()}
# Gym ID: ${data.gymId}
${data.deviceId ? `# Device ID: ${data.deviceId}` : '# Device credentials will be auto-generated'}

# Run this command in PowerShell as Administrator
Invoke-Expression "& {$(Invoke-RestMethod '${installerUrl}')} ${commandParams}"`;
}

/**
 * Parse installation command parameters from PowerShell execution
 */
export function parseInstallationCommandParams(params: {
  pairCode: string;
  signature: string;
  nonce: string;
  gymId: string;
  expiresAt: string;
  platformEndpoint: string;
}): {
  pairCode: string;
  signature: string;
  nonce: string;
  gymId: string;
  expiresAt: Date;
  platformEndpoint: string;
} {
  return {
    pairCode: params.pairCode,
    signature: params.signature,
    nonce: params.nonce,
    gymId: params.gymId,
    expiresAt: new Date(params.expiresAt),
    platformEndpoint: params.platformEndpoint
  };
}

/**
 * Validate installation command parameters
 */
export function validateInstallationCommandParams(params: {
  pairCode: string;
  signature: string;
  nonce: string;
  gymId: string;
  expiresAt: Date;
  platformEndpoint: string;
}): { isValid: boolean; error?: string } {
  // Check required fields
  if (!params.pairCode || !params.signature || !params.nonce || !params.gymId) {
    return { isValid: false, error: 'Missing required parameters' };
  }

  // Check expiration
  if (isInstallationCommandExpired(params.expiresAt)) {
    return { isValid: false, error: 'Installation command has expired' };
  }

  // Verify signature
  if (!verifyInstallationCommandSignature(params.signature, params)) {
    return { isValid: false, error: 'Invalid signature - command may have been tampered with' };
  }

  return { isValid: true };
}

/**
 * Generate secure API key for bridge authentication
 */
export function generateBridgeApiKey(gymId: string, deviceId: string): string {
  const secret = getSigningSecret();
  const timestamp = Date.now();
  
  return crypto
    .createHmac(HMAC_ALGORITHM, secret)
    .update(`${gymId}:${deviceId}:${timestamp}`)
    .digest('hex');
}

/**
 * Generate device ID for bridge installation
 */
export function generateBridgeDeviceId(gymId: string): string {
  const timestamp = Date.now();
  const random = crypto.randomBytes(8).toString('hex');
  return `bridge_${gymId.slice(0, 8)}_${timestamp}_${random}`;
}