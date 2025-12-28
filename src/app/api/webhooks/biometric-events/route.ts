import { prisma } from '@/db';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Webhook endpoint for biometric hardware events
 * Called by the external Traffic Control Server when hardware events occur
 */

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { type, userId, biometricId, fingerprintId, gymId, timestamp, secret } = body;

        // Verify webhook secret
        if (secret !== process.env.BIOMETRIC_WEBHOOK_SECRET) {
            return NextResponse.json(
                { error: 'Invalid webhook secret' },
                { status: 401 }
            );
        }

        console.log(`Biometric webhook received: ${type} for user ${userId} at gym ${gymId}`);

        // Handle different event types
        switch (type) {
            case 'ENROLLMENT_SUCCESS':
            case 'ENROLL_FINGERPRINT_SUCCESS':
            case 'ENROLL_FACE_SUCCESS':
                // For enrollment, we need both userId and biometricId/fingerprintId
                const deviceId = biometricId || fingerprintId;
                await handleEnrollmentSuccess(userId, deviceId, gymId, type, timestamp);
                break;

            case 'ATTENDANCE':
                // For attendance, biometricId is the device ID used to identify the user
                await handleAttendance(biometricId || fingerprintId, gymId, timestamp);
                break;

            case 'ENROLL_FINGERPRINT_FAILED':
            case 'ENROLL_FACE_FAILED':
                await handleEnrollmentFailure(userId, gymId, type, timestamp);
                break;

            case 'UNAUTHORIZED_ACCESS':
                await handleUnauthorizedAccess(biometricId || fingerprintId, gymId, timestamp);
                break;

            default:
                console.log(`Unknown event type: ${type}`);
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Biometric webhook error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

async function handleEnrollmentSuccess(userId: string, deviceBiometricId: string, gymId: string, type: string, timestamp?: string) {
    try {
        const enrollmentType = type === 'ENROLL_FINGERPRINT_SUCCESS' ? 'FINGERPRINT' : 'FACE';

        // Validate inputs
        if (!userId) {
            console.error('Missing userId in enrollment success');
            return;
        }

        if (!deviceBiometricId) {
            console.error('Missing biometricId/fingerprintId in enrollment success');
            return;
        }

        const biometricId = parseInt(deviceBiometricId);

        if (isNaN(biometricId)) {
            console.error('Invalid biometric ID:', deviceBiometricId);
            return;
        }

        // Find user by database userId
        let user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!user) {
            console.error(`User not found with ID ${userId}, cannot complete enrollment`);
            // Log failed enrollment
            await prisma.securityAuditLog.create({
                data: {
                    userId: 'SYSTEM',
                    action: 'BIOMETRIC_ENROLLMENT_FAILED',
                    resource: 'USER',
                    resourceId: userId,
                    gymId: gymId,
                    result: 'DENIED',
                    reason: `${enrollmentType} enrollment failed: User ${userId} not found. Biometric ID: ${biometricId}`,
                    ipAddress: 'biometric-device',
                    userAgent: 'biometric-webhook',
                    severity: 'MEDIUM',
                    metadata: {
                        userId: userId,
                        biometricId: biometricId,
                        enrollmentType: enrollmentType,
                        timestamp: timestamp || new Date().toISOString(),
                        status: 'USER_NOT_FOUND'
                    }
                }
            });
            return;
        }

        // Update user's biometricId
        user = await prisma.user.update({
            where: { id: userId },
            data: { biometricId: biometricId }
        });

        // Log successful enrollment
        await prisma.securityAuditLog.create({
            data: {
                userId: user.id,
                action: 'BIOMETRIC_ENROLLMENT',
                resource: 'USER',
                resourceId: user.id,
                gymId: gymId,
                result: 'ALLOWED',
                reason: `${enrollmentType} enrollment successful for ${user.name || user.email}. Biometric ID: ${biometricId}`,
                ipAddress: 'biometric-device',
                userAgent: 'biometric-webhook',
                severity: 'LOW',
                metadata: {
                    biometricId: biometricId,
                    enrollmentType: enrollmentType,
                    timestamp: timestamp || new Date().toISOString()
                }
            }
        });

        console.log(`✅ Enrollment successful for user ${user.id} (${user.name}) with biometric ID ${biometricId}`);
    } catch (error) {
        console.error('Error handling enrollment success:', error);
    }
}

async function handleAttendance(userId: string, gymId: string, timestamp?: string) {
    try {
        const biometricId = parseInt(userId);

        if (isNaN(biometricId)) {
            console.error('Invalid biometric ID:', userId);
            return;
        }

        // Find user by biometricId
        const user = await prisma.user.findUnique({
            where: { biometricId: biometricId },
            select: { id: true, name: true, email: true }
        });

        if (!user) {
            // Log unknown biometric ID
            await prisma.securityAuditLog.create({
                data: {
                    userId: 'UNKNOWN',
                    action: 'BIOMETRIC_PUNCH_FAILED',
                    resource: 'ATTENDANCE',
                    resourceId: biometricId.toString(),
                    gymId: gymId,
                    result: 'DENIED',
                    reason: `Unknown biometric ID attempted access: ${biometricId}`,
                    ipAddress: 'biometric-device',
                    userAgent: 'biometric-webhook',
                    severity: 'MEDIUM',
                    metadata: {
                        biometricId: biometricId,
                        timestamp: timestamp || new Date().toISOString()
                    }
                }
            });
            return;
        }

        // Check for duplicate check-in (within last 5 minutes)
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
        const recentCheckIn = await prisma.attendance.findFirst({
            where: {
                userId: user.id,
                gymId: gymId,
                checkInAt: { gte: fiveMinutesAgo }
            }
        });

        if (recentCheckIn) {
            console.log(`Duplicate check-in detected for user ${user.id}, skipping`);
            return;
        }

        // Create attendance record
        const attendance = await prisma.attendance.create({
            data: {
                userId: user.id,
                gymId: gymId,
                checkInAt: timestamp ? new Date(timestamp) : new Date(),
                source: 'BIOMETRIC'
            }
        });

        // Log to SecurityAuditLog
        await prisma.securityAuditLog.create({
            data: {
                userId: user.id,
                action: 'BIOMETRIC_PUNCH',
                resource: 'ATTENDANCE',
                resourceId: attendance.id,
                gymId: gymId,
                result: 'ALLOWED',
                reason: `Biometric check-in successful for ${user.name || user.email}`,
                ipAddress: 'biometric-device',
                userAgent: 'biometric-webhook',
                severity: 'LOW',
                metadata: {
                    biometricId: biometricId,
                    attendanceId: attendance.id,
                    checkInTime: attendance.checkInAt.toISOString()
                }
            }
        });

        console.log(`✅ Attendance created for user ${user.id}`);
    } catch (error) {
        console.error('Error handling attendance:', error);
    }
}

async function handleEnrollmentFailure(userId: string, gymId: string, type: string, timestamp?: string) {
    try {
        const enrollmentType = type === 'ENROLL_FINGERPRINT_FAILED' ? 'FINGERPRINT' : 'FACE';
        const biometricId = parseInt(userId);

        await prisma.securityAuditLog.create({
            data: {
                userId: 'SYSTEM',
                action: 'BIOMETRIC_ENROLLMENT_FAILED',
                resource: 'USER',
                resourceId: biometricId.toString(),
                gymId: gymId,
                result: 'DENIED',
                reason: `${enrollmentType} enrollment failed for biometric ID: ${biometricId}`,
                ipAddress: 'biometric-device',
                userAgent: 'biometric-webhook',
                severity: 'LOW',
                metadata: {
                    biometricId: biometricId,
                    enrollmentType: enrollmentType,
                    timestamp: timestamp || new Date().toISOString()
                }
            }
        });

        console.log(`❌ Enrollment failure logged for biometric ID ${biometricId}`);
    } catch (error) {
        console.error('Error handling enrollment failure:', error);
    }
}

async function handleUnauthorizedAccess(userId: string, gymId: string, timestamp?: string) {
    try {
        const biometricId = parseInt(userId);

        await prisma.securityAuditLog.create({
            data: {
                userId: 'UNKNOWN',
                action: 'UNAUTHORIZED_ACCESS',
                resource: 'ATTENDANCE',
                resourceId: biometricId.toString(),
                gymId: gymId,
                result: 'DENIED',
                reason: `Unauthorized biometric access attempt: ${biometricId}`,
                ipAddress: 'biometric-device',
                userAgent: 'biometric-webhook',
                severity: 'HIGH',
                metadata: {
                    biometricId: biometricId,
                    timestamp: timestamp || new Date().toISOString()
                }
            }
        });

        console.log(`🚫 Unauthorized access logged for biometric ID ${biometricId}`);
    } catch (error) {
        console.error('Error handling unauthorized access:', error);
    }
}
