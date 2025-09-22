console.log('=== Razorpay Service Test ===');

// Try to load the Razorpay library directly
try {
  const Razorpay = require('razorpay');
  console.log('✅ Razorpay library loaded successfully');
  
  // Test Razorpay instance creation with environment variables
  const razorpayInstance = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
  
  console.log('✅ Razorpay instance created successfully');
  console.log('Key ID (first 8 chars):', process.env.RAZORPAY_KEY_ID?.substring(0, 8) + '...');
  
} catch (error) {
  console.error('❌ Error with Razorpay library:');
  console.error('Message:', error.message);
  console.error('Stack:', error.stack);
}

console.log('\n=== Try to load RazorpayService ===');

// Try to load the service from different possible paths
const possiblePaths = [
  './src/lib/services/razorpay',
  './.next/server/src/lib/services/razorpay',
  './dist/src/lib/services/razorpay',
  './.next/server/src/lib/services/razorpay.js',
  './src/lib/services/razorpay.ts'
];

for (const path of possiblePaths) {
  try {
    console.log(`Trying path: ${path}`);
    const RazorpayService = require(path);
    console.log('✅ Successfully loaded RazorpayService from:', path);
    
    // Try to create an instance
    const service = new RazorpayService.default || new RazorpayService();
    console.log('✅ RazorpayService instance created successfully');
    break;
  } catch (error) {
    console.log(`❌ Failed to load from ${path}:`, error.message);
  }
}

console.log('\n=== File System Check ===');
const fs = require('fs');

// Check what's available in the src directory
try {
  const srcContents = fs.readdirSync('./src');
  console.log('src directory contents:', srcContents);
  
  if (srcContents.includes('lib')) {
    const libContents = fs.readdirSync('./src/lib');
    console.log('src/lib directory contents:', libContents);
    
    if (libContents.includes('services')) {
      const servicesContents = fs.readdirSync('./src/lib/services');
      console.log('src/lib/services directory contents:', servicesContents);
    }
  }
} catch (error) {
  console.error('Error checking file system:', error.message);
}

// Check .next directory
try {
  const nextContents = fs.readdirSync('./.next');
  console.log('.next directory contents:', nextContents);
  
  if (nextContents.includes('server')) {
    console.log('.next/server exists');
    
    // Check if there's a built version of our service
    const serverContents = fs.readdirSync('./.next/server');
    console.log('.next/server contents (first 10):', serverContents.slice(0, 10));
  }
} catch (error) {
  console.error('Error checking .next directory:', error.message);
}