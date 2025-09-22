// Simple test to verify customer creation functionality
const { RazorpayService } = require('./src/lib/services/razorpay.ts');

async function testCustomerCreation() {
    try {
        const razorpayService = new RazorpayService();
        
        const result = await razorpayService.createOrFindCustomer({
            name: 'Test User',
            email: 'test@example.com',
            contact: '1234567890',
            notes: {
                user_id: 'test_user_123',
                created_via: 'test'
            },
            localUserId: 'test_user_123'
        });
        
        console.log('Result:', result);
    } catch (error) {
        console.error('Error:', error);
    }
}

testCustomerCreation();