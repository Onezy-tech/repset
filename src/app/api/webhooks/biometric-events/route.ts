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
        const { type, userId, biometricId, fingerprintId, gymId, timestamp, matchScore } = body;

        // Log the full request body for debugging
        console.log('🔔 Webhook received:', JSON.stringify(body, null, 2));

        // Use fingerprintId or biometricId (webhook sends fingerprintId)
        const deviceBiometricId = fingerprintId || biometricId;

        console.log(`✅ Biometric webhook received: ${type} for user ${userId || deviceBiometricId} at gym ${gymId}`);

        // Handle different event types
        switch (type) {
            case 'ENROLLMENT_SUCCESS':
            case 'ENROLL_FINGERPRINT_SUCCESS':
            case 'ENROLL_FACE_SUCCESS':
                // For enrollment, we need both userId and biometricId/fingerprintId
                const result = await handleEnrollmentSuccess(userId, deviceBiometricId, gymId, type, timestamp);

                if (result && !result.success) {
                    return NextResponse.json(
                        {
                            success: false,
                            error: result.error,
                            message: result.message
                        },
                        { status: 400 }
                    );
                }
                break;

            case 'ATTENDANCE':
                // For attendance, fingerprintId/biometricId is the device ID used to identify the user
                await handleAttendance(deviceBiometricId, gymId, timestamp, matchScore);
                break;

            case 'ENROLL_FINGERPRINT_FAILED':
            case 'ENROLL_FACE_FAILED':
                await handleEnrollmentFailure(userId, gymId, type, timestamp);
                break;

            case 'UNAUTHORIZED_ACCESS':
                await handleUnauthorizedAccess(deviceBiometricId, gymId, timestamp);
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

        console.log(`🔍 Looking up member with ID: ${userId}`);

        // Update member profile's biometricId (userId from webhook is actually memberId)
        const memberProfile = await prisma.memberProfile.update({
            where: { id: userId },
            data: { biometricId: biometricId }
        }).catch(() => null);

        if (!memberProfile) {
            console.error(`❌ Member not found with ID ${userId}, cannot complete enrollment`);
            console.error(`⚠️ This usually means:`);
            console.error(`   1. Member was deleted from database`);
            console.error(`   2. Wrong database environment (prod vs preview)`);
            console.error(`   3. Member ID mismatch between systems`);

            // Return error response so the socket server knows enrollment failed
            return {
                success: false,
                error: 'MEMBER_NOT_FOUND',
                message: `Member ${userId} does not exist in database`
            };
        }

        console.log(`✅ Member profile updated successfully with biometric ID: ${biometricId}`);

        // Log successful enrollment
        await prisma.securityAuditLog.create({
            data: {
                userId: memberProfile.userId,
                action: 'BIOMETRIC_ENROLLMENT',
                resource: 'MEMBER',
                resourceId: memberProfile.id,
                gymId: gymId,
                result: 'ALLOWED',
                reason: `${enrollmentType} enrollment successful. Biometric ID: ${biometricId}`,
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

        console.log(`✅ Enrollment successful for member ${memberProfile.id} with biometric ID ${biometricId}`);

        return { success: true };
    } catch (error) {
        console.error('❌ Error handling enrollment success:', error);
        return {
            success: false,
            error: 'INTERNAL_ERROR',
            message: error instanceof Error ? error.message : 'Unknown error occurred'
        };
    }
}

async function handleAttendance(biometricId: string, gymId: string, timestamp?: string, matchScore?: number) {
    try {
        if (!biometricId || biometricId.trim() === '') {
            console.error('❌ Invalid biometric ID:', biometricId);
            return;
        }

        console.log(`🔍 Processing attendance for biometric ID: ${biometricId}`);

        // Initialize BiometricAttendanceService
        const biometricService = new BiometricAttendanceService(prisma);

        // Process check-in using unified service
        const result = await biometricService.processCheckIn({
            biometricId,
            gymId,
            timestamp: timestamp ? new Date(timestamp) : undefined,
            matchScore,
        });

        if (result.success) {
            console.log(`✅ Biometric check-in successful for ${result.user.name} (${result.userType})`);
        } else if (result.isDuplicate) {
            console.log(`⚠️ Duplicate check-in detected for ${result.user.name}, skipping`);
        }
    } catch (error) {
        console.error('❌ Error handling biometric attendance:', error);
        // Log the full error for debugging
        if (error instanceof Error) {
            console.error('Error details:', error.message);
            console.error('Stack trace:', error.stack);
        }
    }
}

async function handleEnrollmentFailure(userId: string, gymId: string, type: string, timestamp?: string) {
    try {
        const enrollmentType = type === 'ENROLL_FINGERPRINT_FAILED' ? 'FINGERPRINT' : 'FACE';
        const biometricId = userId;

        console.log(`❌ Enrollment failure for biometric ID ${biometricId}`);
        // Cannot log to SecurityAuditLog without a valid userId due to foreign key constraint
        // Consider creating a separate FailedEnrollmentLog table if you need to track these
    } catch (error) {
        console.error('Error handling enrollment failure:', error);
    }
}

async function handleUnauthorizedAccess(userId: string, gymId: string, timestamp?: string) {
    try {
        const biometricId = userId;

        console.log(`🚫 Unauthorized access attempt for biometric ID ${biometricId}`);
        // Cannot log to SecurityAuditLog without a valid userId due to foreign key constraint
        // Consider creating a separate UnauthorizedAccessLog table if you need to track these
    } catch (error) {
        console.error('Error handling unauthorized access:', error);
    }
}
