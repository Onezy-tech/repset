console.log('=== Environment Variables ===');
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('RAZORPAY_KEY_ID:', process.env.RAZORPAY_KEY_ID ? 'Present' : 'Missing');
console.log('RAZORPAY_KEY_SECRET:', process.env.RAZORPAY_KEY_SECRET ? 'Present' : 'Missing');
console.log('NEXT_PUBLIC_RAZORPAY_KEY_ID:', process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ? 'Present' : 'Missing');
console.log('RAZORPAY_WEBHOOK_SECRET:', process.env.RAZORPAY_WEBHOOK_SECRET ? 'Present' : 'Missing');

console.log('\n=== Database Connection Test ===');
const { PrismaClient } = require('@prisma/client');

async function testEverything() {
  const prisma = new PrismaClient();
  
  try {
    // Test database connection
    const userCount = await prisma.user.count();
    console.log('✅ Database connection working. User count:', userCount);
    
    // Test PaymentMethod table
    const paymentMethodCount = await prisma.paymentMethod.count();
    console.log('✅ PaymentMethod table accessible. Count:', paymentMethodCount);
    
    // Get a user to test with
    const user = await prisma.user.findFirst({
      select: { id: true, clerkId: true, email: true }
    });
    
    if (user) {
      console.log('✅ Found user:', user.id);
      
      // Try the actual query that PaymentMethodService does
      const paymentMethods = await prisma.paymentMethod.findMany({
        where: {
          userId: user.id,
          isActive: true
        },
        orderBy: [
          { isDefault: 'desc' },
          { lastUsedAt: 'desc' },
          { createdAt: 'desc' }
        ]
      });
      
      console.log('✅ PaymentMethod query successful. Results:', paymentMethods.length);
      console.log('Payment methods:', JSON.stringify(paymentMethods, null, 2));
    } else {
      console.log('❌ No users found in database');
    }
    
  } catch (error) {
    console.error('❌ Error during testing:');
    console.error('Message:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await prisma.$disconnect();
  }
}

testEverything();