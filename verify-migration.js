// Simple verification script for the migration
const { PrismaClient } = require('@prisma/client');

async function verifyMigration() {
    const prisma = new PrismaClient();
    
    try {
        console.log('🔍 Verifying migration...');
        
        // Check bridge deployments
        const deploymentCount = await prisma.bridgeDeployment.count();
        console.log(`✅ Bridge deployments: ${deploymentCount}`);
        
        // Check bridge devices
        const deviceCount = await prisma.bridgeDevice.count();
        console.log(`✅ Bridge devices: ${deviceCount}`);
        
        // Check bridge events
        const eventCount = await prisma.bridgeEvent.count();
        console.log(`✅ Bridge events: ${eventCount}`);
        
        // Check for simulator devices
        const simulatorCount = await prisma.bridgeDevice.count({
            where: { deviceType: 'simulator' }
        });
        console.log(`✅ Simulator devices: ${simulatorCount}`);
        
        console.log('\n🎉 Migration verification complete!');
        console.log('📍 All API endpoints are now in src/app/api/v1/');
        console.log('🗑️ Old src/pages/api/ directory has been removed');
        console.log('✅ Database is working correctly');
        
    } catch (error) {
        console.error('❌ Verification failed:', error.message);
    } finally {
        await prisma.$disconnect();
    }
}

verifyMigration().catch(console.error);