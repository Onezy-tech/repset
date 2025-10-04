import { prisma } from '@/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
    try {
        console.log('Health check requested');

        // Test database connection
        const dbTest = await prisma.$queryRaw`SELECT 1 as test`;

        // Test device-auth import
        let deviceAuthStatus = 'unknown';
        try {
            const { generateDeviceCredentials } = require('@/lib/device-auth');
            deviceAuthStatus = typeof generateDeviceCredentials === 'function' ? 'available' : 'invalid';
        } catch (error) {
            deviceAuthStatus = 'import-failed';
        }

        return NextResponse.json({
            status: 'healthy',
            timestamp: new Date().toISOString(),
            database: 'connected',
            deviceAuth: deviceAuthStatus,
            environment: process.env.NODE_ENV
        });

    } catch (error) {
        console.error('Health check failed:', error);
        return NextResponse.json({
            status: 'unhealthy',
            error: error instanceof Error ? error.message : 'Unknown error',
            timestamp: new Date().toISOString()
        }, { status: 500 });
    }
}