import { prisma } from '@/db';
import { generateDeviceCredentials } from '@/lib/device-auth';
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
  let body: DevicePairRequest | undefined;

  try {
    body = await request.json();
    if (!body) {
      return NextResponse.json({
        error: 'Invalid request body'
      }, { status: 400 });
    }

    const { pairCode, deviceInfo } = body;

    // Validate request structure
    if (!pairCode || !deviceInfo) {
      return NextResponse.json({
        error: 'Missing pairCode or deviceInfo'
      }, { status: 400 });
    }

    // 1. VALIDATE PAIR CODE
    console.log('Validating pair code:', pairCode);

    const pairRecord = await prisma.pairCode.findUnique({
      where: { code: pairCode },
      include: { gym: true }
    });

    console.log('Pair record found:', pairRecord ? {
      id: pairRecord.id,
      used: pairRecord.used,
      expiresAt: pairRecord.expiresAt,
      gymId: pairRecord.gymId
    } : null);

    if (!pairRecord) {
      console.log('Pair code not found in database');
      return NextResponse.json({
        error: 'Invalid pair code'
      }, { status: 400 });
    }

    if (pairRecord.used) {
      console.log('Pair code already used');
      return NextResponse.json({
        error: 'Pair code already used'
      }, { status: 400 });
    }

    if (pairRecord.expiresAt < new Date()) {
      console.log('Pair code expired at:', pairRecord.expiresAt);
      return NextResponse.json({
        error: 'Pair code expired'
      }, { status: 400 });
    }

    // 2. GENERATE DEVICE CREDENTIALS
    const { deviceId, deviceKey } = generateDeviceCredentials(pairRecord.gymId);

    // 3. STORE DEVICE RECORD
    // Note: In a production system, you would store a hashed version of the key
    // and implement a proper key derivation system for HMAC verification.
    // For now, storing the plain key for compatibility with existing system.
    console.log('Creating/updating bridge deployment for gymId:', pairRecord.gymId, 'deviceId:', deviceId);

    // Check if deployment already exists for this gym
    const existingDeployment = await prisma.bridgeDeployment.findUnique({
      where: { gymId: pairRecord.gymId }
    });

    let deployment;
    if (existingDeployment) {
      console.log('Existing deployment found, updating with new credentials:', existingDeployment.id);
      // Update existing deployment with new credentials
      deployment = await prisma.bridgeDeployment.update({
        where: { gymId: pairRecord.gymId },
        data: {
          deviceId,
          deviceKey: deviceKey, // Store plain key for HMAC verification
          status: 'active',
          platform: deviceInfo?.platform || 'windows',
          version: deviceInfo?.version || '1.0.0',
          installedAt: new Date(), // Reset installation time for new pairing
          lastHeartbeat: new Date(),
          systemInfo: deviceInfo ? JSON.stringify({
            hostname: deviceInfo.hostname || undefined,
            platform: deviceInfo.platform || 'windows',
            version: deviceInfo.version || '1.0.0',
            tier: deviceInfo.tier || 'normal'
          }) : undefined
        }
      });
      console.log('Bridge deployment updated successfully:', deployment.id);
    } else {
      console.log('No existing deployment, creating new one');
      // Create new deployment
      deployment = await prisma.bridgeDeployment.create({
        data: {
          gymId: pairRecord.gymId,
          deviceId,
          deviceKey: deviceKey, // Store plain key for HMAC verification
          status: 'active',
          platform: deviceInfo?.platform || 'windows',
          version: deviceInfo?.version || '1.0.0',
          installedAt: new Date(),
          lastHeartbeat: new Date(),
          systemInfo: deviceInfo ? JSON.stringify({
            hostname: deviceInfo.hostname || undefined,
            platform: deviceInfo.platform || 'windows',
            version: deviceInfo.version || '1.0.0',
            tier: deviceInfo.tier || 'normal'
          }) : undefined
        }
      });
      console.log('Bridge deployment created successfully:', deployment.id);
    }

    // 4. MARK PAIR CODE AS USED
    console.log('Marking pair code as used:', pairRecord.id);

    await prisma.pairCode.update({
      where: { id: pairRecord.id },
      data: {
        used: true,
        usedAt: new Date(),
        deviceId: deviceId
      }
    });

    console.log('Pair code marked as used successfully');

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
    console.error('Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      pairCode: body?.pairCode || 'unknown'
    });
    return NextResponse.json({
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? (error instanceof Error ? error.message : 'Unknown error') : undefined
    }, { status: 500 });
  }
}