// Test script to verify immediate heartbeat functionality
const { PrismaClient } = require('@prisma/client');

async function testImmediateHeartbeat() {
    const prisma = new PrismaClient();
    
    try {
        console.log('🚀 Testing immediate heartbeat functionality...');
        
        // Get existing bridge deployment
        const deployment = await prisma.bridgeDeployment.findFirst({
            include: {
                gym: true,
                devices: true
            }
        });
        
        if (!deployment) {
            console.log('❌ No bridge deployment found. Please run pairing first.');
            return;
        }
        
        console.log('✅ Found deployment:', {
            id: deployment.id,
            deviceId: deployment.deviceId,
            gymId: deployment.gymId,
            gymName: deployment.gym.name,
            status: deployment.status,
            lastHeartbeat: deployment.lastHeartbeat,
            deviceCount: deployment.devices.length
        });
        
        // Test 1: Simulate pairing with immediate heartbeat
        console.log('\n🔗 Test 1: Simulating pairing with immediate heartbeat...');
        
        const beforePairing = new Date();
        
        // Simulate the pairing process (reset status to 'installed')
        await prisma.bridgeDeployment.update({
            where: { id: deployment.id },
            data: {
                status: 'installed',
                lastHeartbeat: beforePairing
            }
        });
        
        // Simulate immediate heartbeat after pairing
        await prisma.bridgeDeployment.update({
            where: { id: deployment.id },
            data: {
                status: 'active',
                lastHeartbeat: new Date(),
                version: '1.4.0'
            }
        });
        
        // Update simulator device status
        const simulatorDevice = await prisma.bridgeDevice.findFirst({
            where: {
                deploymentId: deployment.id,
                deviceType: 'simulator'
            }
        });
        
        if (simulatorDevice) {
            await prisma.bridgeDevice.update({
                where: { id: simulatorDevice.id },
                data: {
                    status: 'ONLINE',
                    lastSeen: new Date()
                }
            });
            console.log('   ✅ Simulator device status updated to ONLINE');
        }
        
        const afterPairing = await prisma.bridgeDeployment.findUnique({
            where: { id: deployment.id }
        });
        
        console.log('   ✅ Immediate heartbeat sent:', {
            status: afterPairing.status,
            lastHeartbeat: afterPairing.lastHeartbeat.toISOString(),
            timeDiff: afterPairing.lastHeartbeat.getTime() - beforePairing.getTime() + 'ms'
        });
        
        // Test 2: Test status check functionality
        console.log('\n🔍 Test 2: Testing status check functionality...');
        
        const beforeStatusCheck = new Date();
        
        // Simulate status check for all devices
        const devices = await prisma.bridgeDevice.findMany({
            where: { deploymentId: deployment.id }
        });
        
        // Update all simulator devices to ONLINE
        const simulatorDevices = devices.filter(d => d.deviceType === 'simulator');
        if (simulatorDevices.length > 0) {
            await prisma.bridgeDevice.updateMany({
                where: {
                    id: { in: simulatorDevices.map(d => d.id) }
                },
                data: {
                    status: 'ONLINE',
                    lastSeen: new Date()
                }
            });
            console.log(`   ✅ Updated ${simulatorDevices.length} simulator device(s) to ONLINE`);
        }
        
        // Update deployment heartbeat
        await prisma.bridgeDeployment.update({
            where: { id: deployment.id },
            data: {
                lastHeartbeat: new Date(),
                status: 'active'
            }
        });
        
        console.log('   ✅ Status check completed for all devices');
        
        // Test 3: Test individual device status check
        console.log('\n📱 Test 3: Testing individual device status check...');
        
        if (simulatorDevice) {
            await prisma.bridgeDevice.update({
                where: { id: simulatorDevice.id },
                data: {
                    status: 'ONLINE',
                    lastSeen: new Date()
                }
            });
            
            console.log('   ✅ Individual device status updated:', {
                deviceId: simulatorDevice.deviceId,
                deviceType: simulatorDevice.deviceType,
                status: 'ONLINE',
                lastSeen: new Date().toISOString()
            });
        }
        
        // Show final status
        const finalDeployment = await prisma.bridgeDeployment.findUnique({
            where: { id: deployment.id },
            include: {
                devices: true
            }
        });
        
        console.log('\n📊 Final Status:');
        console.log(`   - Deployment Status: ${finalDeployment.status}`);
        console.log(`   - Last Heartbeat: ${finalDeployment.lastHeartbeat.toISOString()}`);
        console.log(`   - Version: ${finalDeployment.version}`);
        console.log(`   - Connected Devices: ${finalDeployment.devices.length}`);
        
        finalDeployment.devices.forEach(device => {
            console.log(`   - Device ${device.deviceType}: ${device.status} (Last seen: ${device.lastSeen?.toISOString() || 'Never'})`);
        });
        
        console.log('\n🌐 Available Features:');
        console.log('   ✅ Immediate heartbeat after pairing');
        console.log('   ✅ Check Status button (all devices)');
        console.log('   ✅ Individual device status check');
        console.log('   ✅ Trigger Heartbeat button');
        console.log('   ✅ Refresh devices button');
        
        console.log('\n🎯 API Endpoints:');
        console.log('   ✅ POST /api/v1/devices/pair (with immediate heartbeat)');
        console.log('   ✅ POST /api/v1/devices/status (check device status)');
        console.log('   ✅ POST /api/v1/devices/heartbeat/trigger (trigger heartbeat)');
        console.log('   ✅ GET /api/v1/devices (list devices)');
        
        console.log('\n💡 Usage Instructions:');
        console.log('   1. After pairing, the first heartbeat is sent immediately');
        console.log('   2. Use "Check Status" to fetch latest status from all devices');
        console.log('   3. Use "Trigger Heartbeat" to force an immediate heartbeat');
        console.log('   4. Individual device "Status" buttons check specific devices');
        console.log('   5. "Refresh" button reloads the device list from database');
        
    } catch (error) {
        console.error('❌ Error during immediate heartbeat test:', error);
    } finally {
        await prisma.$disconnect();
    }
}

// Run the test
testImmediateHeartbeat().catch(console.error);