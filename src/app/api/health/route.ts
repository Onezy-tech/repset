import { prisma } from '@/db';
import { getInfrastructureMonitor } from '@/server/services/monitoring/infrastructureMonitor';

/**
 * Comprehensive health check endpoint for infrastructure monitoring
 */
export async function GET() {
    try {
        // Test database connection
        const startTime = Date.now();
        await prisma.$queryRaw`SELECT 1`;
        const dbTime = Date.now() - startTime;

        // Get infrastructure health status
        const infrastructureMonitor = getInfrastructureMonitor();
        const infrastructureHealth = await infrastructureMonitor.checkInfrastructureHealth();
        const healthMetrics = infrastructureMonitor.getHealthMetrics();

        // Determine overall status
        const overallStatus = infrastructureHealth.overall === 'healthy' ? 'OK' :
            infrastructureHealth.overall === 'degraded' ? 'DEGRADED' : 'ERROR';

        const statusCode = overallStatus === 'OK' ? 200 :
            overallStatus === 'DEGRADED' ? 200 : 503;

        return new Response(JSON.stringify({
            status: overallStatus,
            database: {
                connected: true,
                responseTime: `${dbTime}ms`
            },
            infrastructure: {
                overall: infrastructureHealth.overall,
                redis: {
                    connected: infrastructureHealth.redis.connected,
                    connectionType: infrastructureHealth.redis.connectionType,
                    latency: infrastructureHealth.redis.latency ? `${infrastructureHealth.redis.latency}ms` : undefined,
                    error: infrastructureHealth.redis.connectionError
                },
                cache: {
                    healthy: infrastructureHealth.cache.isHealthy,
                    fallbackMode: infrastructureHealth.cache.fallbackMode,
                    errorRate: infrastructureHealth.cache.errorRate
                },
                csp: {
                    healthy: infrastructureHealth.csp.isHealthy,
                    violationCount: infrastructureHealth.csp.violationCount,
                    razorpayViolations: infrastructureHealth.csp.razorpayViolations
                }
            },
            metrics: {
                healthScore: healthMetrics.healthScore,
                uptime: healthMetrics.uptime,
                cacheHitRate: healthMetrics.cacheHitRate,
                errorRate: healthMetrics.errorRate,
                activeAlerts: healthMetrics.activeAlertCount,
                criticalAlerts: healthMetrics.criticalAlertCount
            },
            alerts: infrastructureHealth.alerts.map(alert => ({
                type: alert.type,
                severity: alert.severity,
                message: alert.message,
                timestamp: alert.timestamp
            })),
            timestamp: new Date().toISOString()
        }), {
            status: statusCode,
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
            infrastructure: {
                overall: 'unhealthy',
                error: 'Infrastructure monitoring unavailable'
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
        // Test database connection
        await prisma.$queryRaw`SELECT 1`;

        // Get quick infrastructure status
        const infrastructureMonitor = getInfrastructureMonitor();
        const statusSummary = await infrastructureMonitor.getStatusSummary();

        const statusCode = statusSummary.status === 'healthy' ? 200 :
            statusSummary.status === 'degraded' ? 200 : 503;

        return new Response(null, {
            status: statusCode,
            headers: {
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'X-Health-Status': statusSummary.status,
                'X-Health-Uptime': statusSummary.uptime.toString(),
                'X-Health-Alerts': statusSummary.alerts.toString()
            },
        });
    } catch (error) {
        return new Response(null, {
            status: 503,
            headers: {
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'X-Health-Status': 'unhealthy'
            },
        });
    }
}