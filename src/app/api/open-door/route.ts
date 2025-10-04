import { prisma } from '@/db';
import { NextRequest, NextResponse } from 'next/server';
import { authenticateDevice } from '../../../lib/middleware/device-auth';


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

        // Log the door open event
        await prisma.bridgeEvent.create({
            data: {
                deploymentId: device.deployment.id,
                eventType: 'door_open_remote',
                externalUserId: 'system',
                deviceInfo: {
                    deviceId: device.deviceId,
                    deviceType: 'bridge',
                    simulated: false
                } as any,
                rawData: {
                    action: 'remote_door_open',
                    timestamp: new Date().toISOString(),
                    source: 'platform'
                } as any,
                timestamp: new Date(),
                status: 'success'
            }
        });

        console.log(`🚪 Remote door open triggered for device ${device.deviceId}`);

        return NextResponse.json({
            success: true,
            message: 'Door opened successfully'
        });

    } catch (error) {
        console.error('Door open error:', error);
        return NextResponse.json({
            success: false,
            error: 'Internal server error during door open'
        }, { status: 500 });
    }
}