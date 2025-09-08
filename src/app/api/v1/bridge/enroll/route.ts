import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const enrollmentRequestSchema = z.object({
  userId: z.string(),
  fingerIndex: z.number().min(0).max(9),
  timeout: z.number().default(30000), // 30 seconds default
});

// Start fingerprint enrollment process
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

    const body = await request.json();
    const validatedData = enrollmentRequestSchema.parse(body);

    console.log('🔄 Bridge enrollment request:', {
      deviceId,
      userId: validatedData.userId,
      fingerIndex: validatedData.fingerIndex
    });

    // Simulate enrollment process
    const enrollmentId = `enroll_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    return NextResponse.json({
      success: true,
      enrollmentId,
      message: 'Enrollment process started',
      instructions: {
        step: 1,
        message: 'Please place your finger on the sensor',
        timeout: validatedData.timeout,
        expectedFingerIndex: validatedData.fingerIndex
      },
      status: 'waiting_for_finger'
    });

  } catch (error) {
    console.error('Error starting enrollment:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json({
        error: 'Invalid request data',
        details: error.errors
      }, { status: 400 });
    }

    return NextResponse.json({
      error: 'Internal server error',
      message: 'Failed to start enrollment'
    }, { status: 500 });
  }
}

// Check enrollment status
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const enrollmentId = searchParams.get('enrollmentId');

    if (!enrollmentId) {
      return NextResponse.json({
        error: 'Missing enrollment ID'
      }, { status: 400 });
    }

    // Simulate enrollment progress
    const progress = Math.random();
    
    if (progress < 0.3) {
      return NextResponse.json({
        enrollmentId,
        status: 'waiting_for_finger',
        message: 'Please place your finger on the sensor',
        progress: 0
      });
    } else if (progress < 0.6) {
      return NextResponse.json({
        enrollmentId,
        status: 'capturing',
        message: 'Capturing fingerprint... Hold still',
        progress: 33
      });
    } else if (progress < 0.8) {
      return NextResponse.json({
        enrollmentId,
        status: 'processing',
        message: 'Processing fingerprint data...',
        progress: 66
      });
    } else if (progress < 0.9) {
      return NextResponse.json({
        enrollmentId,
        status: 'completed',
        message: 'Fingerprint enrolled successfully!',
        progress: 100,
        quality: Math.floor(Math.random() * 30) + 70,
        externalUserId: `fp_${Date.now()}`
      });
    } else {
      return NextResponse.json({
        enrollmentId,
        status: 'failed',
        message: 'Enrollment failed. Please try again.',
        progress: 0,
        error: 'poor_quality',
        suggestion: 'Clean your finger and press firmly'
      });
    }

  } catch (error) {
    console.error('Error checking enrollment status:', error);
    return NextResponse.json({
      error: 'Internal server error'
    }, { status: 500 });
  }
}