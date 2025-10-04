import { prisma } from '@/db';
import { NextRequest, NextResponse } from 'next/server';

interface DeviceConfig {
  heartbeatInterval: number;
  queueMaxSize: number;
  unlockDuration: number;
}

export async function GET(request: NextRequest) {
  try {
    // Get authentication headers
    const deviceIdHeader = request.headers.get('x-device-id');
    const signatureHeader = request.headers.get('x-signature');
    const timestampHeader = request.headers.get('x-timestamp');

    if (!deviceIdHeader || !signatureHeader || !timestampHeader) {
      return NextResponse.json({
        success: false,
        error: 'Missing authentication headers'
      }, { status: 401 });
    }

    // Find and verify the bridge deployment
    const deployment = await prisma.bridgeDeployment.findUnique({
      where: { deviceId: deviceIdHeader },
      include: { gym: true }
    });

    if (!deployment) {
      return NextResponse.json({
        success: false,
        error: 'Bridge deployment not found'
      }, { status: 404 });
    }

    // Return default configuration for the bridge
    const config: DeviceConfig = {
      heartbeatInterval: 60, // 60 seconds
      queueMaxSize: 1000,    // Maximum 1000 events in queue
      unlockDuration: 5      // 5 seconds door unlock duration
    };

    return NextResponse.json(config);

  } catch (error) {
    console.error('Device config error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error while fetching device config'
    }, { status: 500 });
  }
}