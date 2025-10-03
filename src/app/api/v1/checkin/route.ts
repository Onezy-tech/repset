import { prisma } from '@/db';
import { NextRequest, NextResponse } from 'next/server';
import { authenticateDevice } from '../../../../lib/middleware/device-auth';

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

export async function POST(request: NextRequest) {
  try {
    // Authenticate device using HMAC signature
    const authResult = await authenticateDevice(request);

    if (!authResult.success) {
      return NextResponse.json({
        error: authResult.error
      }, { status: authResult.status || 401 });
    }

    const { device } = authResult;
    if (!device) {
      return NextResponse.json({
        error: 'Authentication failed'
      }, { status: 401 });
    }

    const { body: bodyText } = authResult;
    if (!bodyText) {
      return NextResponse.json({
        error: 'Missing request body'
      }, { status: 400 });
    }

    // Parse request body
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
        await prisma.bridgeEvent.create({
          data: {
            deploymentId: device.deployment.id,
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
              gymId: device.gymId
            },
            include: { user: true }
          });

          if (fingerprint) {
            if (event.eventType === 'check_in') {
              // Check if user is already checked in
              const existingAttendance = await prisma.attendance.findFirst({
                where: {
                  userId: fingerprint.userId,
                  gymId: device.gymId,
                  checkOutAt: null
                },
                orderBy: { checkInAt: 'desc' }
              });

              if (!existingAttendance) {
                await prisma.attendance.create({
                  data: {
                    userId: fingerprint.userId,
                    gymId: device.gymId,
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
                  gymId: device.gymId,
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