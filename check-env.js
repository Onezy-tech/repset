// Quick diagnostic script to check if environment variables are loaded
import dotenv from 'dotenv';
dotenv.config();

console.log('=== Environment Variable Check ===');
console.log('BIOMETRIC_WEBHOOK_SECRET:', process.env.BIOMETRIC_WEBHOOK_SECRET ? '✅ SET' : '❌ NOT SET');
console.log('Value:', process.env.BIOMETRIC_WEBHOOK_SECRET);
console.log('Length:', process.env.BIOMETRIC_WEBHOOK_SECRET?.length || 0);
console.log('================================');
