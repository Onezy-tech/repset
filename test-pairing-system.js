#!/usr/bin/env node

/**
 * Test script for the enhanced pairing system
 * This script tests the complete pairing flow according to your requirements
 */

const crypto = require('crypto');

const BASE_URL = 'http://localhost:3000'; // Local development server
const TEST_GYM_ID = 'gym_test123'; // Replace with actual gym ID

// Test data
const deviceInfo = {
  hostname: 'GYM-PC-01',
  platform: 'windows',
  version: '1.0.0',
  tier: 'normal'
};

// Helper function to make HTTP requests
async function makeRequest(url, options = {}) {
  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });
    
    const data = await response.json();
    return { status: response.status, data };
  } catch (error) {
    console.error('Request failed:', error.message);
    return { status: 500, data: { error: error.message } };
  }
}

// Generate HMAC signature for device authentication
function generateHMACSignature(method, path, body, deviceKey) {
  const payload = method + path + body;
  return crypto.createHmac('sha256', deviceKey).update(payload).digest('hex');
}

async function testPairCodeGeneration() {
  console.log('\n🔧 Testing pair code generation...');
  
  const response = await makeRequest(`${BASE_URL}/api/v1/gyms/${TEST_GYM_ID}/pair-codes`, {
    method: 'POST',
    body: JSON.stringify({
      expiryMinutes: 30
    })
  });
  
  if (response.status === 200) {
    console.log('✅ Pair code generated successfully:', response.data);
    console.log(`   Code: ${response.data.pairCode}`);
    console.log(`   Expires: ${response.data.expiresAt}`);
    return response.data.pairCode;
  } else {
    console.log('❌ Pair code generation failed:', response.data);
    return null;
  }
}

async function testDevicePairing(pairCode) {
  console.log('\n🔗 Testing device pairing...');
  
  const response = await makeRequest(`${BASE_URL}/api/v1/devices/pair`, {
    method: 'POST',
    body: JSON.stringify({
      pairCode: pairCode,
      deviceInfo: deviceInfo
    })
  });
  
  if (response.status === 200) {
    console.log('✅ Device paired successfully:', response.data);
    return response.data;
  } else {
    console.log('❌ Device pairing failed:', response.data);
    return null;
  }
}

async function testHeartbeat(deviceId, deviceKey) {
  console.log('\n💓 Testing heartbeat...');
  
  const body = JSON.stringify({
    status: 'active',
    tier: 'normal',
    queueDepth: 0,
    lastEventTime: new Date().toISOString(),
    systemInfo: {
      cpuUsage: 25.5,
      memoryUsage: 1024,
      diskSpace: 50000,
      platform: 'windows',
      arch: 'amd64',
      memory: 8192,
      cpu: 4
    }
  });
  
  const signature = generateHMACSignature('POST', '/api/v1/devices/heartbeat', body, deviceKey);
  
  const response = await makeRequest(`${BASE_URL}/api/v1/devices/heartbeat`, {
    method: 'POST',
    headers: {
      'Authorization': `HMAC-SHA256 ${deviceId}:${signature}`
    },
    body: body
  });
  
  if (response.status === 200) {
    console.log('✅ Heartbeat successful:', response.data);
    return true;
  } else {
    console.log('❌ Heartbeat failed:', response.data);
    return false;
  }
}

async function testCheckinEvents(deviceId, deviceKey) {
  console.log('\n📋 Testing check-in events...');
  
  const events = [
    {
      eventId: `event_${Date.now()}_1`,
      externalUserId: 'user123',
      timestamp: new Date().toISOString(),
      eventType: 'check_in',
      isSimulated: true,
      deviceId: deviceId
    },
    {
      eventId: `event_${Date.now()}_2`,
      externalUserId: 'user456',
      timestamp: new Date().toISOString(),
      eventType: 'check_out',
      isSimulated: true,
      deviceId: deviceId
    }
  ];
  
  const body = JSON.stringify({ events });
  const signature = generateHMACSignature('POST', '/api/v1/checkin', body, deviceKey);
  
  const response = await makeRequest(`${BASE_URL}/api/v1/checkin`, {
    method: 'POST',
    headers: {
      'Authorization': `HMAC-SHA256 ${deviceId}:${signature}`
    },
    body: body
  });
  
  if (response.status === 200) {
    console.log('✅ Check-in events processed:', response.data);
    return true;
  } else {
    console.log('❌ Check-in events failed:', response.data);
    return false;
  }
}

async function testHealthCheck() {
  console.log('\n🏥 Testing health check...');
  
  const response = await makeRequest(`${BASE_URL}/api/v1/health`, {
    method: 'GET'
  });
  
  if (response.status === 200) {
    console.log('✅ Health check passed:', response.data);
    return true;
  } else {
    console.log('❌ Health check failed:', response.data);
    return false;
  }
}

async function runTests() {
  console.log('🚀 Starting Enhanced Pairing System Tests');
  console.log('==========================================');
  
  // Test 1: Health Check
  await testHealthCheck();
  
  // Test 2: Generate Pair Code
  const pairCode = await testPairCodeGeneration();
  if (!pairCode) {
    console.log('\n❌ Cannot continue tests without pair code');
    return;
  }
  
  // Test 3: Device Pairing
  const pairingResult = await testDevicePairing(pairCode);
  if (!pairingResult) {
    console.log('\n❌ Cannot continue tests without successful pairing');
    return;
  }
  
  const { deviceId, deviceKey } = pairingResult;
  
  // Test 4: Heartbeat
  await testHeartbeat(deviceId, deviceKey);
  
  // Test 5: Check-in Events
  await testCheckinEvents(deviceId, deviceKey);
  
  console.log('\n🎉 All tests completed!');
  console.log('==========================================');
}

// Run tests if this script is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = {
  testPairCodeGeneration,
  testDevicePairing,
  testHeartbeat,
  testCheckinEvents,
  testHealthCheck
};