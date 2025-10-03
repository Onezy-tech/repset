import { prisma } from '@/db';
import { authenticateDevice } from '@/lib/middleware/device-auth';
import { NextRequest, NextResponse } from 'next/server';

interface HeartbeatRequest {
  status: string;
  tier?: string;
  queueDepth?: number;
  lastEventTime?: string;
  systemInfo?: {
    cpuUsage?: number;
    memoryUsage?: number;
    diskSpace?: number;
    platform?: string;
    arch?: string;
    memory?: number;
    cpu?: number;
  };
}

export async function POST(request: NextRequest) {
  try {
    // Authenticate device using HMAC signature
    const authResult = await authenticateDevice(request);

    if (!authResult.success) {
      return NextResponse.json({
        error: authResult.error
      }, { status: authResult.status || 401 });
    }

    const { device, body: bodyText } = authResult;
    if (!device || !bodyText) {
      return NextResponse.json({
        error: 'Authentication failed'
      }, { status: 401 });
    }

    // Parse request body
    const body: HeartbeatRequest = JSON.parse(bodyText);
    const { status, tier, queueDepth, lastEventTime, systemInfo } = body;

    // Update device last seen and status
    await prisma.bridgeDeployment.update({
      where: { deviceId: device.deviceId },
      data: {
        lastHeartbeat: new Date(),
        status: 'active', // Always set to active on successful heartbeat
        systemInfo: systemInfo ? {
          ...systemInfo,
          tier: tier,
          queueDepth: queueDepth,
          lastEventTime: lastEventTime ? new Date(lastEventTime) : null
        } as any : undefined
      }
    });

    return NextResponse.json({
      success: true
    });

  } catch (error) {
    console.error('Heartbeat failed:', error);
    return NextResponse.json({
      error: 'Heartbeat failed'
    }, { status: 500 });
  }
}