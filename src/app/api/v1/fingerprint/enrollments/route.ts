import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/db';

// Get all fingerprint enrollments for a device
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
      include: { gym: true }
    });

    if (!bridgeDevice || bridgeDevice.deviceKey !== deviceKey) {
      return NextResponse.json({ 
        error: 'Invalid device credentials',
        message: 'Device not found or invalid credentials'
      }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get('includeInactive') === 'true';

    // Get all enrollments for this device
    const enrollments = await prisma.fingerprintEnrollment.findMany({
      where: {
        bridgeDeviceId: bridgeDevice.id,
        ...(includeInactive ? {} : { isActive: true })
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: [
        { enrolledAt: 'desc' }
      ]
    });

    return NextResponse.json({
      success: true,
      enrollments: enrollments.map(enrollment => ({
        id: enrollment.id,
        externalUserId: enrollment.externalUserId,
        fingerIndex: enrollment.fingerIndex,
        quality: enrollment.quality,
        enrolledAt: enrollment.enrolledAt,
        lastUsedAt: enrollment.lastUsedAt,
        isActive: enrollment.isActive,
        user: enrollment.user
      })),
      device: {
        id: bridgeDevice.deviceId,
        hostname: bridgeDevice.hostname
      },
      gym: {
        id: bridgeDevice.gym.id,
        name: bridgeDevice.gym.name
      }
    });

  } catch (error) {
    console.error('Error getting fingerprint enrollments:', error);
    return NextResponse.json({
      error: 'Internal server error',
      message: 'Failed to get fingerprint enrollments'
    }, { status: 500 });
  }
}