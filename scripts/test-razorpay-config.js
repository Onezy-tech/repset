#!/usr/bin/env node

/**
 * Test script to validate Razorpay configuration
 * Run with: node scripts/test-razorpay-config.js
 */

require('dotenv').config();

function testRazorpayConfig() {
  console.log('🔧 Testing Razorpay Configuration...\n');

  // Check environment variables
  const config = {
    RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID,
    RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET,
    NEXT_PUBLIC_RAZORPAY_KEY_ID: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET,
  };

  const errors = [];
  const warnings = [];

  // Validate required fields
  if (!config.RAZORPAY_KEY_ID) {
    errors.push('❌ RAZORPAY_KEY_ID is not set');
  } else if (!config.RAZORPAY_KEY_ID.startsWith('rzp_')) {
    errors.push('❌ RAZORPAY_KEY_ID has invalid format (should start with "rzp_")');
  } else {
    console.log(`✅ RAZORPAY_KEY_ID: ${config.RAZORPAY_KEY_ID.substring(0, 8)}...`);
  }

  if (!config.RAZORPAY_KEY_SECRET) {
    errors.push('❌ RAZORPAY_KEY_SECRET is not set');
  } else {
    console.log('✅ RAZORPAY_KEY_SECRET: [HIDDEN]');
  }

  if (!config.NEXT_PUBLIC_RAZORPAY_KEY_ID) {
    errors.push('❌ NEXT_PUBLIC_RAZORPAY_KEY_ID is not set');
  } else if (!config.NEXT_PUBLIC_RAZORPAY_KEY_ID.startsWith('rzp_')) {
    errors.push('❌ NEXT_PUBLIC_RAZORPAY_KEY_ID has invalid format (should start with "rzp_")');
  } else {
    console.log(`✅ NEXT_PUBLIC_RAZORPAY_KEY_ID: ${config.NEXT_PUBLIC_RAZORPAY_KEY_ID.substring(0, 8)}...`);
  }

  if (!config.RAZORPAY_WEBHOOK_SECRET) {
    warnings.push('⚠️  RAZORPAY_WEBHOOK_SECRET is not set (webhooks will not work)');
  } else {
    console.log('✅ RAZORPAY_WEBHOOK_SECRET: [HIDDEN]');
  }

  // Check if public and server keys match
  if (config.RAZORPAY_KEY_ID && config.NEXT_PUBLIC_RAZORPAY_KEY_ID) {
    if (config.RAZORPAY_KEY_ID !== config.NEXT_PUBLIC_RAZORPAY_KEY_ID) {
      warnings.push('⚠️  RAZORPAY_KEY_ID and NEXT_PUBLIC_RAZORPAY_KEY_ID do not match');
    } else {
      console.log('✅ Server and client keys match');
    }
  }

  console.log('\n📋 Summary:');
  
  if (errors.length === 0) {
    console.log('✅ Configuration is valid!');
  } else {
    console.log('❌ Configuration has errors:');
    errors.forEach(error => console.log(`  ${error}`));
  }

  if (warnings.length > 0) {
    console.log('\n⚠️  Warnings:');
    warnings.forEach(warning => console.log(`  ${warning}`));
  }

  // Test Razorpay SDK initialization
  console.log('\n🧪 Testing Razorpay SDK initialization...');
  
  try {
    const Razorpay = require('razorpay');
    
    if (config.RAZORPAY_KEY_ID && config.RAZORPAY_KEY_SECRET) {
      const instance = new Razorpay({
        key_id: config.RAZORPAY_KEY_ID,
        key_secret: config.RAZORPAY_KEY_SECRET,
      });
      
      console.log('✅ Razorpay SDK initialized successfully');
      
      // Test a simple API call (this will fail if credentials are wrong)
      console.log('🔍 Testing API connectivity...');
      
      // Note: We're not actually making the API call here to avoid rate limits
      // In a real test, you might want to make a simple API call like fetching plans
      console.log('ℹ️  API connectivity test skipped (to avoid rate limits)');
      console.log('ℹ️  To test API connectivity, make a payment or create a plan through your app');
      
    } else {
      console.log('❌ Cannot test SDK - missing credentials');
    }
  } catch (error) {
    console.log(`❌ Failed to initialize Razorpay SDK: ${error.message}`);
  }

  console.log('\n🎯 Next Steps:');
  if (errors.length > 0) {
    console.log('1. Fix the configuration errors listed above');
    console.log('2. Restart your development server');
    console.log('3. Test the payment flow in your application');
  } else {
    console.log('1. Your configuration looks good!');
    console.log('2. Test the payment flow in your application');
    console.log('3. Check browser console for any client-side errors');
  }

  return errors.length === 0;
}

// Run the test
const isValid = testRazorpayConfig();
process.exit(isValid ? 0 : 1);