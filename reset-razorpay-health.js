// Import with proper TypeScript compilation
require('ts-node/register');
const { razorpayService } = require('./src/lib/services/razorpay.ts');

async function resetRazorpayHealth() {
    try {
        console.log('Resetting Razorpay service health status...');
        
        // Check status before reset
        const healthBefore = razorpayService.getHealthStatus();
        console.log('Before reset - Circuit Breaker State:', healthBefore.circuitBreaker.state);
        console.log('Before reset - Failures:', healthBefore.circuitBreaker.failures);
        
        // Reset health status
        razorpayService.resetHealthStatus();
        
        // Clear old error metrics (older than 1 hour)
        razorpayService.clearOldErrorMetrics(60 * 60 * 1000);
        
        // Check status after reset
        const healthAfter = razorpayService.getHealthStatus();
        console.log('After reset - Healthy:', healthAfter.healthy);
        console.log('After reset - Circuit Breaker State:', healthAfter.circuitBreaker.state);
        console.log('After reset - Failures:', healthAfter.circuitBreaker.failures);
        
        console.log('✅ Health status reset completed');
        
        // Test basic functionality
        console.log('\\nTesting basic service health...');
        if (healthAfter.initialized && healthAfter.config.hasKeyId && healthAfter.config.hasKeySecret) {
            console.log('✅ Service configuration is valid');
        } else {
            console.log('❌ Service configuration issues detected');
        }
        
    } catch (error) {
        console.error('Error resetting health status:', error);
    }
}

resetRazorpayHealth();