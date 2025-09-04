import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/db';

// Delete a fingerprint enrollment
export async function DELETE(
  request: NextRequest,
  { params }: { params: { enrollmentId: string } }
) {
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

    const { enrollmentId } = params;

    // Find the enrollment and verify it belongs to this device
    const enrollment = await prisma.fingerprintEnrollment.findUnique({
      where: { id: enrollmentId },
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

    if (!enrollment) {
      return NextResponse.json({
        error: 'Enrollment not found',
        message: 'The specified fingerprint enrollment does not exist'
      }, { status: 404 });
    }

    if (enrollment.bridgeDeviceId !== bridgeDevice.id) {
      return NextResponse.json({
        error: 'Access denied',
        message: 'This enrollment belongs to a different device'
      }, { status: 403 });
    }

    // Delete the enrollment
    await prisma.fingerprintEnrollment.delete({
      where: { id: enrollmentId }
    });

    console.log(`Fingerprint enrollment deleted: ${enrollmentId} for user ${enrollment.user.name}`);

    return NextResponse.json({
      success: true,
      message: 'Fingerprint enrollment deleted successfully',
      deletedEnrollment: {
        id: enrollment.id,
        externalUserId: enrollment.externalUserId,
        user: enrollment.user
      }
    });

  } catch (error) {
    console.error('Error deleting fingerprint enrollment:', error);
    return NextResponse.json({
      error: 'Internal server error',
      message: 'Failed to delete fingerprint enrollment'
    }, { status: 500 });
  }
}

// Update a fingerprint enrollment (e.g., activate/deactivate)
export async function PATCH(
  request: NextRequest,
  { params }: { params: { enrollmentId: string } }
) {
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

    const { enrollmentId } = params;
    const body = await request.json();

    // Find the enrollment and verify it belongs to this device
    const enrollment = await prisma.fingerprintEnrollment.findUnique({
      where: { id: enrollmentId }
    });

    if (!enrollment) {
      return NextResponse.json({
        error: 'Enrollment not found',
        message: 'The specified fingerprint enrollment does not exist'
      }, { status: 404 });
    }

    if (enrollment.bridgeDeviceId !== bridgeDevice.id) {
      return NextResponse.json({
        error: 'Access denied',
        message: 'This enrollment belongs to a different device'
      }, { status: 403 });
    }

    // Update the enrollment
    const updatedEnrollment = await prisma.fingerprintEnrollment.update({
      where: { id: enrollmentId },
      data: {
        isActive: body.isActive !== undefined ? body.isActive : enrollment.isActive,
        // Add other updatable fields as needed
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

    console.log(`Fingerprint enrollment updated: ${enrollmentId}`);

    return NextResponse.json({
      success: true,
      message: 'Fingerprint enrollment updated successfully',
      enrollment: {
        id: updatedEnrollment.id,
        externalUserId: updatedEnrollment.externalUserId,
        fingerIndex: updatedEnrollment.fingerIndex,
        quality: updatedEnrollment.quality,
        enrolledAt: updatedEnrollment.enrolledAt,
        lastUsedAt: updatedEnrollment.lastUsedAt,
        isActive: updatedEnrollment.isActive,
        user: updatedEnrollment.user
      }
    });

  } catch (error) {
    console.error('Error updating fingerprint enrollment:', error);
    return NextResponse.json({
      error: 'Internal server error',
      message: 'Failed to update fingerprint enrollment'
    }, { status: 500 });
  }
}