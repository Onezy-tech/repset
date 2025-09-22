import { NextResponse } from 'next/server';
import { razorpayService } from '../../../../lib/services/razorpay';

export async function GET() {
    try {
        const health = razorpayService.getHealthStatus();
        
        const timeSinceLastFailure = Date.now() - health.circuitBreaker.lastFailureTime;
        const remainingTime = Math.max(0, 60000 - timeSinceLastFailure);
        
        return NextResponse.json({
            status: 'success',
            timestamp: new Date().toISOString(),
            health: {
                ...health,
                circuitBreaker: {
                    ...health.circuitBreaker,
                    lastFailureTime: new Date(health.circuitBreaker.lastFailureTime).toISOString(),
                    timeSinceLastFailureMs: timeSinceLastFailure,
                    estimatedRecoveryTimeMs: remainingTime,
                    estimatedRecoveryTimeSeconds: Math.ceil(remainingTime / 1000)
                }
            }
        });
    } catch (error) {
        return NextResponse.json({
            status: 'error',
            error: error instanceof Error ? error.message : String(error),
            timestamp: new Date().toISOString()
        }, { status: 500 });
    }
}

export async function POST() {
    try {
        // Reset health status
        razorpayService.resetHealthStatus();
        razorpayService.clearOldErrorMetrics(60 * 60 * 1000); // Clear metrics older than 1 hour
        razorpayService.resetCircuitBreaker(); // Reset circuit breaker to CLOSED state
        
        const healthAfter = razorpayService.getHealthStatus();
        
        return NextResponse.json({
            status: 'success',
            message: 'Health status and circuit breaker reset successfully',
            timestamp: new Date().toISOString(),
            health: healthAfter
        });
    } catch (error) {
        return NextResponse.json({
            status: 'error',
            error: error instanceof Error ? error.message : String(error),
            timestamp: new Date().toISOString()
        }, { status: 500 });
    }
}