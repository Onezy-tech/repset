import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/db';
import { z } from 'zod';

const heartbeatSchema = z.object({
  status: z.enum(['ONLINE', 'OFFLINE', 'ERROR', 'MAINTENANCE']).default('ONLINE'),
  version: z.string().optional(),
  uptime: z.number().optional(),
  lastSeen: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

// Device heartbeat endpoint - v1 API
export async function POST(request: NextRequest) {
  try {
    // Extract device authentication from headers
    const deviceId = request.headers.get('X-Device-ID');
    const deviceKey = request.headers.get('X-Device-Key');

    if (!deviceId || !deviceKey) {
      return NextResponse.json({ 
        error: 'Missing device credentials',
        message: 'Device ID and Device Key are required in headers'
      }, { status: 401 });
    }

    // Verify device credentials
    const bridgeDevice = await prisma.bridgeDevice.findUnique({
      where: { deviceId },
      include: { gym: true }
    });

    if (!bridgeDevice || bridgeDevice.deviceKey !== deviceKey) {
      return NextResponse.json({ 
        error: 'Invalid device credentials',
        message: 'Device not found or invalid credentials'
      }, { status: 403 });
    }

    const body = await request.json();
    console.log('Heartbeat received from device:', deviceId);

    const validatedData = heartbeatSchema.parse(body);
    const timestamp = validatedData.lastSeen ? new Date(validatedData.lastSeen) : new Date();

    // Update device status and last seen timestamp
    const updatedDevice = await prisma.bridgeDevice.update({
      where: { deviceId },
      data: {
        status: validatedData.status,
        version: validatedData.version || bridgeDevice.version,
        updatedAt: timestamp,
        // You may want to add a metadata field to store additional info
      }
    });

    // Optional: Log heartbeat for monitoring
    console.log(`Heartbeat processed for device ${deviceId}: status=${validatedData.status}, uptime=${validatedData.uptime}s`);

    return NextResponse.json({
      success: true,
      message: 'Heartbeat received',
      serverTime: new Date().toISOString(),
      deviceStatus: updatedDevice.status,
      config: {
        heartbeatInterval: 60, // seconds
        updateCheckInterval: 300, // 5 minutes
        // Add any dynamic config updates here
      }
    });

  } catch (error) {
    console.error('Error processing heartbeat:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json({
        error: 'Invalid heartbeat data',
        details: error.errors
      }, { status: 400 });
    }

    return NextResponse.json({
      error: 'Internal server error',
      message: 'Failed to process heartbeat'
    }, { status: 500 });
  }
}

// Get device heartbeat status
export async function GET(request: NextRequest) {
  try {
    // Extract device authentication from headers
    const deviceId = request.headers.get('X-Device-ID');
    const deviceKey = request.headers.get('X-Device-Key');

    if (!deviceId || !deviceKey) {
      return NextResponse.json({ 
        error: 'Missing device credentials',
        message: 'Device ID and Device Key are required in headers'
      }, { status: 401 });
    }

    // Verify device credentials
    const bridgeDevice = await prisma.bridgeDevice.findUnique({
      where: { deviceId },
      include: { 
        gym: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    if (!bridgeDevice || bridgeDevice.deviceKey !== deviceKey) {
      return NextResponse.json({ 
        error: 'Invalid device credentials',
        message: 'Device not found or invalid credentials'
      }, { status: 403 });
    }

    // Calculate time since last heartbeat
    const now = new Date();
    const lastSeen = bridgeDevice.updatedAt;
    const secondsSinceLastSeen = Math.round((now.getTime() - lastSeen.getTime()) / 1000);
    
    // Consider device offline if no heartbeat for more than 5 minutes
    const isOnline = secondsSinceLastSeen < 300;

    return NextResponse.json({
      success: true,
      device: {
        id: bridgeDevice.deviceId,
        hostname: bridgeDevice.hostname,
        status: bridgeDevice.status,
        version: bridgeDevice.version,
        platform: bridgeDevice.platform,
        tier: bridgeDevice.tier,
        gym: bridgeDevice.gym,
        lastSeen: lastSeen.toISOString(),
        secondsSinceLastSeen,
        isOnline,
        createdAt: bridgeDevice.createdAt.toISOString(),
      },
      serverTime: now.toISOString(),
    });

  } catch (error) {
    console.error('Error getting device status:', error);
    return NextResponse.json({
      error: 'Internal server error',
      message: 'Failed to get device status'
    }, { status: 500 });
  }
}
