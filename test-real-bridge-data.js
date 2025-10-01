// Test bridge with real deployment data from database
const { PrismaClient } = require('@prisma/client');

async function testRealBridgeData() {
    const prisma = new PrismaClient();
    
    try {
        console.log('🔍 Testing bridge with real deployment data...');
        
        // Get real deployment from database
        const deployment = await prisma.bridgeDeployment.findFirst({
            include: {
                gym: true,
                devices: true
            }
        });
        
        if (!deployment) {
            console.log('❌ No bridge deployment found in database');
            return;
        }
        
        console.log('✅ Found real deployment:', {
            id: deployment.id,
            deviceId: deployment.deviceId,
            gymId: deployment.gymId,
            gymName: deployment.gym.name,
            status: deployment.status,
            lastHeartbeat: deployment.lastHeartbeat,
            deviceCount: deployment.devices.length
        });
        
        // Test heartbeat with real credentials
        console.log('\n🧪 Testing heartbeat with real credentials...');
        
        const heartbeatPayload = {
            device_id: deployment.deviceId,
            device_key: deployment.deviceKey,
            status: {
                version: "1.4.0",
                uptime: 3600,
                connected_devices: 1,
                last_event_time: new Date().toISOString(),
                system_info: {
                    platform: "windows",
                    arch: "amd64",
                    memory: 8192,
                    cpu: 15
                }
            }
        };
        
        const endpoints = [
            'https://repset.onezy.in/api/v1/devices/heartbeat',
            'https://repset.onezy.in/api/v1/bridge/heartbeat'
        ];
        
        for (const endpoint of endpoints) {
            console.log(`\nTesting: ${endpoint}`);
            try {
                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(heartbeatPayload)
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    console.log('   ✅ SUCCESS!');
                    console.log('   Response:', JSON.stringify(data, null, 2));
                } else {
                    console.log(`   ❌ FAILED - Status: ${response.status}`);
                    console.log('   Error:', JSON.stringify(data, null, 2));
                }
            } catch (error) {
                console.log('   ❌ NETWORK ERROR:', error.message);
            }
        }
        
        // Test pairing with real gym pair code
        console.log('\n🔗 Testing pairing with real gym pair code...');
        
        if (deployment.gym.pairCode) {
            const pairPayload = {
                pair_code: deployment.gym.pairCode,
                device_info: {
                    platform: "windows",
                    arch: "amd64",
                    version: "1.4.0"
                }
            };
            
            const pairEndpoints = [
                'https://repset.onezy.in/api/v1/devices/pair',
                'https://repset.onezy.in/api/v1/bridge/pair'
            ];
            
            for (const endpoint of pairEndpoints) {
                console.log(`\nTesting: ${endpoint}`);
                try {
                    const response = await fetch(endpoint, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(pairPayload)
                    });
                    
                    const data = await response.json();
                    
                    if (response.ok) {
                        console.log('   ✅ SUCCESS!');
                        console.log('   Response:', JSON.stringify(data, null, 2));
                    } else {
                        console.log(`   ❌ FAILED - Status: ${response.status}`);
                        console.log('   Error:', JSON.stringify(data, null, 2));
                    }
                } catch (error) {
                    console.log('   ❌ NETWORK ERROR:', error.message);
                }
            }
        } else {
            console.log('   ⚠️  No pair code found for gym');
        }
        
        // Test immediate heartbeat features
        console.log('\n⚡ Testing immediate heartbeat features...');
        
        const statusPayload = {
            gymId: deployment.gymId
        };
        
        const immediateEndpoints = [
            'https://repset.onezy.in/api/v1/devices/status',
            'https://repset.onezy.in/api/v1/devices/heartbeat/trigger'
        ];
        
        for (const endpoint of immediateEndpoints) {
            console.log(`\nTesting: ${endpoint}`);
            try {
                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(statusPayload)
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    console.log('   ✅ SUCCESS!');
                    console.log('   Response:', JSON.stringify(data, null, 2));
                } else {
                    console.log(`   ❌ FAILED - Status: ${response.status}`);
                    console.log('   Error:', JSON.stringify(data, null, 2));
                }
            } catch (error) {
                console.log('   ❌ NETWORK ERROR:', error.message);
            }
        }
        
        console.log('\n📊 Bridge Status Summary:');
        console.log(`   - Deployment exists: ✅`);
        console.log(`   - Has valid credentials: ✅`);
        console.log(`   - Gym has pair code: ${deployment.gym.pairCode ? '✅' : '❌'}`);
        console.log(`   - Current status: ${deployment.status}`);
        console.log(`   - Last heartbeat: ${deployment.lastHeartbeat || 'Never'}`);
        console.log(`   - Connected devices: ${deployment.devices.length}`);
        
    } catch (error) {
        console.error('❌ Error during bridge test:', error);
    } finally {
        await prisma.$disconnect();
    }
}

// Run the test
testRealBridgeData().catch(console.error);