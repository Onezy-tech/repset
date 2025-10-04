import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/db';

interface DeviceRegistrationRequest {
  device_id: string;
  device_key: string;
  devices: Array<{
    deviceType: string;
    deviceModel?: string;
    ipAddress?: string;
    port?: number;
    firmwareVersion?: string;
    capabilities?: any;
  }>;
}

export async function POST(request: NextRequest) {
  try {
    const body: DeviceRegistrationRequest = await request.json();
    const { device_id, device_key, devices } = body;

    if (!device_id || !device_key) {
      return NextResponse.json({
        success: false,
        error: 'device_id and device_key are required'
      }, { status: 400 });
    }

    if (!devices || !Array.isArray(devices)) {
      return NextResponse.json({
        success: false,
        error: 'devices array is required'
      }, { status: 400 });
    }

    // Find and verify the bridge deployment
    const deployment = await prisma.bridgeDeployment.findUnique({
      where: { deviceId: device_id },
      include: { gym: true }
    });

    if (!deployment) {
      return NextResponse.json({
        success: false,
        error: 'Bridge deployment not found'
      }, { status: 404 });
    }

    // Verify device key
    if (deployment.deviceKey !== device_key) {
      return NextResponse.json({
        success: false,
        error: 'Invalid device key'
      }, { status: 401 });
    }

    let registeredCount = 0;

    // Register each discovered device
    for (const device of devices) {
      try {
        // Generate unique device ID for this physical device
        const physicalDeviceId = `${device.deviceType}_${device.ipAddress}_${Date.now()}`;
        
        // Check if device already exists
        const existingDevice = await prisma.bridgeDevice.findFirst({
          where: {
            deploymentId: deployment.id,
            ipAddress: device.ipAddress,
            deviceType: device.deviceType
          }
        });

        if (existingDevice) {
          // Update existing device
          await prisma.bridgeDevice.update({
            where: { id: existingDevice.id },
            data: {
              status: 'ONLINE',
              lastSeen: new Date(),
              firmwareVersion: device.firmwareVersion,
              capabilities: device.capabilities as any,
              port: device.port
            }
          });
        } else {
          // Create new device entry
          await prisma.bridgeDevice.create({
            data: {
              deploymentId: deployment.id,
              gymId: deployment.gymId,
              deviceId: physicalDeviceId,
              deviceKey: `${device_key}_${physicalDeviceId}`, // Derive device key
              deviceType: device.deviceType,
              deviceModel: device.deviceModel,
              ipAddress: device.ipAddress,
              port: device.port,
              firmwareVersion: device.firmwareVersion,
              capabilities: device.capabilities as any,
              status: 'ONLINE',
              lastSeen: new Date()
            }
          });
        }
        
        registeredCount++;
      } catch (deviceError) {
        console.error(`Failed to register device ${device.deviceType}:`, deviceError);
        // Continue with other devices
      }
    }

    return NextResponse.json({
      success: true,
      registered_devices: registeredCount
    });

  } catch (error) {
    console.error('Device registration error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error during device registration'
    }, { status: 500 });
  }
}