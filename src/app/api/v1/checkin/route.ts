import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/db';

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
    // Get authentication headers
    const deviceIdHeader = request.headers.get('x-device-id');
    const signatureHeader = request.headers.get('x-signature');
    const timestampHeader = request.headers.get('x-timestamp');
    
    if (!deviceIdHeader || !signatureHeader || !timestampHeader) {
      return NextResponse.json({
        success: false,
        error: 'Missing authentication headers'
      }, { status: 401 });
    }

    // Find and verify the bridge deployment
    const deployment = await prisma.bridgeDeployment.findUnique({
      where: { deviceId: deviceIdHeader },
      include: { gym: true }
    });

    if (!deployment) {
      return NextResponse.json({
        success: false,
        error: 'Bridge deployment not found'
      }, { status: 404 });
    }

    const body: CheckinRequest = await request.json();
    const { events } = body;

    if (!events || !Array.isArray(events)) {
      return NextResponse.json({
        success: false,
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
      success: true,
      processed_events: processedEvents,
      total_events: events.length
    });

  } catch (error) {
    console.error('Checkin processing error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error during checkin processing'
    }, { status: 500 });
  }
}