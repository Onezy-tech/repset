import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/db';

interface DeviceHeartbeatRequest {
  device_id: string;
  device_key: string;
  status: {
    version: string;
    uptime: number;
    connected_devices: number;
    last_event_time?: string;
    system_info?: {
      platform: string;
      arch: string;
      memory: number;
      cpu: number;
    };
  };
  discovered_devices?: Array<{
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
    const body: DeviceHeartbeatRequest = await request.json();
    const { device_id, device_key, status, discovered_devices } = body;

    if (!device_id || !device_key) {
      return NextResponse.json({
        success: false,
        error: 'device_id and device_key are required'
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

    // Update deployment status and heartbeat
    await prisma.bridgeDeployment.update({
      where: { deviceId: device_id },
      data: {
        status: 'active',
        lastHeartbeat: new Date(),
        version: status.version,
        systemInfo: status.system_info as any
      }
    });

    // Register/update discovered devices if provided
    let devicesRegistered = 0;
    if (discovered_devices && Array.isArray(discovered_devices)) {
      for (const device of discovered_devices) {
        try {
          // Generate unique device ID for this physical device
          const physicalDeviceId = `${device.deviceType}_${device.ipAddress}_${deployment.gymId}`;
          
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
          devicesRegistered++;
        } catch (deviceError) {
          console.error(`Failed to register device ${device.deviceType}:`, deviceError);
          // Continue with other devices
        }
      }
    }

    // If no devices were discovered/registered, create a simulator device
    if (devicesRegistered === 0) {
      // Check if simulator device already exists
      const existingSimulator = await prisma.bridgeDevice.findFirst({
        where: {
          deploymentId: deployment.id,
          deviceType: 'simulator'
        }
      });

      if (!existingSimulator) {
        // Create simulator device
        const simulatorDeviceId = `simulator_${deployment.gymId}_${Date.now()}`;
        await prisma.bridgeDevice.create({
          data: {
            deploymentId: deployment.id,
            gymId: deployment.gymId,
            deviceId: simulatorDeviceId,
            deviceKey: `${device_key}_simulator`,
            deviceType: 'simulator',
            deviceModel: 'Virtual Simulator',
            ipAddress: '127.0.0.1',
            port: 8080,
            firmwareVersion: '1.0.0',
            capabilities: {
              fingerprint: true,
              rfid: true,
              face: true,
              card: true,
              pin: true,
              simulation: true
            } as any,
            status: 'ONLINE',
            lastSeen: new Date()
          }
        });
        console.log(`Created simulator device for deployment ${deployment.id}`);
      } else {
        // Update existing simulator status
        await prisma.bridgeDevice.update({
          where: { id: existingSimulator.id },
          data: {
            status: 'ONLINE',
            lastSeen: new Date()
          }
        });
      }
    }

    // Return configuration (compatible with bridge client expectations)
    return NextResponse.json({
      success: true,
      configuration: {
        gym_id: deployment.gymId,
        gym_name: deployment.gym.name,
        server_url: process.env.NEXT_PUBLIC_APP_URL || 'https://repset.onezy.in',
        features: {
          telemetry_enabled: true,
          auto_updates_enabled: true,
          analytics_enabled: true
        }
      }
    });

  } catch (error) {
    console.error('Device heartbeat error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error during heartbeat'
    }, { status: 500 });
  }
}