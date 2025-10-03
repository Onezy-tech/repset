import { prisma } from '@/db';
import { verifyDeviceSignature } from '@/lib/device-auth';
import { NextRequest, NextResponse } from 'next/server';

export interface AuthenticatedDevice {
    deviceId: string;
    gymId: string;
    deployment: {
        id: string;
        gymId: string;
        deviceId: string;
        status: string;
    };
}

export interface AuthenticatedRequest extends NextRequest {
    device?: AuthenticatedDevice;
}

export async function authenticateDevice(request: NextRequest): Promise<{
    success: boolean;
    device?: AuthenticatedDevice;
    error?: string;
    status?: number;
    body?: string;
}> {
    try {
        const authHeader = request.headers.get('authorization');

        if (!authHeader || !authHeader.startsWith('HMAC-SHA256 ')) {
            return {
                success: false,
                error: 'Missing or invalid authorization header',
                status: 401
            };
        }

        // Parse Authorization header: "HMAC-SHA256 device_id:signature"
        const authParts = authHeader.replace('HMAC-SHA256 ', '').split(':');
        if (authParts.length !== 2) {
            return {
                success: false,
                error: 'Invalid authorization header format',
                status: 401
            };
        }

        const [deviceId, signature] = authParts;

        // Find device deployment
        const deployment = await prisma.bridgeDeployment.findUnique({
            where: { deviceId },
            select: {
                id: true,
                gymId: true,
                deviceId: true,
                deviceKey: true,
                status: true
            }
        });

        if (!deployment) {
            return {
                success: false,
                error: 'Invalid device ID',
                status: 401
            };
        }

        // Get request body for signature verification
        const body = await request.text();
        const method = request.method;
        const path = new URL(request.url).pathname;

        // Verify HMAC signature
        // Note: For backward compatibility with existing deployments that have plain keys,
        // and new deployments that have hashed keys, we need to handle both cases.
        // In a production system, you'd migrate all keys to be hashed and update this logic.
        if (!signature || !verifyDeviceSignature(method, path, body, signature, deployment.deviceKey)) {
            return {
                success: false,
                error: 'Invalid signature',
                status: 401
            };
        }

        return {
            success: true,
            body: body, // Return body so it can be used by the caller
            device: {
                deviceId: deployment.deviceId,
                gymId: deployment.gymId,
                deployment: {
                    id: deployment.id,
                    gymId: deployment.gymId,
                    deviceId: deployment.deviceId,
                    status: deployment.status
                }
            }
        };

    } catch (error) {
        console.error('Device authentication error:', error);
        return {
            success: false,
            error: 'Authentication failed',
            status: 500
        };
    }
}

export function createAuthenticationError(error: string, status: number = 401): NextResponse {
    return NextResponse.json({ error }, { status });
}