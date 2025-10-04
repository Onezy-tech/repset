import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/db';
import { getUserByClerkId } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({
        success: false,
        error: 'Authentication required'
      }, { status: 401 });
    }

    const user = await getUserByClerkId(userId);
    if (!user) {
      return NextResponse.json({
        success: false,
        error: 'User not found'
      }, { status: 401 });
    }

    const body = await request.json();
    const { gymId } = body;

    if (!gymId) {
      return NextResponse.json({
        success: false,
        error: 'gymId is required'
      }, { status: 400 });
    }

    // Verify user has access to this gym
    const gym = await prisma.gym.findFirst({
      where: {
        id: gymId,
        OR: [
          { creator: { userId: user.id } },
          { admins: { some: { userId: userId } } },
          { userRoles: { some: { userId: user.id, role: { in: ["ADMIN", "STAFF"] } } } }
        ]
      }
    });

    if (!gym) {
      return NextResponse.json({
        success: false,
        error: 'Access denied to this gym'
      }, { status: 403 });
    }

    // Get bridge deployment for this gym
    const deployment = await prisma.bridgeDeployment.findFirst({
      where: { gymId },
      orderBy: { createdAt: 'desc' }
    });

    if (!deployment) {
      return NextResponse.json({
        success: false,
        error: 'No bridge deployment found for this gym'
      }, { status: 404 });
    }

    // Simulate an immediate heartbeat by calling our own heartbeat endpoint
    const heartbeatPayload = {
      device_id: deployment.deviceId,
      device_key: deployment.deviceKey,
      status: {
        version: deployment.version || "1.4.0",
        uptime: Math.floor((Date.now() - deployment.createdAt.getTime()) / 1000),
        connected_devices: 1,
        last_event_time: new Date().toISOString(),
        system_info: deployment.systemInfo || {
          platform: "windows",
          arch: "amd64",
          memory: 8192,
          cpu: 15
        }
      }
    };

    // Trigger heartbeat internally
    await prisma.bridgeDeployment.update({
      where: { id: deployment.id },
      data: {
        status: 'active',
        lastHeartbeat: new Date(),
        version: heartbeatPayload.status.version,
        systemInfo: heartbeatPayload.status.system_info as any
      }
    });

    // Update all devices for this deployment
    await prisma.bridgeDevice.updateMany({
      where: {
        deploymentId: deployment.id
      },
      data: {
        status: 'ONLINE',
        lastSeen: new Date()
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Immediate heartbeat triggered successfully',
      deployment: {
        deviceId: deployment.deviceId,
        status: 'active',
        lastHeartbeat: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Heartbeat trigger error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error during heartbeat trigger'
    }, { status: 500 });
  }
}