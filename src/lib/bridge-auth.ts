// Bridge device authentication utilities
import { prisma } from '@/db';

export interface DeviceCredentials {
  deviceId: string;
  deviceKey: string;
}

// Get device credentials for API calls (this would typically be stored securely)
export async function getDeviceCredentials(deviceId: string): Promise<DeviceCredentials | null> {
  try {
    const device = await prisma.bridgeDevice.findUnique({
      where: { deviceId },
      select: {
        deviceId: true,
        deviceKey: true,
        status: true
      }
    });

    if (!device || device.status !== 'PAIRED') {
      return null;
    }

    return {
      deviceId: device.deviceId,
      deviceKey: device.deviceKey
    };
  } catch (error) {
    console.error('Error getting device credentials:', error);
    return null;
  }
}

// Verify device credentials
export async function verifyDeviceCredentials(deviceId: string, deviceKey: string): Promise<boolean> {
  try {
    const device = await prisma.bridgeDevice.findUnique({
      where: { deviceId }
    });

    return device?.deviceKey === deviceKey && device?.status === 'PAIRED';
  } catch (error) {
    console.error('Error verifying device credentials:', error);
    return false;
  }
}

// Create authenticated headers for API calls
export function createDeviceHeaders(credentials: DeviceCredentials): Record<string, string> {
  return {
    'X-Device-ID': credentials.deviceId,
    'X-Device-Key': credentials.deviceKey,
    'Content-Type': 'application/json'
  };
}