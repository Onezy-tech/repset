/**
 * Quick Test Script for WhatsApp Credentials
 * 
 * Usage:
 * 1. Set your credentials in .env:
 *    WHATSAPP_TEST_WABA_ID=123456789012345
 *    WHATSAPP_TEST_PHONE_ID=987654321098765
 *    WHATSAPP_TEST_TOKEN=EAAGm7ZBz...
 * 
 * 2. Run: npx tsx scripts/test-whatsapp-credentials.ts
 */

import { validateAllCredentials } from '../src/server/services/whatsapp/credentialValidation';
import { MetaWhatsAppApiClient } from '../src/server/services/whatsapp/metaWhatsAppApiClient';

async function testCredentials() {
    console.log('🔍 Testing WhatsApp Business API Credentials...\n');

    // Get credentials from environment
    const wabaId = process.env.WHATSAPP_TEST_WABA_ID;
    const phoneId = process.env.WHATSAPP_TEST_PHONE_ID;
    const systemToken = process.env.WHATSAPP_TEST_TOKEN;

    if (!wabaId || !phoneId || !systemToken) {
        console.error('❌ Error: Missing credentials in environment variables');
        console.log('\nPlease set the following in your .env file:');
        console.log('  WHATSAPP_TEST_WABA_ID=your_waba_id');
        console.log('  WHATSAPP_TEST_PHONE_ID=your_phone_id');
        console.log('  WHATSAPP_TEST_TOKEN=your_system_token\n');
        process.exit(1);
    }

    console.log('📋 Credentials provided:');
    console.log(`  WABA ID: ${wabaId}`);
    console.log(`  Phone ID: ${phoneId}`);
    console.log(`  Token: ${systemToken.substring(0, 20)}...\n`);

    // Step 1: Validate format
    console.log('1️⃣ Validating credential format...');
    const formatValidation = validateAllCredentials(wabaId, phoneId, systemToken);

    if (!formatValidation.valid) {
        console.error('❌ Format validation failed:');
        formatValidation.errors.forEach(error => console.error(`   - ${error}`));
        process.exit(1);
    }
    console.log('✅ Format validation passed\n');

    // Step 2: Test API connection
    console.log('2️⃣ Testing API connection...');
    const apiClient = new MetaWhatsAppApiClient();

    try {
        const result = await apiClient.validateCredentials(phoneId, systemToken);

        if (result.success) {
            console.log('✅ API connection successful!');
            console.log('   Your credentials are valid and working.\n');
        } else {
            console.error('❌ API connection failed:');
            console.error(`   ${result.error}\n`);
            process.exit(1);
        }
    } catch (error) {
        console.error('❌ API connection error:');
        console.error(`   ${error instanceof Error ? error.message : 'Unknown error'}\n`);
        process.exit(1);
    }

    // Step 3: Get phone number details
    console.log('3️⃣ Fetching phone number details...');
    try {
        const response = await fetch(
            `https://graph.facebook.com/v17.0/${phoneId}?fields=verified_name,display_phone_number,quality_rating`,
            {
                headers: {
                    'Authorization': `Bearer ${systemToken}`
                }
            }
        );

        if (response.ok) {
            const data = await response.json();
            console.log('✅ Phone number details:');
            console.log(`   Verified Name: ${data.verified_name || 'N/A'}`);
            console.log(`   Display Number: ${data.display_phone_number || 'N/A'}`);
            console.log(`   Quality Rating: ${data.quality_rating || 'N/A'}\n`);
        } else {
            console.log('⚠️  Could not fetch phone details (non-critical)\n');
        }
    } catch (error) {
        console.log('⚠️  Could not fetch phone details (non-critical)\n');
    }

    // Success summary
    console.log('═══════════════════════════════════════════════════');
    console.log('🎉 All tests passed! Your credentials are ready to use.');
    console.log('═══════════════════════════════════════════════════\n');
    console.log('Next steps:');
    console.log('1. Start your dev server: npm run dev');
    console.log('2. Navigate to WhatsApp settings in your admin dashboard');
    console.log('3. Enter these credentials in the form');
    console.log('4. Click "Test Connection"');
    console.log('5. Create and submit templates for approval\n');
}

// Run the test
testCredentials().catch(error => {
    console.error('\n💥 Unexpected error:', error);
    process.exit(1);
});
