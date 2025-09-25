import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/db';
import { z } from 'zod';

const enrollFingerprintSchema = z.object({
  userId: z.string(),
  externalUserId: z.string(), // Hardware-specific ID from fingerprint device
  fingerIndex: z.number().min(0).max(9), // 0-9 for 10 fingers
  quality: z.number().min(0).max(100).optional(),
  fingerprintTemplate: z.string().optional(), // Encrypted template for backup
});

// Enroll a user's fingerprint via bridge device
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
    console.log('Fingerprint enrollment request:', JSON.stringify(body, null, 2));

    const validatedData = enrollFingerprintSchema.parse(body);

    // Verify the user exists and has access to this gym
    const user = await prisma.user.findFirst({
      where: {
        id: validatedData.userId,
        userRoles: {
          some: {
            gymId: bridgeDevice.gymId,
            role: { in: ['MEMBER', 'STAFF', 'ADMIN'] }
          }
        }
      }
    });

    if (!user) {
      return NextResponse.json({
        error: 'User not found',
        message: 'User does not exist or does not have access to this gym'
      }, { status: 404 });
    }

    // Check if this external user ID is already enrolled on this device
    const existingEnrollment = await prisma.fingerprintEnrollment.findUnique({
      where: {
        externalUserId_bridgeDeviceId: {
          externalUserId: validatedData.externalUserId,
          bridgeDeviceId: bridgeDevice.id
        }
      }
    });

    if (existingEnrollment) {
      return NextResponse.json({
        error: 'Fingerprint already enrolled',
        message: 'This fingerprint ID is already registered on this device',
        existingEnrollment: {
          id: existingEnrollment.id,
          userId: existingEnrollment.userId,
          enrolledAt: existingEnrollment.enrolledAt
        }
      }, { status: 409 });
    }

    // SIMULATE REALISTIC ENROLLMENT PROCESS
    console.log('🔄 Starting fingerprint enrollment simulation...');
    
    // Simulate device communication delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Simulate enrollment process with potential failure
    const enrollmentSuccess = Math.random() > 0.1; // 90% success rate
    
    if (!enrollmentSuccess) {
      console.log('❌ Simulated enrollment failure');
      return NextResponse.json({
        error: 'Enrollment failed',
        message: 'Device could not capture fingerprint. Please try again.',
        details: {
          reason: 'poor_quality',
          suggestion: 'Clean finger and press firmly on the sensor'
        }
      }, { status: 422 });
    }

    // Simulate quality assessment
    const simulatedQuality = Math.floor(Math.random() * 30) + 70; // 70-100 quality
    
    console.log('✅ Simulated enrollment success with quality:', simulatedQuality);

    // Create fingerprint enrollment record
    const enrollment = await prisma.fingerprintEnrollment.create({
      data: {
        userId: validatedData.userId,
        gymId: bridgeDevice.gymId,
        deploymentId: bridgeDevice.deploymentId,
        bridgeDeviceId: bridgeDevice.id,
        externalUserId: validatedData.externalUserId,
        fingerIndex: validatedData.fingerIndex,
        quality: simulatedQuality, // Use simulated quality
        fingerprintTemplate: validatedData.fingerprintTemplate,
        enrolledAt: new Date(),
        isActive: true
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

    console.log(`✅ Fingerprint enrolled for user ${validatedData.userId} with external ID ${validatedData.externalUserId}`);

    return NextResponse.json({
      success: true,
      message: 'Fingerprint enrolled successfully',
      enrollment: {
        id: enrollment.id,
        externalUserId: enrollment.externalUserId,
        fingerIndex: enrollment.fingerIndex,
        quality: enrollment.quality,
        enrolledAt: enrollment.enrolledAt,
        user: enrollment.user
      },
      deviceResponse: {
        processingTime: '1.2s',
        quality: simulatedQuality,
        attempts: 1,
        deviceStatus: 'ready'
      }
    });

  } catch (error) {
    console.error('Error enrolling fingerprint:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json({
        error: 'Invalid request data',
        details: error.errors
      }, { status: 400 });
    }

    return NextResponse.json({
      error: 'Internal server error',
      message: 'Failed to enroll fingerprint'
    }, { status: 500 });
  }
}

// Get enrolled fingerprints for a user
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
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({
        error: 'Missing parameters',
        message: 'userId is required'
      }, { status: 400 });
    }

    // Get user's fingerprint enrollments for this device
    const enrollments = await prisma.fingerprintEnrollment.findMany({
      where: {
        userId: userId,
        bridgeDeviceId: bridgeDevice.id,
        isActive: true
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
        enrolledAt: 'desc'
      }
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
        user: enrollment.user
      }))
    });

  } catch (error) {
    
    return NextResponse.json({
      error: 'Internal server error',
      message: 'Failed to get fingerprint enrollments'
    }, { status: 500 });
  }
}