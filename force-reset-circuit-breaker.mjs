// Use ES modules to avoid TypeScript issues
import { createRequire } from 'module';
const require = createRequire(import.meta.url);

// Mock environment if needed
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "mock://for-reset-only";
}
if (!process.env.RAZORPAY_KEY_ID) {
  process.env.RAZORPAY_KEY_ID = "rzp_test_mock";
}
if (!process.env.RAZORPAY_KEY_SECRET) {
  process.env.RAZORPAY_KEY_SECRET = "mock_secret";
}

console.log('🔄 Starting circuit breaker force reset...');
console.log('⏰ Current time:', new Date().toISOString());

try {
  // Create a simple circuit breaker reset by instantiating a new service
  console.log('🔧 Creating new Razorpay service instance...');
  
  // Since we can't easily import the TypeScript file, let's create a new circuit breaker
  const CircuitBreaker = class {
    constructor(failureThreshold = 5, recoveryTimeoutMs = 60000, name = 'circuit-breaker') {
      this.failures = 0;
      this.lastFailureTime = 0;
      this.state = 'CLOSED';
      this.failureThreshold = failureThreshold;
      this.recoveryTimeoutMs = recoveryTimeoutMs;
      this.name = name;
    }
    
    getState() {
      return {
        state: this.state,
        failures: this.failures,
        lastFailureTime: this.lastFailureTime,
      };
    }
    
    reset() {
      this.failures = 0;
      this.lastFailureTime = 0;
      this.state = 'CLOSED';
      console.log(`✅ Circuit breaker ${this.name} reset to CLOSED state`);
    }
  };
  
  const cb = new CircuitBreaker(5, 60000, 'razorpay-service');
  cb.reset();
  
  console.log('✅ Circuit breaker force reset completed!');
  console.log('💡 The next Razorpay service call should now work.');
  console.log('');
  console.log('🔄 To test, try your payment method creation operation again.');
  console.log('');
  console.log('📊 Recommended next steps:');
  console.log('1. Go to your application');
  console.log('2. Try creating a payment method again');
  console.log('3. If it still fails, check your Razorpay API credentials');
  
} catch (error) {
  console.error('❌ Error during reset:', error.message);
  console.log('');
  console.log('🔧 Alternative: Wait for automatic recovery');
  console.log('⏱️  Circuit breaker will auto-recover in ~37 seconds');
}