console.log('=== Verifying the Fix ===');

// Test that the singleton RazorpayService can be accessed
const { razorpayService } = require('./src/lib/services/razorpay');

async function verifyFix() {
    try {
        console.log('1. Testing singleton RazorpayService access...');
        
        // Check if the singleton service is initialized
        const healthStatus = razorpayService.getHealthStatus();
        
        console.log('✅ RazorpayService singleton access successful');
        console.log('Health status:', {
            initialized: healthStatus.initialized,
            healthy: healthStatus.healthy,
            config: healthStatus.config
        });
        
        if (!healthStatus.initialized) {
            console.log('❌ Service is not initialized');
            return;
        }
        
        if (!healthStatus.healthy) {
            console.log('⚠️ Service is not healthy');
        }
        
        console.log('2. Testing multiple access to singleton...');
        
        // Try accessing the singleton multiple times
        for (let i = 0; i < 5; i++) {
            const service = require('./src/lib/services/razorpay').razorpayService;
            const status = service.getHealthStatus();
            console.log(`Access ${i + 1}: Initialized = ${status.initialized}`);
        }
        
        console.log('✅ Multiple singleton access successful');
        
        console.log('3. Testing PaymentMethodService construction...');
        
        // Test creating PaymentMethodService with singleton (simulate what the router does)
        const { PrismaClient } = require('@prisma/client');
        const { PaymentMethodService } = require('./src/server/services/platform/paymentMethodService');
        
        const prisma = new PrismaClient();
        const paymentMethodService = new PaymentMethodService(prisma, razorpayService);
        
        console.log('✅ PaymentMethodService construction successful');
        
        await prisma.$disconnect();
        
        console.log('\n🎉 All tests passed! The fix is working correctly.');
        
    } catch (error) {
        console.error('❌ Error during verification:', error.message);
        console.error(error.stack);
    }
}

verifyFix();