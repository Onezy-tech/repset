import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/db';

export async function GET(
  request: NextRequest,
  { params }: { params: { deviceId: string } }
) {
  try {
    const { deviceId } = params;

    if (!deviceId) {
      return NextResponse.json({
        success: false,
        error: 'deviceId parameter is required'
      }, { status: 400 });
    }

    // Find the simulator device
    const device = await prisma.bridgeDevice.findFirst({
      where: { 
        deviceId: deviceId,
        deviceType: 'simulator'
      }
    });

    if (!device) {
      return NextResponse.json({
        success: false,
        error: 'Simulator device not found'
      }, { status: 404 });
    }

    // Define available commands and sample events
    const availableCommands = [
      'check_in',
      'check_out', 
      'fingerprint_enroll',
      'access_denied',
      'device_error'
    ];

    const sampleEvents = [
      {
        event_type: 'check_in',
        description: 'Simulate a member checking in',
        sample_payload: {
          device_id: deviceId,
          device_key: device.deviceKey,
          event_type: 'check_in',
          user_data: {
            external_user_id: 'FP001',
            fingerprint_id: 'FP001',
            user_name: 'John Doe'
          },
          additional_data: {
            confidence_score: 95
          }
        }
      },
      {
        event_type: 'check_out',
        description: 'Simulate a member checking out',
        sample_payload: {
          device_id: deviceId,
          device_key: device.deviceKey,
          event_type: 'check_out',
          user_data: {
            external_user_id: 'FP001',
            fingerprint_id: 'FP001',
            user_name: 'John Doe'
          }
        }
      },
      {
        event_type: 'access_denied',
        description: 'Simulate access denied event',
        sample_payload: {
          device_id: deviceId,
          device_key: device.deviceKey,
          event_type: 'access_denied',
          user_data: {
            external_user_id: 'UNKNOWN',
            fingerprint_id: 'UNKNOWN'
          },
          additional_data: {
            reason: 'Fingerprint not recognized',
            error_code: 'FP_NOT_FOUND'
          }
        }
      },
      {
        event_type: 'fingerprint_enroll',
        description: 'Simulate fingerprint enrollment',
        sample_payload: {
          device_id: deviceId,
          device_key: device.deviceKey,
          event_type: 'fingerprint_enroll',
          user_data: {
            external_user_id: 'FP002',
            fingerprint_id: 'FP002',
            user_name: 'Jane Smith'
          },
          additional_data: {
            confidence_score: 98,
            template_quality: 'excellent'
          }
        }
      },
      {
        event_type: 'device_error',
        description: 'Simulate device error',
        sample_payload: {
          device_id: deviceId,
          device_key: device.deviceKey,
          event_type: 'device_error',
          user_data: {},
          additional_data: {
            reason: 'Fingerprint sensor malfunction',
            error_code: 'SENSOR_ERROR'
          }
        }
      }
    ];

    return NextResponse.json({
      success: true,
      device: {
        id: device.id,
        deviceId: device.deviceId,
        status: device.status as string,
        lastSeen: device.lastSeen?.toISOString(),
        capabilities: device.capabilities,
        available_commands: availableCommands,
        sample_events: sampleEvents
      }
    });

  } catch (error) {
    console.error('Simulator info error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error while fetching simulator info'
    }, { status: 500 });
  }
}