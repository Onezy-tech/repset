import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/db';

// Go bridge client format
interface GoHeartbeatRequest {
  status: string;
  tier: string;
  queueDepth: number;
  lastEventTime?: string;
  systemInfo?: {
    cpuUsage: number;
    memoryUsage: number;
    diskSpace: number;
  };
}

// PowerShell service format
interface PowerShellHeartbeatRequest {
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

type DeviceHeartbeatRequest = GoHeartbeatRequest | PowerShellHeartbeatRequest;

export async function POST(request: NextRequest) {
  try {
    const body: DeviceHeartbeatRequest = await request.json();
    
    // Check if this is a Go bridge client request (no device_id/device_key in body)
    const isGoClient = !('device_id' in body);
    
    let device_id: string;
    let device_key: string;
    let statusInfo: any;
    let discovered_devices: any[] | undefined;

    if (isGoClient) {
      // Go bridge client sends device credentials in custom headers
      const deviceIdHeader = request.headers.get('x-device-id');
      const signatureHeader = request.headers.get('x-signature');
      const timestampHeader = request.headers.get('x-timestamp');
      
      if (!deviceIdHeader || !signatureHeader || !timestampHeader) {
        return NextResponse.json({
          success: false,
          error: 'Missing authentication headers (X-Device-ID, X-Signature, X-Timestamp)'
        }, { status: 401 });
      }

      device_id = deviceIdHeader;
      
      // For now, we'll get the device key from the database
      // In a full implementation, we'd verify the signature
      const deployment = await prisma.bridgeDeployment.findUnique({
        where: { deviceId: device_id }
      });
      
      if (!deployment) {
        return NextResponse.json({
          success: false,
          error: 'Bridge deployment not found'
        }, { status: 404 });
      }
      
      device_key = deployment.deviceKey;
      
      const goBody = body as GoHeartbeatRequest;
      statusInfo = {
        version: "1.4.0", // Default version for Go client
        uptime: 0, // Go client doesn't send uptime
        connected_devices: 1,
        last_event_time: goBody.lastEventTime,
        system_info: goBody.systemInfo ? {
          platform: "windows",
          arch: "amd64",
          memory: Math.round(goBody.systemInfo.memoryUsage),
          cpu: goBody.systemInfo.cpuUsage
        } : undefined
      };
      discovered_devices = undefined; // Go client doesn't send discovered devices
    } else {
      // PowerShell service format
      const psBody = body as PowerShellHeartbeatRequest;
      device_id = psBody.device_id;
      device_key = psBody.device_key;
      statusInfo = psBody.status;
      discovered_devices = psBody.discovered_devices;
    }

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

    // Check if this is the first heartbeat (deployment was just paired)
    const isFirstHeartbeat = deployment.status === 'installed';

    // Update deployment status and heartbeat
    await prisma.bridgeDeployment.update({
      where: { deviceId: device_id },
      data: {
        status: 'active',
        lastHeartbeat: new Date(),
        version: statusInfo.version,
        systemInfo: statusInfo.system_info as any
      }
    });

    if (isFirstHeartbeat) {
      console.log(`First heartbeat received for deployment ${deployment.id} - bridge is now active`);
    }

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