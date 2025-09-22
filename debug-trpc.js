console.log('=== Testing Direct tRPC Call ===');

// Use Node.js built-in fetch (available in Node 18+)

async function testPaymentMethodsEndpoint() {
    try {
        // This is the exact URL from the error logs
        const url = 'http://localhost:3000/api/trpc/platform.paymentMethod.getAll';
        
        console.log('Making request to:', url);
        
        // Try without authentication first to see what error we get
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                // Add any necessary headers here
            }
        });
        
        console.log('Response status:', response.status);
        console.log('Response headers:', Object.fromEntries(response.headers));
        
        const text = await response.text();
        console.log('Response body:', text);
        
        if (response.ok) {
            try {
                const data = JSON.parse(text);
                console.log('Parsed JSON:', JSON.stringify(data, null, 2));
            } catch (e) {
                console.log('Response is not valid JSON');
            }
        } else {
            console.log('Request failed with status:', response.status);
        }
        
    } catch (error) {
        console.error('❌ Error making request:', error.message);
    }
}

testPaymentMethodsEndpoint();