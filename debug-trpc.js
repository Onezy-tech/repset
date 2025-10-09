// Simple debug script to test tRPC endpoint
const fetch = require('node-fetch');

async function testTRPCEndpoint() {
  try {
    console.log('Testing tRPC endpoint...');
    
    const response = await fetch('http://localhost:3000/api/trpc/superAdmin.getPlatformPlans.getAllPlatformPlans', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));
    
    const text = await response.text();
    console.log('Response body (first 500 chars):', text.substring(0, 500));
    
    if (text.startsWith('<!DOCTYPE')) {
      console.log('❌ Server is returning HTML instead of JSON - this indicates a server-side error');
    } else {
      console.log('✅ Server is returning JSON response');
    }
    
  } catch (error) {
    console.error('Error testing endpoint:', error);
  }
}

testTRPCEndpoint();