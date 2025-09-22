const { PrismaClient } = require('@prisma/client');

async function testPaymentMethod() {
  const prisma = new PrismaClient();
  
  try {
    console.log('Testing database connection...');
    
    // Test basic connection
    console.log('1. Testing user count...');
    const userCount = await prisma.user.count();
    console.log('User count:', userCount);
    
    // Test user query
    console.log('2. Testing user query...');
    const users = await prisma.user.findMany({
      select: {
        id: true,
        clerkId: true,
        email: true,
        name: true
      },
      take: 1
    });
    console.log('Users:', JSON.stringify(users, null, 2));
    
    // Test PaymentMethod count
    console.log('3. Testing PaymentMethod count...');
    const paymentMethodCount = await prisma.paymentMethod.count();
    console.log('PaymentMethod count:', paymentMethodCount);
    
    // Test PaymentMethod query
    console.log('4. Testing PaymentMethod query...');
    const paymentMethods = await prisma.paymentMethod.findMany({
      take: 1
    });
    console.log('PaymentMethods:', JSON.stringify(paymentMethods, null, 2));
    
    // Test PaymentMethod query with specific user
    if (users.length > 0) {
      console.log('5. Testing PaymentMethod query with user ID...');
      const userPaymentMethods = await prisma.paymentMethod.findMany({
        where: {
          userId: users[0].id,
          isActive: true
        }
      });
      console.log('User PaymentMethods:', JSON.stringify(userPaymentMethods, null, 2));
    }
    
    console.log('All tests completed successfully!');
  } catch (error) {
    console.error('Error details:');
    console.error('Message:', error.message);
    console.error('Code:', error.code);
    console.error('Stack:', error.stack);
  } finally {
    await prisma.$disconnect();
  }
}

testPaymentMethod();