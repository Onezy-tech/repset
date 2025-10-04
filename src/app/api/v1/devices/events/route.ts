import { prisma } from '@/db';
import { NextRequest, NextResponse } from 'next/server';

// Bridge device event endpoint - receives events from bridge devices
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        console.log('Bridge event received:', body);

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

        // Process the event based on type
        const { eventType, eventData } = body;

        switch (eventType) {
            case 'MEMBER_ENTRY':
            case 'MEMBER_EXIT':
                await handleMemberEvent(bridgeDevice.gymId, bridgeDevice.id, eventType, eventData);
                break;
            case 'DEVICE_STATUS':
                await handleDeviceStatus(bridgeDevice.id, eventData);
                break;
            case 'HEARTBEAT':
                await handleHeartbeat(bridgeDevice.id);
                break;
            default:
                console.log('Unknown event type:', eventType);
        }

        return NextResponse.json({
            success: true,
            message: 'Event processed successfully'
        });

    } catch (error) {
        console.error('Error processing bridge event:', error);
        return NextResponse.json({
            error: 'Internal server error',
            message: 'Failed to process bridge event'
        }, { status: 500 });
    }
}

async function handleMemberEvent(gymId: string, bridgeDeviceId: string, eventType: string, eventData: any) {
    try {
        const { memberId, timestamp } = eventData;

        if (eventType === 'MEMBER_ENTRY') {
            // Record check-in
            await prisma.attendance.create({
                data: {
                    userId: memberId,
                    gymId,
                    bridgeDeviceId,
                    checkInAt: new Date(timestamp),
                    source: 'MANUAL' // This could be 'BRIDGE' if you add that option to the enum
                }
            });
        } else if (eventType === 'MEMBER_EXIT') {
            // Find the most recent check-in without check-out and update it
            const recentAttendance = await prisma.attendance.findFirst({
                where: {
                    userId: memberId,
                    gymId,
                    checkOutAt: null
                },
                orderBy: {
                    checkInAt: 'desc'
                }
            });

            if (recentAttendance) {
                await prisma.attendance.update({
                    where: { id: recentAttendance.id },
                    data: { checkOutAt: new Date(timestamp) }
                });
            }
        }

        console.log(`Member ${eventType} processed for member ${memberId}`);
    } catch (error) {
        console.error('Error handling member event:', error);
    }
}

async function handleDeviceStatus(bridgeDeviceId: string, eventData: any) {
    try {
        const { status, metadata } = eventData;

        await prisma.bridgeDevice.update({
            where: { id: bridgeDeviceId },
            data: {
                status,
                updatedAt: new Date()
            }
        });

        console.log(`Device status updated to: ${status}`);
    } catch (error) {
        console.error('Error handling device status:', error);
    }
}

async function handleHeartbeat(bridgeDeviceId: string) {
    try {
        await prisma.bridgeDevice.update({
            where: { id: bridgeDeviceId },
            data: { updatedAt: new Date() }
        });

        console.log('Device heartbeat recorded');
    } catch (error) {
        console.error('Error handling heartbeat:', error);
    }
}