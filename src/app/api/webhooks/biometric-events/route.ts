import { prisma } from '@/db';
import { BiometricAttendanceService } from '@/server/services/biometric/biometricAttendanceService';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Webhook endpoint for biometric hardware events
 * Called by the external Traffic Control Server when hardware events occur
 */

export async function POST(req: NextRequest) {
    try {
        // Get secret from header (more secure)
        const secret = req.headers.get('x-webhook-secret');
        const expectedSecret = process.env.BIOMETRIC_WEBHOOK_SECRET;

        // Debug logging
        console.log('🔍 Webhook Secret Verification:');
        console.log('  - Received secret:', secret ? `${secret.slice(0, 4)}...${secret.slice(-4)} (length: ${secret.length})` : 'NULL');
        console.log('  - Expected secret:', expectedSecret ? `${expectedSecret.slice(0, 4)}...${expectedSecret.slice(-4)} (length: ${expectedSecret.length})` : 'NULL/UNDEFINED');
        console.log('  - Match:', secret === expectedSecret);

        // Verify webhook secret
        if (!expectedSecret) {
            console.error('❌ BIOMETRIC_WEBHOOK_SECRET not configured in environment');
            return NextResponse.json(
                { error: 'Server configuration error' },
                { status: 500 }
            );
        }

        if (!secret) {
            console.error('❌ No webhook secret provided in request');
            return NextResponse.json(
                { error: 'Missing webhook secret' },
                { status: 401 }
            );
        }

        if (secret !== expectedSecret) {
            console.error('❌ Invalid webhook secret - mismatch');
            return NextResponse.json(
                { error: 'Invalid webhook secret' },
                { status: 401 }
            );
        }

        console.log('✅ Webhook secret verified successfully');

        const body = await req.json();
        const { type, userId, biometricId, fingerprintId, gymId, timestamp } = body;

        // Log the full request body for debugging
        console.log('🔔 Webhook received:', JSON.stringify(body, null, 2));

        console.log(`✅ Biometric webhook received: ${type} for user ${userId} at gym ${gymId}`);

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
            console.error('❌ Missing userId in enrollment success');
            return;
        }

        if (!deviceBiometricId) {
            console.error('❌ Missing biometricId/fingerprintId in enrollment success');
            return;
        }

        const biometricId = deviceBiometricId;

        if (!biometricId || biometricId.trim() === '') {
            console.error('❌ Invalid biometric ID:', deviceBiometricId);
            return;
        }

        console.log(`🔍 Looking up user with ID: ${userId}`);

        // Find user by database userId
        let user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!user) {
            console.error(`❌ User not found with ID ${userId}, cannot complete enrollment`);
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

        console.log(`✅ Found user: ${user.name} (${user.email})`);
        console.log(`📝 Updating user with biometric ID: ${biometricId}`);

        // Update user's biometricId
        user = await prisma.user.update({
            where: { id: userId },
            data: { biometricId: biometricId }
        });

        console.log(`✅ User updated successfully with biometric ID: ${biometricId}`);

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
        console.error('❌ Error handling enrollment success:', error);
    }
}

async function handleAttendance(userId: string, gymId: string, timestamp?: string) {
    try {
        const biometricId = userId;

        if (!biometricId || biometricId.trim() === '') {
            console.error('Invalid biometric ID:', userId);
            return;
        }

        // Initialize BiometricAttendanceService
        const biometricService = new BiometricAttendanceService(prisma);

        // Process check-in using unified service
        const result = await biometricService.processCheckIn({
            biometricId,
            gymId,
            timestamp: timestamp ? new Date(timestamp) : undefined,
        });

        if (result.success) {
            console.log(`✅ Biometric check-in successful for ${result.user.name} (${result.userType})`);
        } else if (result.isDuplicate) {
            console.log(`⚠️ Duplicate check-in detected for ${result.user.name}, skipping`);
        }
    } catch (error) {
        console.error('Error handling biometric attendance:', error);
    }
}

async function handleEnrollmentFailure(userId: string, gymId: string, type: string, timestamp?: string) {
    try {
        const enrollmentType = type === 'ENROLL_FINGERPRINT_FAILED' ? 'FINGERPRINT' : 'FACE';
        const biometricId = userId;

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
        const biometricId = userId;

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
