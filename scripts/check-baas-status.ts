/**
 * Check BaaS WhatsApp Connection Status
 * 
 * Usage: npx tsx scripts/check-baas-status.ts <apiKey> <clientId>
 */

async function checkStatus() {
    const apiKey = process.argv[2];
    const clientId = process.argv[3];

    if (!apiKey || !clientId) {
        console.error('❌ Usage: npx tsx scripts/check-baas-status.ts <apiKey> <clientId>');
        console.error('\nExample:');
        console.error('  npx tsx scripts/check-baas-status.ts wsa_e1f4e37b36717da5c4fef88b4fb52964 0e0a60b1-6dba-4491-82c0-4436712a4660');
        process.exit(1);
    }

    const baseUrl = process.env.WHATSAPP_BAAS_URL || 'https://whatsapp-baas.onezy.in';

    console.log('🔍 Checking WhatsApp BaaS Status...\n');
    console.log('📋 Configuration:');
    console.log(`  Base URL: ${baseUrl}`);
    console.log(`  API Key: ${apiKey.substring(0, 8)}...`);
    console.log(`  Client ID: ${clientId.substring(0, 8)}...\n`);

    // Check status
    try {
        const statusUrl = `${baseUrl}/status?apiKey=${encodeURIComponent(apiKey)}&clientId=${encodeURIComponent(clientId)}`;
        console.log(`📡 Requesting: ${statusUrl}\n`);

        const response = await fetch(statusUrl, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            }
        });

        console.log(`📊 Response Status: ${response.status} ${response.statusText}`);

        const responseText = await response.text();
        console.log(`📄 Response Body: ${responseText}\n`);

        if (!response.ok) {
            console.error('❌ Status check failed!');
            console.error(`   HTTP ${response.status}: ${response.statusText}`);

            try {
                const errorData = JSON.parse(responseText);
                console.error(`   Error: ${JSON.stringify(errorData, null, 2)}`);
            } catch {
                console.error(`   Raw error: ${responseText}`);
            }

            console.log('\n💡 Possible causes:');
            console.log('   1. Invalid API key or client ID');
            console.log('   2. Client not found in BaaS database');
            console.log('   3. BaaS server issue');

            process.exit(1);
        }

        const statusData = JSON.parse(responseText);

        console.log('✅ Status check successful!\n');
        console.log('📱 WhatsApp Status:');
        console.log(`   Ready: ${statusData.ready ? '✅ YES' : '❌ NO'}`);
        console.log(`   Name: ${statusData.name || 'Not connected'}`);

        if (statusData.qr) {
            console.log(`   QR Code: Available (${statusData.qr.length} chars)`);
            console.log('\n📱 To connect:');
            console.log('   1. Open WhatsApp on your phone');
            console.log('   2. Go to Settings → Linked Devices');
            console.log('   3. Tap "Link a Device"');
            console.log('   4. Scan the QR code shown in your admin dashboard');
        }

        if (!statusData.ready) {
            console.log('\n⚠️  WhatsApp is NOT connected!');
            console.log('   This is why you\'re getting 500 errors when sending messages.');
            console.log('\n🔧 To fix:');
            console.log('   1. Go to your admin dashboard');
            console.log('   2. Navigate to WhatsApp settings');
            console.log('   3. Click "Get QR Code"');
            console.log('   4. Scan the QR code with WhatsApp mobile app');
            console.log('   5. Wait for "Connected" status');
            console.log('   6. Try sending a message again');
        } else {
            console.log('\n✅ WhatsApp is connected and ready!');
            console.log('   You should be able to send messages.');
            console.log('\n🤔 If you\'re still getting 500 errors:');
            console.log('   1. Check BaaS server logs for detailed errors');
            console.log('   2. Verify the phone number format is correct');
            console.log('   3. Try disconnecting and reconnecting');
            console.log('   4. Contact BaaS administrator');
        }

    } catch (error) {
        console.error('❌ Error checking status:', error);
        if (error instanceof Error) {
            console.error(`   Message: ${error.message}`);
        }

        console.log('\n💡 Troubleshooting:');
        console.log('   1. Check your internet connection');
        console.log('   2. Verify BaaS URL is correct');
        console.log('   3. Ensure BaaS service is running');
        console.log('   4. Check if credentials are valid');

        process.exit(1);
    }
}

checkStatus().catch(error => {
    console.error('\n💥 Unexpected error:', error);
    process.exit(1);
});
