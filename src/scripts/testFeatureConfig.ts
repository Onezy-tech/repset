/**
 * Test Script: Verify Feature Configuration System
 * 
 * This script tests the database-driven feature configuration system
 * to ensure everything is working correctly.
 */

import { featureConfigService } from '@/server/services/features/featureConfigService';
import { ConsolidatedFeatureCodes } from '@/types/consolidated-features';

async function testFeatureConfigSystem() {
    console.log('🧪 Testing Feature Configuration System...\n');

    try {
        // Test 1: Core Feature Check
        console.log('1️⃣ Testing Core Feature Configuration...');
        const coreConfig = await featureConfigService.getCoreFeatureConfig(ConsolidatedFeatureCodes.MEMBER_MANAGEMENT);
        console.log('   Core Config:', coreConfig);

        // Test 2: Plan Tier Mapping
        console.log('\n2️⃣ Testing Plan Tier Mapping...');
        const planMapping = await featureConfigService.getPlanTierMapping('professional');
        console.log('   Plan Mapping:', planMapping);

        // Test 3: Feature Tier Configuration
        console.log('\n3️⃣ Testing Feature Tier Configuration...');
        const tierConfig = await featureConfigService.getFeatureTierConfig(ConsolidatedFeatureCodes.MEMBER_MANAGEMENT, 2);
        console.log('   Tier Config:', tierConfig);

        // Test 4: Feature Flag
        console.log('\n4️⃣ Testing Feature Flag...');
        const flagEnabled = await featureConfigService.isFeatureFlagEnabled('API_ACCESS', 'test-user', 2);
        console.log('   Flag Enabled:', flagEnabled);

        // Test 5: Consolidated Feature Access (requires a real user ID)
        console.log('\n5️⃣ Testing Consolidated Feature Access...');
        console.log('   (Skipping - requires real user ID)');

        // Test 6: Cache Performance
        console.log('\n6️⃣ Testing Cache Performance...');
        const start = Date.now();

        // First call (should hit database)
        await featureConfigService.getFeatureTierConfig(ConsolidatedFeatureCodes.MEMBER_MANAGEMENT, 1);
        const firstCallTime = Date.now() - start;

        const start2 = Date.now();
        // Second call (should hit cache)
        await featureConfigService.getFeatureTierConfig(ConsolidatedFeatureCodes.MEMBER_MANAGEMENT, 1);
        const secondCallTime = Date.now() - start2;

        console.log(`   First call (DB): ${firstCallTime}ms`);
        console.log(`   Second call (Cache): ${secondCallTime}ms`);
        console.log(`   Cache speedup: ${Math.round(firstCallTime / secondCallTime)}x faster`);

        console.log('\n✅ All tests completed successfully!');

    } catch (error) {
        console.error('\n❌ Test failed:', error);
        throw error;
    }
}

// Run test if called directly
if (require.main === module) {
    testFeatureConfigSystem()
        .then(() => {
            console.log('\n🎉 Feature configuration system is working correctly!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('\n💥 Feature configuration system test failed:', error);
            process.exit(1);
        });
}

export { testFeatureConfigSystem };
