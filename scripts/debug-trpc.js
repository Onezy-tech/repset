// Simple debug script to test tRPC endpoint
const fetch = require('node-fetch');

async function testTRPCEndpoint() {
  try {
    const response = await fetch('http://localhost:3000/api/trpc/superAdmin.getPlatformPlans.getAllPlatformPlans', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', response.headers.raw());
    
    const text = await response.text();
    console.log('Response body (first 500 chars):', text.substring(0, 500));
    
    if (text.startsWith('<!DOCTYPE')) {
      console.log('⚠️  Received HTML response - likely an error page');
    } else {
      console.log('✅ Received JSON/text response');
    }
    
  } catch (error) {
    console.error('Error testing endpoint:', error);
  }
}

testTRPCEndpoint();