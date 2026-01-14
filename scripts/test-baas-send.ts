/**
 * Test script to debug BaaS send message endpoint
 * 
 * Usage: npx tsx scripts/test-baas-send.ts
 */

async function testBaaSSend() {
    console.log('🔍 Testing WhatsApp BaaS Send Message...\n');

    // Get credentials from .env
    const baseUrl = process.env.WHATSAPP_BAAS_URL || 'https://whatsapp-baas.onezy.in';

    // You'll need to provide these - get them from your database
    const apiKey = process.argv[2];
    const clientId = process.argv[3];
    const phoneNumber = process.argv[4] || '919876543210'; // Example number
    const message = process.argv[5] || 'Test message';

    if (!apiKey || !clientId) {
        console.error('❌ Usage: npx tsx scripts/test-baas-send.ts <apiKey> <clientId> [phoneNumber] [message]');
        console.error('\nExample:');
        console.error('  npx tsx scripts/test-baas-send.ts wsa_abc123... client-uuid-123 919876543210 "Hello"');
        process.exit(1);
    }

    console.log('📋 Test Configuration:');
    console.log(`  Base URL: ${baseUrl}`);
    console.log(`  API Key: ${apiKey.substring(0, 8)}...`);
    console.log(`  Client ID: ${clientId.substring(0, 8)}...`);
    console.log(`  Phone: ${phoneNumber}`);
    console.log(`  Message: ${message}\n`);

    // Test 1: Check status first
    console.log('1️⃣ Checking connection status...');
    try {
        const statusUrl = `${baseUrl}/status?apiKey=${encodeURIComponent(apiKey)}&clientId=${encodeURIComponent(clientId)}`;
        console.log(`   URL: ${statusUrl}`);

        const statusResponse = await fetch(statusUrl, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            }
        });

        console.log(`   Status Code: ${statusResponse.status}`);
        const statusText = await statusResponse.text();
        console.log(`   Response: ${statusText}\n`);

        if (!statusResponse.ok) {
            console.error('❌ Status check failed');
            return;
        }

        const statusData = JSON.parse(statusText);
        if (!statusData.ready) {
            console.error('❌ WhatsApp is not connected. Please scan QR code first.');
            return;
        }

        console.log('✅ WhatsApp is connected and ready\n');
    } catch (error) {
        console.error('❌ Status check error:', error);
        return;
    }

    // Test 2: Send message
    console.log('2️⃣ Sending test message...');
    try {
        const sendUrl = `${baseUrl}/send`;
        const requestBody = {
            apiKey,
            clientId,
            number: phoneNumber,
            message,
        };

        console.log(`   URL: ${sendUrl}`);
        console.log(`   Body: ${JSON.stringify(requestBody, null, 2)}\n`);

        const sendResponse = await fetch(sendUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: JSON.stringify(requestBody),
        });

        console.log(`   Status Code: ${sendResponse.status}`);
        const responseText = await sendResponse.text();
        console.log(`   Response: ${responseText}\n`);

        if (!sendResponse.ok) {
            console.error('❌ Send message failed');
            console.error(`   HTTP ${sendResponse.status}: ${sendResponse.statusText}`);

            // Try to parse error details
            try {
                const errorData = JSON.parse(responseText);
                console.error(`   Error: ${JSON.stringify(errorData, null, 2)}`);
            } catch {
                console.error(`   Raw error: ${responseText}`);
            }
            return;
        }

        const responseData = JSON.parse(responseText);
        console.log('✅ Message sent successfully!');
        console.log(`   Response: ${JSON.stringify(responseData, null, 2)}\n`);

    } catch (error) {
        console.error('❌ Send message error:', error);
        if (error instanceof Error) {
            console.error(`   Message: ${error.message}`);
            console.error(`   Stack: ${error.stack}`);
        }
    }
}

testBaaSSend().catch(error => {
    console.error('\n💥 Unexpected error:', error);
    process.exit(1);
});
