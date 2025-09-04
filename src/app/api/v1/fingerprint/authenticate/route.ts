import { prisma } from '@/db';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const authenticateFingerprintSchema = z.object({
  externalUserId: z.string(), // Hardware-specific ID from fingerprint device
  eventType: z.enum(['ENTRY', 'EXIT']).default('ENTRY'),
  timestamp: z.string().optional(),
  confidence: z.number().min(0).max(100).optional(), // Match confidence score
});

// Authenticate user via fingerprint and create check-in/check-out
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
    console.log('Fingerprint authentication request:', JSON.stringify(body, null, 2));

    const validatedData = authenticateFingerprintSchema.parse(body);
    const timestamp = validatedData.timestamp ? new Date(validatedData.timestamp) : new Date();

    // Find the fingerprint enrollment
    const enrollment = await prisma.fingerprintEnrollment.findUnique({
      where: {
        externalUserId_bridgeDeviceId: {
          externalUserId: validatedData.externalUserId,
          bridgeDeviceId: bridgeDevice.id
        }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            userRoles: {
              where: { gymId: bridgeDevice.gymId },
              select: { role: true }
            }
          }
        }
      }
    });

    if (!enrollment || !enrollment.isActive) {
      return NextResponse.json({
        error: 'Fingerprint not recognized',
        message: 'No active enrollment found for this fingerprint',
        shouldEnroll: true // Hint that enrollment might be needed
      }, { status: 404 });
    }

    // Update last used timestamp
    await prisma.fingerprintEnrollment.update({
      where: { id: enrollment.id },
      data: { lastUsedAt: timestamp }
    });

    const user = enrollment.user;

    if (validatedData.eventType === 'ENTRY') {
      // Check if user already has an active session
      const activeSession = await prisma.attendance.findFirst({
        where: {
          userId: user.id,
          gymId: bridgeDevice.gymId,
          checkOutAt: null
        },
        orderBy: {
          checkInAt: 'desc'
        }
      });

      if (activeSession) {
        return NextResponse.json({
          error: 'Already checked in',
          message: `${user.name} is already checked in`,
          user: {
            id: user.id,
            name: user.name,
            email: user.email
          },
          activeSession: {
            id: activeSession.id,
            checkInAt: activeSession.checkInAt
          }
        }, { status: 409 });
      }

      // Create new check-in record
      const attendance = await prisma.attendance.create({
        data: {
          userId: user.id,
          gymId: bridgeDevice.gymId,
          bridgeDeviceId: bridgeDevice.id,
          checkInAt: timestamp,
          source: 'MANUAL' // You may want to add 'FINGERPRINT' to your enum
        }
      });

      console.log(`User ${user.name} (${user.id}) checked in via fingerprint at ${timestamp}`);

      return NextResponse.json({
        success: true,
        message: `Welcome ${user.name}! Check-in successful`,
        eventType: 'ENTRY',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.userRoles[0]?.role
        },
        attendance: {
          id: attendance.id,
          checkInAt: attendance.checkInAt
        },
        authentication: {
          method: 'FINGERPRINT',
          confidence: validatedData.confidence,
          externalUserId: validatedData.externalUserId
        }
      });

    } else if (validatedData.eventType === 'EXIT') {
      // Find the most recent check-in without check-out
      const activeSession = await prisma.attendance.findFirst({
        where: {
          userId: user.id,
          gymId: bridgeDevice.gymId,
          checkOutAt: null
        },
        orderBy: {
          checkInAt: 'desc'
        }
      });

      if (!activeSession) {
        return NextResponse.json({
          error: 'No active session',
          message: `${user.name} is not currently checked in`,
          user: {
            id: user.id,
            name: user.name,
            email: user.email
          }
        }, { status: 404 });
      }

      // Update the attendance record with check-out time
      const updatedAttendance = await prisma.attendance.update({
        where: { id: activeSession.id },
        data: { 
          checkOutAt: timestamp 
        }
      });

      const duration = Math.round((timestamp.getTime() - activeSession.checkInAt.getTime()) / 1000 / 60);

      console.log(`User ${user.name} (${user.id}) checked out via fingerprint at ${timestamp}`);

      return NextResponse.json({
        success: true,
        message: `Goodbye ${user.name}! Check-out successful`,
        eventType: 'EXIT',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.userRoles[0]?.role
        },
        attendance: {
          id: updatedAttendance.id,
          checkInAt: updatedAttendance.checkInAt,
          checkOutAt: updatedAttendance.checkOutAt,
          duration: duration
        },
        authentication: {
          method: 'FINGERPRINT',
          confidence: validatedData.confidence,
          externalUserId: validatedData.externalUserId
        }
      });
    } else {
      return NextResponse.json({
        error: 'Invalid event type',
        message: 'Event type must be either ENTRY or EXIT'
      }, { status: 400 });
    }

  } catch (error) {
    console.error('Error authenticating fingerprint:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json({
        error: 'Invalid request data',
        details: error.errors
      }, { status: 400 });
    }

    return NextResponse.json({
      error: 'Internal server error',
      message: 'Failed to authenticate fingerprint'
    }, { status: 500 });
  }
}

// Get fingerprint authentication history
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
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    // Get recent fingerprint authentications (via attendance records)
    const recentAuthentications = await prisma.attendance.findMany({
      where: {
        bridgeDeviceId: bridgeDevice.id,
        // You might want to add a field to track authentication method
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
      orderBy: {
        checkInAt: 'desc'
      },
      take: limit,
      skip: offset
    });

    return NextResponse.json({
      success: true,
      authentications: recentAuthentications.map(auth => ({
        id: auth.id,
        user: auth.user,
        checkInAt: auth.checkInAt,
        checkOutAt: auth.checkOutAt,
        duration: auth.checkOutAt && auth.checkInAt 
          ? Math.round((auth.checkOutAt.getTime() - auth.checkInAt.getTime()) / 1000 / 60)
          : null
      })),
      pagination: {
        limit,
        offset,
        hasMore: recentAuthentications.length === limit
      }
    });

  } catch (error) {
    console.error('Error getting authentication history:', error);
    return NextResponse.json({
      error: 'Internal server error',
      message: 'Failed to get authentication history'
    }, { status: 500 });
  }
}