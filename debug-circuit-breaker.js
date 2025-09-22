// Import with proper TypeScript compilation
require('ts-node/register');
const { razorpayService } = require('./src/lib/services/razorpay.ts');

async function checkCircuitBreakerStatus() {
    try {
        const health = razorpayService.getHealthStatus();
        
        console.log('=== Razorpay Service Health Status ===');
        console.log('Initialized:', health.initialized);
        console.log('Healthy:', health.healthy);
        console.log('');
        
        console.log('=== Configuration ===');
        console.log('Has Key ID:', health.config.hasKeyId);
        console.log('Has Key Secret:', health.config.hasKeySecret);
        console.log('Key ID Format Valid:', health.config.keyIdFormat);
        console.log('Has Webhook Secret:', health.config.hasWebhookSecret);
        console.log('');
        
        console.log('=== Circuit Breaker Status ===');
        console.log('State:', health.circuitBreaker.state);
        console.log('Failures:', health.circuitBreaker.failures);
        console.log('Last Failure Time:', new Date(health.circuitBreaker.lastFailureTime).toISOString());
        
        const timeSinceLastFailure = Date.now() - health.circuitBreaker.lastFailureTime;
        const remainingTime = Math.max(0, 60000 - timeSinceLastFailure); // 60 second timeout
        
        if (health.circuitBreaker.state === 'OPEN') {
            console.log('Circuit breaker will attempt recovery in:', Math.ceil(remainingTime / 1000), 'seconds');
        }
        console.log('');
        
        console.log('=== Error Metrics ===');
        console.log('Total Errors:', health.errorMetrics.totalErrors);
        console.log('Errors by Category:', health.errorMetrics.errorsByCategory);
        console.log('Errors by Severity:', health.errorMetrics.errorsBySeverity);
        
    } catch (error) {
        console.error('Error checking circuit breaker status:', error);
    }
}

checkCircuitBreakerStatus();