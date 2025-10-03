import { prisma } from '@/db';
import { NextRequest, NextResponse } from 'next/server';
import { generateDeviceCredentials } from '../../../../../lib/device-auth';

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

    // Validate request structure
    if (!pairCode || !deviceInfo) {
      return NextResponse.json({
        error: 'Missing pairCode or deviceInfo'
      }, { status: 400 });
    }

    // 1. VALIDATE PAIR CODE
    const pairRecord = await prisma.pairCode.findUnique({
      where: { code: pairCode },
      include: { gym: true }
    });

    if (!pairRecord || pairRecord.used || pairRecord.expiresAt < new Date()) {
      return NextResponse.json({
        error: 'Invalid or expired pair code'
      }, { status: 400 });
    }

    // 2. GENERATE DEVICE CREDENTIALS
    const { deviceId, deviceKey } = generateDeviceCredentials(pairRecord.gymId);

    // 3. STORE DEVICE RECORD
    // Note: In a production system, you would store a hashed version of the key
    // and implement a proper key derivation system for HMAC verification.
    // For now, storing the plain key for compatibility with existing system.
    const deployment = await prisma.bridgeDeployment.create({
      data: {
        gymId: pairRecord.gymId,
        deviceId,
        deviceKey: deviceKey, // Store plain key for HMAC verification
        pairCode: pairCode,
        status: 'active',
        platform: deviceInfo.platform || 'windows',
        version: deviceInfo.version || '1.0.0',
        installedAt: new Date(),
        lastHeartbeat: new Date(),
        systemInfo: {
          hostname: deviceInfo.hostname,
          platform: deviceInfo.platform,
          version: deviceInfo.version,
          tier: deviceInfo.tier
        } as any
      }
    });

    // 4. MARK PAIR CODE AS USED
    await prisma.pairCode.update({
      where: { id: pairRecord.id },
      data: {
        used: true,
        usedAt: new Date(),
        deviceId: deviceId
      }
    });

    // 5. RETURN DEVICE CREDENTIALS AND CONFIG
    return NextResponse.json({
      deviceId: deviceId,
      deviceKey: deviceKey, // Send plain key (only time it's sent!)
      config: {
        heartbeatInterval: 60,    // seconds
        queueMaxSize: 10000,      // max events in queue
        unlockDuration: 3000      // milliseconds
      }
    });

  } catch (error) {
    console.error('Pairing error:', error);
    return NextResponse.json({
      error: 'Internal server error'
    }, { status: 500 });
  }
}