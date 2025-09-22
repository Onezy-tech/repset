/**
 * CSP Monitoring Test Script
 * 
 * This script tests the CSP violation monitoring system by simulating
 * violations and checking the monitoring endpoints.
 */

const http = require('http')
const https = require('https')

console.log('🧪 Testing CSP Monitoring System...\n')

// Test data for CSP violation report
const testViolationReport = {
  'csp-report': {
    'blocked-uri': 'https://malicious-site.com/script.js',
    'violated-directive': 'script-src \'self\'',
    'original-policy': 'script-src \'self\'; object-src \'none\';',
    'source-file': 'https://example.com/page.html',
    'line-number': 42,
    'column-number': 10,
    'disposition': 'enforce'
  }
}

// Test data for Razorpay violation
const razorpayViolationReport = {
  'csp-report': {
    'blocked-uri': 'https://checkout.razorpay.com/v1/checkout.js',
    'violated-directive': 'script-src \'self\'',
    'original-policy': 'script-src \'self\'; object-src \'none\';',
    'source-file': 'https://example.com/payment.html',
    'line-number': 15,
    'column-number': 5,
    'disposition': 'enforce'
  }
}

/**
 * Make HTTP request
 */
function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const protocol = options.port === 443 ? https : http
    
    const req = protocol.request(options, (res) => {
      let body = ''
      
      res.on('data', (chunk) => {
        body += chunk
      })
      
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body)
          resolve({ status: res.statusCode, data: parsed })
        } catch (error) {
          resolve({ status: res.statusCode, data: body })
        }
      })
    })
    
    req.on('error', (error) => {
      reject(error)
    })
    
    if (data) {
      req.write(JSON.stringify(data))
    }
    
    req.end()
  })
}

/**
 * Test CSP violation reporting endpoint
 */
async function testViolationReporting() {
  console.log('📊 Testing CSP violation reporting...')
  
  try {
    // Test normal violation
    const response1 = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: '/api/csp-violation',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Test-Browser/1.0'
      }
    }, testViolationReport)
    
    console.log(`  ✅ Normal violation report: ${response1.status === 200 ? 'SUCCESS' : 'FAILED'}`)
    
    // Test Razorpay violation
    const response2 = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: '/api/csp-violation',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Test-Browser/1.0'
      }
    }, razorpayViolationReport)
    
    console.log(`  🏦 Razorpay violation report: ${response2.status === 200 ? 'SUCCESS' : 'FAILED'}`)
    
    // Test invalid request
    const response3 = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: '/api/csp-violation',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    }, { invalid: 'data' })
    
    console.log(`  ❌ Invalid violation report: ${response3.status === 400 ? 'SUCCESS' : 'FAILED'}`)
    
  } catch (error) {
    console.error('  ❌ Error testing violation reporting:', error.message)
  }
}

/**
 * Test CSP monitoring endpoints
 */
async function testMonitoringEndpoints() {
  console.log('\n📈 Testing CSP monitoring endpoints...')
  
  try {
    // Test stats endpoint
    const statsResponse = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: '/api/csp-monitoring?action=stats',
      method: 'GET'
    })
    
    console.log(`  📊 Stats endpoint: ${statsResponse.status === 200 ? 'SUCCESS' : 'FAILED'}`)
    if (statsResponse.status === 200) {
      console.log(`    Total violations: ${statsResponse.data.data.totalViolations}`)
      console.log(`    Razorpay violations: ${statsResponse.data.data.razorpayViolations}`)
    }
    
    // Test report endpoint
    const reportResponse = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: '/api/csp-monitoring?action=report',
      method: 'GET'
    })
    
    console.log(`  📋 Report endpoint: ${reportResponse.status === 200 ? 'SUCCESS' : 'FAILED'}`)
    if (reportResponse.status === 200) {
      console.log(`    Recommendations: ${reportResponse.data.data.recommendations.length}`)
    }
    
    // Test overview endpoint
    const overviewResponse = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: '/api/csp-monitoring',
      method: 'GET'
    })
    
    console.log(`  📋 Overview endpoint: ${overviewResponse.status === 200 ? 'SUCCESS' : 'FAILED'}`)
    if (overviewResponse.status === 200) {
      console.log(`    Health status: ${overviewResponse.data.data.summary.healthStatus}`)
    }
    
  } catch (error) {
    console.error('  ❌ Error testing monitoring endpoints:', error.message)
  }
}

/**
 * Test CSP configuration validation
 */
async function testCSPValidation() {
  console.log('\n🔍 Testing CSP configuration validation...')
  
  try {
    // Run the existing validation script
    const { spawn } = require('child_process')
    
    const validation = spawn('node', ['scripts/validate-csp-razorpay.js'], {
      stdio: 'pipe'
    })
    
    let output = ''
    validation.stdout.on('data', (data) => {
      output += data.toString()
    })
    
    validation.on('close', (code) => {
      console.log(`  🔍 CSP validation: ${code === 0 ? 'SUCCESS' : 'FAILED'}`)
      if (code === 0) {
        console.log('    ✅ Razorpay domains properly configured')
      }
    })
    
  } catch (error) {
    console.error('  ❌ Error running CSP validation:', error.message)
  }
}

/**
 * Main test function
 */
async function runTests() {
  console.log('Starting CSP monitoring system tests...')
  console.log('Make sure the Next.js development server is running on localhost:3000\n')
  
  // Wait a moment for any previous requests to complete
  await new Promise(resolve => setTimeout(resolve, 1000))
  
  await testViolationReporting()
  await testMonitoringEndpoints()
  await testCSPValidation()
  
  console.log('\n✨ CSP monitoring system tests completed!')
  console.log('\n📝 Next steps:')
  console.log('  1. Check the console logs for CSP violation handling')
  console.log('  2. Visit /api/csp-monitoring in your browser to see the monitoring dashboard')
  console.log('  3. Test payment flows to ensure Razorpay scripts load properly')
}

// Run tests if this script is executed directly
if (require.main === module) {
  runTests().catch(console.error)
}

module.exports = { runTests }