#!/usr/bin/env node

/**
 * Script to manually test cron jobs
 * This allows you to test individual cron jobs without waiting for their scheduled time
 */

const { spawn } = require('child_process');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const cronJobs = [
    {
        name: 'Trial Expiry Job',
        command: 'npx tsx src/server/cron/trialExpiryCron.ts',
        description: 'Check and process trial expirations'
    },
    {
        name: 'Invite Expiration Job', 
        command: 'npx tsx src/server/cron/inviteExpirationCron.ts',
        description: 'Process invite expirations and send reminders'
    },
    {
        name: 'Gym Status Sync Job',
        command: 'npx tsx src/server/cron/gymStatusSyncCron.ts', 
        description: 'Sync gym statuses with subscription states'
    },
    {
        name: 'Subscription-Gym Sync Job',
        command: 'npx tsx src/server/cron/subscriptionGymSyncCron.ts',
        description: 'Comprehensive subscription and gym status sync'
    },
    {
        name: 'Cleanup Maintenance Job',
        command: 'npx tsx src/server/cron/cleanupMaintenanceCron.ts',
        description: 'Clean up expired invites and orphaned records'
    },
    {
        name: 'Monitoring Job',
        command: 'npx tsx src/server/cron/monitoringCron.ts',
        description: 'System monitoring and alerting'
    }
];

function showMenu() {
    console.clear();
    console.log('🧪 Cron Job Testing Menu\n');
    
    cronJobs.forEach((job, index) => {
        console.log(`${index + 1}. ${job.name}`);
        console.log(`   ${job.description}\n`);
    });
    
    console.log(`${cronJobs.length + 1}. Run All Jobs`);
    console.log(`${cronJobs.length + 2}. Exit`);
}

function runCronJob(job) {
    return new Promise((resolve, reject) => {
        console.log(`\n🚀 Starting: ${job.name}`);
        console.log(`Command: ${job.command}\n`);
        
        const startTime = Date.now();
        const child = spawn('npx', job.command.split(' ').slice(1), {
            stdio: 'inherit',
            shell: true
        });
        
        child.on('close', (code) => {
            const duration = Date.now() - startTime;
            console.log(`\n⏱️  Duration: ${duration}ms`);
            
            if (code === 0) {
                console.log(`✅ ${job.name} completed successfully`);
                resolve();
            } else {
                console.log(`❌ ${job.name} failed with exit code ${code}`);
                reject(new Error(`Exit code ${code}`));
            }
        });
        
        child.on('error', (error) => {
            const duration = Date.now() - startTime;
            console.log(`\n⏱️  Duration: ${duration}ms`);
            console.log(`❌ ${job.name} failed:`, error.message);
            reject(error);
        });
    });
}

async function runAllJobs() {
    console.log('\n🚀 Running all cron jobs sequentially...\n');
    
    for (let i = 0; i < cronJobs.length; i++) {
        const job = cronJobs[i];
        try {
            await runCronJob(job);
        } catch (error) {
            console.log(`⚠️  Continuing with next job despite error in ${job.name}`);
        }
        
        // Add a small delay between jobs
        if (i < cronJobs.length - 1) {
            console.log('\n⏳ Waiting 2 seconds before next job...\n');
            await new Promise(resolve => setTimeout(resolve, 2000));
        }
    }
    
    console.log('\n🎉 All jobs completed!');
}

function askQuestion() {
    showMenu();
    
    rl.question('\nSelect an option (1-8): ', async (answer) => {
        const choice = parseInt(answer);
        
        if (choice >= 1 && choice <= cronJobs.length) {
            const job = cronJobs[choice - 1];
            try {
                await runCronJob(job);
            } catch (error) {
                console.log('⚠️  Job execution failed');
            }
            console.log('\nPress Enter to continue...');
            rl.question('', () => askQuestion());
        } else if (choice === cronJobs.length + 1) {
            try {
                await runAllJobs();
            } catch (error) {
                console.log('⚠️  Some jobs may have failed');
            }
            console.log('\nPress Enter to continue...');
            rl.question('', () => askQuestion());
        } else if (choice === cronJobs.length + 2) {
            console.log('👋 Goodbye!');
            rl.close();
        } else {
            console.log('❌ Invalid option. Please try again.');
            setTimeout(askQuestion, 1000);
        }
    });
}

console.log('🧪 Cron Job Testing Tool');
console.log('This tool allows you to manually test cron jobs without waiting for their scheduled time.\n');

askQuestion();