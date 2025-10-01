import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/db';
import crypto from 'crypto';

interface DevicePairRequest {
  pair_code: string;
  device_info?: {
    platform?: string;
    arch?: string;
    version?: string;
  };
}

export async function POST(request: NextRequest) {
  try {
    const body: DevicePairRequest = await request.json();
    const { pair_code, device_info } = body;

    if (!pair_code) {
      return NextResponse.json({
        success: false,
        error: 'pair_code is required'
      }, { status: 400 });
    }

    // Clean up the pair code format (remove dashes and handle different formats)
    let cleanPairCode = pair_code.replace(/[-\s]/g, '').toUpperCase();
    
    // Handle different pair code formats
    if (cleanPairCode.length === 12) {
      // Format: 0A9903C86460 -> 0A99-03C8-6460
      cleanPairCode = cleanPairCode.match(/.{1,4}/g)?.join('-') || cleanPairCode;
    }

    // Find gym with matching pair code
    const gym = await prisma.gym.findFirst({
      where: {
        pairCode: {
          equals: cleanPairCode,
          mode: 'insensitive'
        }
      },
      select: {
        id: true,
        name: true,
        pairCode: true
      }
    });

    if (!gym) {
      return NextResponse.json({
        success: false,
        error: 'Invalid or expired pair code'
      }, { status: 404 });
    }

    // Check if there's already a bridge deployment for this gym
    let deployment = await prisma.bridgeDeployment.findFirst({
      where: { gymId: gym.id },
      orderBy: { createdAt: 'desc' }
    });

    if (deployment) {
      // If already paired and active, return existing credentials
      if (deployment.status === 'active') {
        return NextResponse.json({
          success: true,
          device_id: deployment.deviceId,
          device_key: deployment.deviceKey,
          gym_id: gym.id,
          gym_name: gym.name,
          server_url: process.env.NEXT_PUBLIC_APP_URL || 'https://repset.onezy.in'
        });
      }

      // Update existing deployment
      deployment = await prisma.bridgeDeployment.update({
        where: { id: deployment.id },
        data: {
          status: 'installed',
          installedAt: new Date(),
          lastHeartbeat: new Date(),
          systemInfo: device_info as any
        }
      });
    } else {
      // Create new bridge deployment
      const deviceId = `bridge_${gym.id}_${crypto.randomBytes(8).toString('hex')}`;
      const deviceKey = crypto.randomBytes(32).toString('hex');

      deployment = await prisma.bridgeDeployment.create({
        data: {
          gymId: gym.id,
          deviceId,
          deviceKey,
          pairCode: cleanPairCode,
          status: 'installed',
          installedAt: new Date(),
          lastHeartbeat: new Date(),
          platform: device_info?.platform || 'windows',
          version: device_info?.version || '1.1.0',
          systemInfo: device_info as any
        }
      });
    }

    // Create a simulator device immediately after pairing (since no physical devices are discovered yet)
    const existingSimulator = await prisma.bridgeDevice.findFirst({
      where: {
        deploymentId: deployment.id,
        deviceType: 'simulator'
      }
    });

    if (!existingSimulator) {
      const simulatorDeviceId = `simulator_${deployment.gymId}_${Date.now()}`;
      await prisma.bridgeDevice.create({
        data: {
          deploymentId: deployment.id,
          gymId: deployment.gymId,
          deviceId: simulatorDeviceId,
          deviceKey: `${deployment.deviceKey}_simulator`,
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
      console.log(`Created simulator device during pairing for deployment ${deployment.id}`);
    }

    // Send immediate heartbeat after successful pairing
    try {
      // Simulate immediate heartbeat by updating deployment status
      await prisma.bridgeDeployment.update({
        where: { id: deployment.id },
        data: {
          status: 'active',
          lastHeartbeat: new Date(),
          version: device_info?.version || '1.1.0'
        }
      });

      // Update simulator device status to ONLINE immediately
      const simulatorDevice = await prisma.bridgeDevice.findFirst({
        where: {
          deploymentId: deployment.id,
          deviceType: 'simulator'
        }
      });

      if (simulatorDevice) {
        await prisma.bridgeDevice.update({
          where: { id: simulatorDevice.id },
          data: {
            status: 'ONLINE',
            lastSeen: new Date()
          }
        });
      }

      console.log(`Immediate heartbeat sent for deployment ${deployment.id}`);
    } catch (heartbeatError) {
      console.error('Failed to send immediate heartbeat:', heartbeatError);
      // Don't fail the pairing if heartbeat fails
    }

    // Return successful pairing response (compatible with bridge client expectations)
    return NextResponse.json({
      success: true,
      device_id: deployment.deviceId,
      device_key: deployment.deviceKey,
      gym_id: gym.id,
      gym_name: gym.name,
      server_url: process.env.NEXT_PUBLIC_APP_URL || 'https://repset.onezy.in',
      immediate_heartbeat: true
    });

  } catch (error) {
    console.error('Device pairing error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error during pairing'
    }, { status: 500 });
  }
}