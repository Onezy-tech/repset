// Test script to verify webhook endpoint

const WEBHOOK_URL = 'https://repset.onezy.in/api/check-env';
const SECRET = 'wptM7EWusdLGfHFHR9mF2vXYH9IMWIArrrOngtKeWbg';

console.log('🧪 Testing webhook endpoint...\n');

// Test 1: Check if env var is set
console.log('Test 1: Checking environment variable (GET)');
try {
    const response = await fetch(WEBHOOK_URL, {
        method: 'GET'
    });
    const data = await response.json();
    console.log('Response:', JSON.stringify(data, null, 2));
    console.log('');
} catch (error) {
    console.error('Error:', error.message);
}

// Test 2: Simulate webhook call
console.log('Test 2: Simulating webhook call (POST)');
try {
    const response = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: {
            'x-webhook-secret': SECRET,
            'Content-Type': 'application/json'
        }
    });
    const data = await response.json();
    console.log('Response:', JSON.stringify(data, null, 2));
    console.log('');
    
    if (data.match) {
        console.log('✅ SUCCESS: Secrets match!');
    } else {
        console.log('❌ FAILURE: Secrets do not match');
        console.log('Received:', data.receivedSecretFull);
        console.log('Expected:', data.expectedSecretFull);
    }
} catch (error) {
    console.error('Error:', error.message);
}
