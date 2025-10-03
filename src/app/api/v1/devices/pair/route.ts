import { prisma } from '@/db';
import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';

interface DevicePairRequest {
  pairCode: string;
  deviceInfo?: {
    hostname?: string;
    platform?: string;
    version?: string;
    tier?: string;
  };
}

export async function POST(request: NextRequest) {
  try {
    const body: DevicePairRequest = await request.json();
    const { pairCode, deviceInfo } = body;

    if (!pairCode) {
      return NextResponse.json({
        error: 'Invalid or expired pair code'
      }, { status: 400 });
    }

    // Clean up the pair code format (remove dashes and handle different formats)
    let cleanPairCode = pairCode.replace(/[-\s]/g, '').toUpperCase();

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
        pairCode: true,
        updatedAt: true
      }
    });

    if (!gym) {
      return NextResponse.json({
        error: 'Invalid or expired pair code'
      }, { status: 400 });
    }

    // Check if pair code is expired (30 minutes from last update)
    const pairCodeAge = Date.now() - gym.updatedAt.getTime();
    const thirtyMinutes = 30 * 60 * 1000; // 30 minutes in milliseconds

    if (pairCodeAge > thirtyMinutes) {
      return NextResponse.json({
        error: 'Invalid or expired pair code'
      }, { status: 400 });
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
          deviceId: deployment.deviceId,
          deviceKey: deployment.deviceKey,
          config: {
            heartbeatInterval: 60,
            queueMaxSize: 10000,
            unlockDuration: 3000
          }
        });
      }

      // Update existing deployment
      deployment = await prisma.bridgeDeployment.update({
        where: { id: deployment.id },
        data: {
          status: 'installed',
          installedAt: new Date(),
          lastHeartbeat: new Date(),
          systemInfo: deviceInfo as any
        }
      });
    } else {
      // Create new bridge deployment
      const deviceId = `gym_${gym.id}_bridge_${crypto.randomBytes(4).toString('hex')}`;
      const deviceKey = `sk_live_${crypto.randomBytes(16).toString('hex')}`;

      deployment = await prisma.bridgeDeployment.create({
        data: {
          gymId: gym.id,
          deviceId,
          deviceKey,
          pairCode: cleanPairCode,
          status: 'installed',
          installedAt: new Date(),
          lastHeartbeat: new Date(),
          platform: deviceInfo?.platform || 'windows',
          version: deviceInfo?.version || '1.1.0',
          systemInfo: deviceInfo as any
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
          version: deviceInfo?.version || '1.1.0'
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

    // Return successful pairing response (matches your specification)
    return NextResponse.json({
      deviceId: deployment.deviceId,
      deviceKey: deployment.deviceKey,
      config: {
        heartbeatInterval: 60,
        queueMaxSize: 10000,
        unlockDuration: 3000
      }
    });

  } catch (error) {
    console.error('Device pairing error:', error);
    return NextResponse.json({
      error: 'Internal server error during pairing'
    }, { status: 500 });
  }
}