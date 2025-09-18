import { prisma } from '@/db';

/**
 * Health check endpoint for network connectivity testing
 */
export async function GET() {
    try {
        // Test database connection
        const startTime = Date.now();
        await prisma.$queryRaw`SELECT 1`;
        const dbTime = Date.now() - startTime;

        return new Response(JSON.stringify({
            status: 'OK',
            database: {
                connected: true,
                responseTime: `${dbTime}ms`
            },
            timestamp: new Date().toISOString()
        }), {
            status: 200,
            headers: {
                'Content-Type': 'application/json',
                'Cache-Control': 'no-cache, no-store, must-revalidate',
            },
        });
    } catch (error) {
        console.error('Health check failed:', error);
        return new Response(JSON.stringify({
            status: 'ERROR',
            database: {
                connected: false,
                error: error instanceof Error ? error.message : 'Unknown error'
            },
            timestamp: new Date().toISOString()
        }), {
            status: 503,
            headers: {
                'Content-Type': 'application/json',
                'Cache-Control': 'no-cache, no-store, must-revalidate',
            },
        });
    }
}

export async function HEAD() {
    try {
        await prisma.$queryRaw`SELECT 1`;
        return new Response(null, {
            status: 200,
            headers: {
                'Cache-Control': 'no-cache, no-store, must-revalidate',
            },
        });
    } catch (error) {
        return new Response(null, {
            status: 503,
            headers: {
                'Cache-Control': 'no-cache, no-store, must-revalidate',
            },
        });
    }
}