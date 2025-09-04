import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/db';
import { auth } from '@clerk/nextjs/server';
import { getUserByClerkId } from '@/lib/auth';

// Get device credentials for authenticated admin/staff
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        {
          error: "Unauthorized",
          message: "Authentication required",
        },
        { status: 401 }
      );
    }

    const user = await getUserByClerkId(userId);
    const internalUserId = user?.id;

    if (!internalUserId) {
      return NextResponse.json(
        {
          error: "Unauthorized",
          message: "User not found",
        },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { deviceId, gymId } = body;

    if (!deviceId || !gymId) {
      return NextResponse.json(
        {
          error: "Bad Request",
          message: "deviceId and gymId are required",
        },
        { status: 400 }
      );
    }

    // Verify user has access to this gym
    const gym = await prisma.gym.findFirst({
      where: {
        id: gymId,
        OR: [
          // Check if user is the creator (through AdminProfile)
          {
            creator: {
              userId: internalUserId,
            },
          },
          // Check if user has admin/staff role in this gym
          {
            userRoles: {
              some: {
                userId: internalUserId,
                role: {
                  in: ["ADMIN", "STAFF"],
                },
              },
            },
          },
        ],
      },
    });

    if (!gym) {
      return NextResponse.json(
        {
          error: "Forbidden",
          message: "Access denied to this gym",
        },
        { status: 403 }
      );
    }

    // Get device credentials
    const device = await prisma.bridgeDevice.findFirst({
      where: {
        deviceId: deviceId,
        gymId: gymId,
        status: 'PAIRED'
      },
      select: {
        deviceId: true,
        deviceKey: true,
        hostname: true,
        status: true
      }
    });

    if (!device) {
      return NextResponse.json(
        {
          error: "Device not found",
          message: "Bridge device not found or not paired",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      credentials: {
        deviceId: device.deviceId,
        deviceKey: device.deviceKey
      },
      device: {
        hostname: device.hostname,
        status: device.status
      }
    });

  } catch (error) {
    console.error('Error getting device credentials:', error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: "Failed to get device credentials",
      },
      { status: 500 }
    );
  }
}