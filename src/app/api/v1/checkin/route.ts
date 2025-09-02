import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/db';
import { z } from 'zod';

const checkinSchema = z.object({
  memberId: z.string(),
  gymId: z.string(),
  rfidTag: z.string().optional(),
  qrCode: z.string().optional(),
  eventType: z.enum(['ENTRY', 'EXIT']).default('ENTRY'),
  timestamp: z.string().optional(),
});

// Member check-in/check-out endpoint - v1 API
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
    console.log('Check-in request received:', JSON.stringify(body, null, 2));

    const validatedData = checkinSchema.parse(body);
    const timestamp = validatedData.timestamp ? new Date(validatedData.timestamp) : new Date();

    // Verify the member exists and has access to this gym
    const member = await prisma.user.findFirst({
      where: {
        id: validatedData.memberId,
        userRoles: {
          some: {
            gymId: validatedData.gymId,
            role: 'MEMBER'
          }
        }
      },
      include: {
        userRoles: {
          where: { gymId: validatedData.gymId }
        }
      }
    });

    if (!member) {
      return NextResponse.json({
        error: 'Member not found',
        message: 'Member does not exist or does not have access to this gym'
      }, { status: 404 });
    }

    // Verify the gym matches the device's gym
    if (validatedData.gymId !== bridgeDevice.gymId) {
      return NextResponse.json({
        error: 'Gym mismatch',
        message: 'The specified gym does not match the device\'s assigned gym'
      }, { status: 403 });
    }

    if (validatedData.eventType === 'ENTRY') {
      // Check if member already has an active session
      const activeSession = await prisma.attendance.findFirst({
        where: {
          userId: validatedData.memberId,
          gymId: validatedData.gymId,
          checkOutAt: null
        },
        orderBy: {
          checkInAt: 'desc'
        }
      });

      if (activeSession) {
        return NextResponse.json({
          error: 'Already checked in',
          message: 'Member is already checked in',
          activeSession: {
            id: activeSession.id,
            checkInAt: activeSession.checkInAt
          }
        }, { status: 409 });
      }

      // Create new check-in record
      const attendance = await prisma.attendance.create({
        data: {
          userId: validatedData.memberId,
          gymId: validatedData.gymId,
          bridgeDeviceId: bridgeDevice.id,
          checkInAt: timestamp,
          source: 'MANUAL' // You may want to add 'BRIDGE' to your enum
        }
      });

      console.log(`Member ${validatedData.memberId} checked in at ${timestamp}`);

      return NextResponse.json({
        success: true,
        message: 'Check-in successful',
        attendance: {
          id: attendance.id,
          checkInAt: attendance.checkInAt,
          member: {
            id: member.id,
            name: member.name,
            email: member.email
          }
        }
      });

    } else if (validatedData.eventType === 'EXIT') {
      // Find the most recent check-in without check-out
      const activeSession = await prisma.attendance.findFirst({
        where: {
          userId: validatedData.memberId,
          gymId: validatedData.gymId,
          checkOutAt: null
        },
        orderBy: {
          checkInAt: 'desc'
        }
      });

      if (!activeSession) {
        return NextResponse.json({
          error: 'No active session',
          message: 'Member is not currently checked in'
        }, { status: 404 });
      }

      // Update the attendance record with check-out time
      const updatedAttendance = await prisma.attendance.update({
        where: { id: activeSession.id },
        data: { 
          checkOutAt: timestamp 
        }
      });

      console.log(`Member ${validatedData.memberId} checked out at ${timestamp}`);

      return NextResponse.json({
        success: true,
        message: 'Check-out successful',
        attendance: {
          id: updatedAttendance.id,
          checkInAt: updatedAttendance.checkInAt,
          checkOutAt: updatedAttendance.checkOutAt,
          duration: updatedAttendance.checkOutAt && updatedAttendance.checkInAt 
            ? Math.round((updatedAttendance.checkOutAt.getTime() - updatedAttendance.checkInAt.getTime()) / 1000 / 60)
            : null,
          member: {
            id: member.id,
            name: member.name,
            email: member.email
          }
        }
      });
    }

  } catch (error) {
    console.error('Error processing check-in:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json({
        error: 'Invalid request data',
        details: error.errors
      }, { status: 400 });
    }

    return NextResponse.json({
      error: 'Internal server error',
      message: 'Failed to process check-in request'
    }, { status: 500 });
  }
}

// Get member's current status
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
    const memberId = searchParams.get('memberId');
    const gymId = searchParams.get('gymId');

    if (!memberId || !gymId) {
      return NextResponse.json({
        error: 'Missing parameters',
        message: 'memberId and gymId are required'
      }, { status: 400 });
    }

    // Verify the gym matches the device's gym
    if (gymId !== bridgeDevice.gymId) {
      return NextResponse.json({
        error: 'Gym mismatch',
        message: 'The specified gym does not match the device\'s assigned gym'
      }, { status: 403 });
    }

    // Get member's current status
    const activeSession = await prisma.attendance.findFirst({
      where: {
        userId: memberId,
        gymId: gymId,
        checkOutAt: null
      },
      orderBy: {
        checkInAt: 'desc'
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    return NextResponse.json({
      success: true,
      isCheckedIn: !!activeSession,
      activeSession: activeSession ? {
        id: activeSession.id,
        checkInAt: activeSession.checkInAt,
        duration: Math.round((new Date().getTime() - activeSession.checkInAt.getTime()) / 1000 / 60),
        member: activeSession.user
      } : null
    });

  } catch (error) {
    console.error('Error getting member status:', error);
    return NextResponse.json({
      error: 'Internal server error',
      message: 'Failed to get member status'
    }, { status: 500 });
  }
}
