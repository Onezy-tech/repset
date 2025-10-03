import { prisma } from '@/db';
import { createHmac, timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';

interface CheckinEvent {
  eventId: string;
  externalUserId: string;
  timestamp: string;
  eventType: string;
  isSimulated: boolean;
  deviceId: string;
}

interface CheckinRequest {
  events: CheckinEvent[];
}

function verifyHMACSignature(payload: string, signature: string | undefined, deviceKey: string): boolean {
  try {
    if (!signature) return false;

    const expectedSignature = createHmac('sha256', deviceKey)
      .update(payload)
      .digest('hex');

    // Remove any prefix from signature (e.g., "HMAC-SHA256 device_id:")
    const cleanSignature = signature.includes(':') ? signature.split(':')[1] : signature;

    if (!cleanSignature) return false;

    return timingSafeEqual(
      Buffer.from(expectedSignature, 'hex'),
      Buffer.from(cleanSignature, 'hex')
    );
  } catch (error) {
    console.error('HMAC verification error:', error);
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get authentication headers
    const authHeader = request.headers.get('authorization');

    if (!authHeader || !authHeader.startsWith('HMAC-SHA256 ')) {
      return NextResponse.json({
        error: 'Missing or invalid authorization header'
      }, { status: 401 });
    }

    // Parse Authorization header: "HMAC-SHA256 device_id:signature"
    const authParts = authHeader.replace('HMAC-SHA256 ', '').split(':');
    if (authParts.length !== 2) {
      return NextResponse.json({
        error: 'Invalid authorization header format'
      }, { status: 401 });
    }

    const [deviceId, signature] = authParts;

    // Find and verify the bridge deployment
    const deployment = await prisma.bridgeDeployment.findUnique({
      where: { deviceId },
      include: { gym: true }
    });

    if (!deployment) {
      return NextResponse.json({
        error: 'Bridge deployment not found'
      }, { status: 404 });
    }

    // Get request body for signature verification
    const bodyText = await request.text();

    // Verify HMAC signature
    if (!verifyHMACSignature(bodyText, signature, deployment.deviceKey)) {
      return NextResponse.json({
        error: 'Invalid signature'
      }, { status: 401 });
    }

    // Parse the verified body
    const body: CheckinRequest = JSON.parse(bodyText);
    const { events } = body;

    if (!events || !Array.isArray(events)) {
      return NextResponse.json({
        error: 'events array is required'
      }, { status: 400 });
    }

    let processedEvents = 0;

    // Process each check-in event
    for (const event of events) {
      try {
        // Create bridge event
        const bridgeEvent = await prisma.bridgeEvent.create({
          data: {
            deploymentId: deployment.id,
            eventType: event.eventType,
            externalUserId: event.externalUserId,
            deviceInfo: {
              deviceId: event.deviceId,
              deviceType: 'bridge',
              simulated: event.isSimulated
            } as any,
            rawData: {
              eventId: event.eventId,
              timestamp: event.timestamp,
              isSimulated: event.isSimulated
            } as any,
            timestamp: new Date(event.timestamp),
            status: 'success'
          }
        });

        // Try to create attendance record if it's a check-in/check-out event
        if (event.eventType === 'check_in' || event.eventType === 'check_out') {
          // Try to find the user by external ID
          const fingerprint = await prisma.fingerprintEnrollment.findFirst({
            where: {
              externalUserId: event.externalUserId,
              gymId: deployment.gymId
            },
            include: { user: true }
          });

          if (fingerprint) {
            if (event.eventType === 'check_in') {
              // Check if user is already checked in
              const existingAttendance = await prisma.attendance.findFirst({
                where: {
                  userId: fingerprint.userId,
                  gymId: deployment.gymId,
                  checkOutAt: null
                },
                orderBy: { checkInAt: 'desc' }
              });

              if (!existingAttendance) {
                await prisma.attendance.create({
                  data: {
                    userId: fingerprint.userId,
                    gymId: deployment.gymId,
                    checkInAt: new Date(event.timestamp),
                    source: 'MANUAL' // Using valid enum value
                  }
                });
              }
            } else if (event.eventType === 'check_out') {
              // Find the most recent check-in to update
              const existingAttendance = await prisma.attendance.findFirst({
                where: {
                  userId: fingerprint.userId,
                  gymId: deployment.gymId,
                  checkOutAt: null
                },
                orderBy: { checkInAt: 'desc' }
              });

              if (existingAttendance) {
                await prisma.attendance.update({
                  where: { id: existingAttendance.id },
                  data: {
                    checkOutAt: new Date(event.timestamp)
                  }
                });
              }
            }
          }
        }

        processedEvents++;
      } catch (eventError) {
        console.error(`Failed to process event ${event.eventId}:`, eventError);
        // Continue with other events
      }
    }

    return NextResponse.json({
      processed_events: processedEvents,
      total_events: events.length
    });

  } catch (error) {
    console.error('Checkin processing error:', error);
    return NextResponse.json({
      error: 'Internal server error during checkin processing'
    }, { status: 500 });
  }
}