import { getInfrastructureMonitor } from '@/server/services/monitoring/infrastructureMonitor';
import { NextRequest } from 'next/server';

/**
 * Detailed infrastructure health monitoring endpoint
 */
export async function GET(request: NextRequest) {
    try {
        const infrastructureMonitor = getInfrastructureMonitor();

        // Get query parameters
        const { searchParams } = new URL(request.url);
        const includeMetrics = searchParams.get('metrics') === 'true';
        const includeAlerts = searchParams.get('alerts') === 'true';
        const format = searchParams.get('format') || 'json';

        // Get comprehensive infrastructure health
        const health = await infrastructureMonitor.checkInfrastructureHealth();

        const responseData: any = {
            status: health.overall,
            timestamp: health.lastChecked.toISOString(),
            uptime: health.uptime,
            services: {
                redis: {
                    connected: health.redis.connected,
                    connectionType: health.redis.connectionType,
                    latency: health.redis.latency,
                    error: health.redis.connectionError,
                    memoryUsage: health.redis.memoryUsage,
                    uptime: health.redis.uptime
                },
                cache: {
                    healthy: health.cache.isHealthy,
                    redisConnected: health.cache.redisConnected,
                    fallbackMode: health.cache.fallbackMode,
                    errorRate: health.cache.errorRate,
                    averageLatency: health.cache.averageLatency,
                    lastHealthCheck: health.cache.lastHealthCheck
                },
                csp: {
                    healthy: health.csp.isHealthy,
                    violationCount: health.csp.violationCount,
                    razorpayViolations: health.csp.razorpayViolations,
                    criticalViolations: health.csp.criticalViolations,
                    lastViolation: health.csp.lastViolation,
                    lastHealthCheck: health.csp.lastHealthCheck
                }
            }
        };

        // Include detailed metrics if requested
        if (includeMetrics) {
            const metrics = infrastructureMonitor.getHealthMetrics();
            responseData.metrics = {
                healthScore: metrics.healthScore,
                redisConnectionAttempts: metrics.redisConnectionAttempts,
                redisConnectionFailures: metrics.redisConnectionFailures,
                cacheHitRate: metrics.cacheHitRate,
                cacheMissRate: metrics.cacheMissRate,
                cspViolationsPerHour: metrics.cspViolationsPerHour,
                averageResponseTime: metrics.averageResponseTime,
                errorRate: metrics.errorRate,
                activeAlertCount: metrics.activeAlertCount,
                criticalAlertCount: metrics.criticalAlertCount,
                lastMetricsReset: metrics.lastMetricsReset
            };
        }

        // Include alerts if requested
        if (includeAlerts) {
            responseData.alerts = health.alerts.map(alert => ({
                id: alert.id,
                type: alert.type,
                severity: alert.severity,
                message: alert.message,
                timestamp: alert.timestamp,
                resolved: alert.resolved,
                resolvedAt: alert.resolvedAt,
                metadata: alert.metadata
            }));
        }

        // Handle different response formats
        if (format === 'prometheus') {
            return new Response(formatPrometheusMetrics(health, infrastructureMonitor.getHealthMetrics()), {
                status: 200,
                headers: {
                    'Content-Type': 'text/plain; version=0.0.4',
                    'Cache-Control': 'no-cache, no-store, must-revalidate',
                },
            });
        }

        const statusCode = health.overall === 'healthy' ? 200 :
            health.overall === 'degraded' ? 200 : 503;

        return new Response(JSON.stringify(responseData, null, 2), {
            status: statusCode,
            headers: {
                'Content-Type': 'application/json',
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'X-Health-Status': health.overall,
                'X-Health-Score': infrastructureMonitor.getHealthMetrics().healthScore.toString(),
            },
        });

    } catch (error) {
        console.error('Infrastructure health check failed:', error);

        return new Response(JSON.stringify({
            status: 'ERROR',
            error: error instanceof Error ? error.message : 'Infrastructure monitoring failed',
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

/**
 * Reset infrastructure metrics (useful for testing)
 */
export async function POST(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const action = searchParams.get('action');

        const infrastructureMonitor = getInfrastructureMonitor();

        if (action === 'reset-metrics') {
            infrastructureMonitor.resetMetrics();

            return new Response(JSON.stringify({
                status: 'OK',
                message: 'Infrastructure metrics reset successfully',
                timestamp: new Date().toISOString()
            }), {
                status: 200,
                headers: {
                    'Content-Type': 'application/json',
                },
            });
        }

        return new Response(JSON.stringify({
            status: 'ERROR',
            message: 'Invalid action. Supported actions: reset-metrics',
            timestamp: new Date().toISOString()
        }), {
            status: 400,
            headers: {
                'Content-Type': 'application/json',
            },
        });

    } catch (error) {
        console.error('Infrastructure action failed:', error);

        return new Response(JSON.stringify({
            status: 'ERROR',
            error: error instanceof Error ? error.message : 'Action failed',
            timestamp: new Date().toISOString()
        }), {
            status: 500,
            headers: {
                'Content-Type': 'application/json',
            },
        });
    }
}

/**
 * Format metrics for Prometheus monitoring
 */
function formatPrometheusMetrics(health: any, metrics: any): string {
    const timestamp = Date.now();

    return `
# HELP infrastructure_health_score Overall infrastructure health score (0-100)
# TYPE infrastructure_health_score gauge
infrastructure_health_score ${metrics.healthScore} ${timestamp}

# HELP infrastructure_uptime_seconds Infrastructure uptime in seconds
# TYPE infrastructure_uptime_seconds counter
infrastructure_uptime_seconds ${metrics.uptime} ${timestamp}

# HELP redis_connected Redis connection status (1=connected, 0=disconnected)
# TYPE redis_connected gauge
redis_connected ${health.redis.connected ? 1 : 0} ${timestamp}

# HELP redis_connection_attempts_total Total Redis connection attempts
# TYPE redis_connection_attempts_total counter
redis_connection_attempts_total ${metrics.redisConnectionAttempts} ${timestamp}

# HELP redis_connection_failures_total Total Redis connection failures
# TYPE redis_connection_failures_total counter
redis_connection_failures_total ${metrics.redisConnectionFailures} ${timestamp}

# HELP redis_latency_milliseconds Redis operation latency in milliseconds
# TYPE redis_latency_milliseconds gauge
redis_latency_milliseconds ${health.redis.latency || 0} ${timestamp}

# HELP cache_hit_rate Cache hit rate (0-1)
# TYPE cache_hit_rate gauge
cache_hit_rate ${metrics.cacheHitRate} ${timestamp}

# HELP cache_healthy Cache service health status (1=healthy, 0=unhealthy)
# TYPE cache_healthy gauge
cache_healthy ${health.cache.isHealthy ? 1 : 0} ${timestamp}

# HELP csp_violations_total Total CSP violations
# TYPE csp_violations_total counter
csp_violations_total ${health.csp.violationCount} ${timestamp}

# HELP csp_razorpay_violations_total Total Razorpay CSP violations
# TYPE csp_razorpay_violations_total counter
csp_razorpay_violations_total ${health.csp.razorpayViolations} ${timestamp}

# HELP csp_violations_per_hour CSP violations in the last hour
# TYPE csp_violations_per_hour gauge
csp_violations_per_hour ${metrics.cspViolationsPerHour} ${timestamp}

# HELP infrastructure_error_rate Overall infrastructure error rate (0-1)
# TYPE infrastructure_error_rate gauge
infrastructure_error_rate ${metrics.errorRate} ${timestamp}

# HELP infrastructure_active_alerts Number of active infrastructure alerts
# TYPE infrastructure_active_alerts gauge
infrastructure_active_alerts ${metrics.activeAlertCount} ${timestamp}

# HELP infrastructure_critical_alerts Number of critical infrastructure alerts
# TYPE infrastructure_critical_alerts gauge
infrastructure_critical_alerts ${metrics.criticalAlertCount} ${timestamp}
`.trim();
}