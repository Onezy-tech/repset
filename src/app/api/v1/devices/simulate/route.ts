import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/db';

interface SimulateEventRequest {
  device_id: string;
  device_key: string;
  event_type: 'check_in' | 'check_out' | 'fingerprint_enroll' | 'access_denied' | 'device_error';
  user_data: {
    external_user_id?: string;
    fingerprint_id?: string;
    rfid_card?: string;
    pin_code?: string;
    user_name?: string;
  };
  additional_data?: {
    reason?: string;
    error_code?: string;
    confidence_score?: number;
  };
}

export async function POST(request: NextRequest) {
  try {
    const body: SimulateEventRequest = await request.json();
    const { device_id, device_key, event_type, user_data, additional_data } = body;

    if (!device_id || !device_key || !event_type) {
      return NextResponse.json({
        success: false,
        error: 'device_id, device_key, and event_type are required'
      }, { status: 400 });
    }

    // Find and verify the simulator device
    const device = await prisma.bridgeDevice.findFirst({
      where: { 
        deviceId: device_id,
        deviceType: 'simulator'
      },
      include: { 
        deployment: true,
        gym: true
      }
    });

    if (!device) {
      return NextResponse.json({
        success: false,
        error: 'Simulator device not found'
      }, { status: 404 });
    }

    // Verify device key
    if (device.deviceKey !== device_key) {
      return NextResponse.json({
        success: false,
        error: 'Invalid device key'
      }, { status: 401 });
    }

    // Create bridge event based on event type
    const eventData: any = {
      deploymentId: device.deploymentId,
      eventType: event_type,
      externalUserId: user_data.external_user_id,
      deviceInfo: {
        deviceId: device_id,
        deviceType: 'simulator',
        deviceModel: device.deviceModel,
        ipAddress: device.ipAddress
      },
      rawData: {
        user_data,
        additional_data,
        simulated: true,
        timestamp: new Date().toISOString()
      },
      timestamp: new Date(),
      status: 'success' as const
    };

    // Handle specific event types
    switch (event_type) {
      case 'check_in':
      case 'check_out':
        // For attendance events, we might want to create attendance records
        if (user_data.external_user_id) {
          // Try to find the user by external ID (fingerprint, RFID, etc.)
          const fingerprint = await prisma.fingerprintEnrollment.findFirst({
            where: {
              externalUserId: user_data.external_user_id,
              gymId: device.gymId
            },
            include: { user: true }
          });

          if (fingerprint) {
            // Create attendance record
            const existingAttendance = await prisma.attendance.findFirst({
              where: {
                userId: fingerprint.userId,
                gymId: device.gymId,
                checkOutAt: null
              },
              orderBy: { checkInAt: 'desc' }
            });

            if (event_type === 'check_in' && !existingAttendance) {
              await prisma.attendance.create({
                data: {
                  userId: fingerprint.userId,
                  gymId: device.gymId,
                  bridgeDeviceId: device.id,
                  checkInAt: new Date(),
                  source: 'MANUAL' // Using valid enum value
                }
              });
            } else if (event_type === 'check_out' && existingAttendance) {
              await prisma.attendance.update({
                where: { id: existingAttendance.id },
                data: {
                  checkOutAt: new Date()
                }
              });
            }

            eventData.userId = fingerprint.userId;
          }
        }
        break;

      case 'access_denied':
        eventData.status = 'failed' as const;
        eventData.errorMessage = additional_data?.reason || 'Access denied';
        break;

      case 'device_error':
        eventData.status = 'failed' as const;
        eventData.errorMessage = additional_data?.reason || 'Device error occurred';
        break;

      case 'fingerprint_enroll':
        // For enrollment events, we could create fingerprint enrollment records
        break;
    }

    // Create the bridge event
    const bridgeEvent = await prisma.bridgeEvent.create({
      data: eventData
    });

    // Update device last seen
    await prisma.bridgeDevice.update({
      where: { id: device.id },
      data: { lastSeen: new Date() }
    });

    return NextResponse.json({
      success: true,
      event_id: bridgeEvent.id,
      message: `Simulated ${event_type} event created successfully`
    });

  } catch (error) {
    console.error('Event simulation error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error during event simulation'
    }, { status: 500 });
  }
}