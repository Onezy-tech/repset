const { exec } = require('child_process');
const path = require('path');

console.log('🚀 MASTER SEED SCRIPT FOR TEST DEMO GYM');
console.log('=====================================');
console.log('🎯 This script will create comprehensive, realistic demo data');
console.log('   for your gym management platform client presentations.\n');

console.log('📋 What will be created:');
console.log('   ✅ 45+ realistic gym members with Indian names');
console.log('   ✅ 12 diverse staff members with employment details');
console.log('   ✅ 6 comprehensive membership plans');
console.log('   ✅ 8 class categories with scheduled classes');
console.log('   ✅ Staff attendance records (3 months)');
console.log('   ✅ Member attendance patterns (60 days)');
console.log('   ✅ Payment records and financial transactions');
console.log('   ✅ Payroll records for staff (6 months)');
console.log('   ✅ Member progress tracking with measurements');
console.log('   ✅ Leave management and HR records');
console.log('   ✅ Invoice generation and financial reports');
console.log('   ✅ Notification system with realistic messages\n');

console.log('⚠️  IMPORTANT NOTES:');
console.log('   - This will populate your Test Demo Gym with realistic data');
console.log('   - All data is linked to your existing admin (Ranjeet Singh Rawat)');
console.log('   - Uses Bhopal addresses and Indian names for authenticity');
console.log('   - Financial data includes proper INR amounts and payment methods');
console.log('   - Perfect for showcasing to potential gym clients\n');

// Function to run a script and return a promise
function runScript(scriptPath, scriptName) {
  return new Promise((resolve, reject) => {
    console.log(`🏃 Running ${scriptName}...`);
    const fullPath = path.resolve(scriptPath);
    
    exec(`node "${fullPath}"`, (error, stdout, stderr) => {
      if (error) {
        console.error(`❌ Error in ${scriptName}:`, error.message);
        reject(error);
        return;
      }
      
      if (stderr) {
        console.error(`⚠️  Warning in ${scriptName}:`, stderr);
      }
      
      console.log(stdout);
      console.log(`✅ ${scriptName} completed successfully!\n`);
      resolve();
    });
  });
}

// Main execution function
async function runDemoSeed() {
  try {
    console.log('🎬 Starting comprehensive demo seed generation...\n');
    
    // Step 1: Run the main realistic demo seed
    await runScript(path.join(__dirname, 'realistic-demo-seed.js'), 'Main Demo Seed');
    
    // Step 2: Run the enhanced financial seed
    await runScript(path.join(__dirname, 'enhanced-financial-seed.js'), 'Enhanced Financial Seed');
    
    console.log('🎉 DEMO SEED GENERATION COMPLETED SUCCESSFULLY!');
    console.log('===============================================');
    console.log('');
    console.log('🌟 YOUR TEST DEMO GYM IS NOW FULLY POPULATED!');
    console.log('');
    console.log('📊 Demo Features Ready:');
    console.log('   🏢 Complete gym management system');
    console.log('   👥 Diverse member base with realistic profiles');
    console.log('   💼 Staff management with payroll and attendance');
    console.log('   💰 Comprehensive financial tracking and reporting');
    console.log('   📈 Member progress tracking and analytics');
    console.log('   🏃 Class scheduling and management');
    console.log('   📱 Notification and communication system');
    console.log('   🧾 Professional invoicing and billing');
    console.log('');
    console.log('💡 Perfect for demonstrating:');
    console.log('   ✨ Multi-gym platform capabilities');
    console.log('   ✨ Member engagement and retention features');
    console.log('   ✨ Staff productivity and HR management');
    console.log('   ✨ Financial analytics and revenue tracking');
    console.log('   ✨ Automated business operations');
    console.log('');
    console.log('🎯 Ready to impress potential clients with realistic,');
    console.log('   professional gym management software!');

  } catch (error) {
    console.error('💥 Demo seed generation failed:', error);
    console.log('\n🔧 Troubleshooting:');
    console.log('   1. Make sure your database is running');
    console.log('   2. Verify your .env database connection');
    console.log('   3. Ensure all dependencies are installed: npm install');
    console.log('   4. Check that Prisma is properly configured: npx prisma generate');
    process.exit(1);
  }
}

// Check if this script is being run directly
if (require.main === module) {
  runDemoSeed();
}

module.exports = { runDemoSeed };