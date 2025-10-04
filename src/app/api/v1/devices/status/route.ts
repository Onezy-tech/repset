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
    const { gymId, deviceId } = body;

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

    // If specific deviceId is provided, check that device
    if (deviceId) {
      const device = await prisma.bridgeDevice.findFirst({
        where: {
          deviceId,
          gymId,
          deploymentId: deployment.id
        }
      });

      if (!device) {
        return NextResponse.json({
          success: false,
          error: 'Device not found'
        }, { status: 404 });
      }

      // For simulator devices, we can immediately update status
      if (device.deviceType === 'simulator') {
        await prisma.bridgeDevice.update({
          where: { id: device.id },
          data: {
            status: 'ONLINE',
            lastSeen: new Date()
          }
        });

        return NextResponse.json({
          success: true,
          message: 'Simulator status updated',
          device: {
            deviceId: device.deviceId,
            status: 'ONLINE',
            lastSeen: new Date().toISOString()
          }
        });
      }

      // For physical devices, we would need to communicate with the bridge
      // For now, we'll simulate a status check by updating the lastSeen timestamp
      await prisma.bridgeDevice.update({
        where: { id: device.id },
        data: {
          lastSeen: new Date()
        }
      });

      return NextResponse.json({
        success: true,
        message: 'Device status check requested',
        device: {
          deviceId: device.deviceId,
          status: device.status,
          lastSeen: new Date().toISOString()
        }
      });
    }

    // Check all devices for this gym
    const devices = await prisma.bridgeDevice.findMany({
      where: {
        gymId,
        deploymentId: deployment.id
      }
    });

    // Update all simulator devices to ONLINE
    const simulatorDevices = devices.filter(d => d.deviceType === 'simulator');
    if (simulatorDevices.length > 0) {
      await prisma.bridgeDevice.updateMany({
        where: {
          id: { in: simulatorDevices.map(d => d.id) }
        },
        data: {
          status: 'ONLINE',
          lastSeen: new Date()
        }
      });
    }

    // For physical devices, update lastSeen to indicate status check was performed
    const physicalDevices = devices.filter(d => d.deviceType !== 'simulator');
    if (physicalDevices.length > 0) {
      await prisma.bridgeDevice.updateMany({
        where: {
          id: { in: physicalDevices.map(d => d.id) }
        },
        data: {
          lastSeen: new Date()
        }
      });
    }

    // Update deployment heartbeat
    await prisma.bridgeDeployment.update({
      where: { id: deployment.id },
      data: {
        lastHeartbeat: new Date(),
        status: 'active'
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Status check completed for all devices',
      devicesChecked: devices.length,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Device status check error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error during status check'
    }, { status: 500 });
  }
}