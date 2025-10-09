#!/usr/bin/env node

/**
 * Cron Status Monitor
 * Real-time monitoring of cron job status and health
 */

const fs = require('fs');
const path = require('path');

class CronStatusMonitor {
    constructor() {
        this.isRunning = false;
        this.monitorInterval = null;
    }

    async checkCronJobHealth() {
        const report = {
            timestamp: new Date().toISOString(),
            status: 'healthy',
            issues: [],
            jobs: {}
        };

        // Check if cron scheduler exists and is properly configured
        const schedulerPath = 'src/server/cron/cronScheduler.ts';
        if (!fs.existsSync(schedulerPath)) {
            report.status = 'critical';
            report.issues.push('Cron scheduler file missing');
        }

        // Check if cron jobs are defined
        const cronJobPaths = [
            'src/server/services/scheduled/trialExpiryJob.ts',
            'src/server/services/scheduled/inviteExpirationJob.ts',
            'src/server/services/scheduled/cleanupMaintenanceJob.ts',
            'src/server/services/scheduled/gymStatusSyncJob.ts',
            'src/server/services/scheduled/subscriptionGymSyncJob.ts'
        ];

        const cronExecutionPaths = [
            'src/server/cron/trialExpiryCron.ts',
            'src/server/cron/inviteExpirationCron.ts',
            'src/server/cron/cleanupMaintenanceCron.ts',
            'src/server/cron/gymStatusSyncCron.ts',
            'src/server/cron/subscriptionGymSyncCron.ts',
            'src/server/cron/monitoringCron.ts'
        ];

        // Check job service files
        for (const jobPath of cronJobPaths) {
            const jobName = path.basename(jobPath, '.ts');
            const exists = fs.existsSync(jobPath);
            
            report.jobs[jobName] = {
                serviceFile: exists ? 'found' : 'missing',
                executionFile: 'unknown',
                lastRun: 'unknown',
                status: exists ? 'ready' : 'missing'
            };

            if (!exists) {
                report.status = 'degraded';
                report.issues.push(`Missing job service file: ${jobName}`);
            }
        }

        // Check execution files
        for (const execPath of cronExecutionPaths) {
            const jobName = path.basename(execPath, 'Cron.ts') + 'Job';
            const exists = fs.existsSync(execPath);
            
            if (report.jobs[jobName]) {
                report.jobs[jobName].executionFile = exists ? 'found' : 'missing';
            } else {
                report.jobs[jobName] = {
                    serviceFile: 'unknown',
                    executionFile: exists ? 'found' : 'missing',
                    lastRun: 'unknown',
                    status: exists ? 'ready' : 'missing'
                };
            }

            if (!exists) {
                report.status = 'degraded';
                report.issues.push(`Missing execution file: ${jobName}`);
            }
        }

        // Check environment configuration
        const nodeEnv = process.env.NODE_ENV || 'development';
        const cronEnabled = process.env.ENABLE_CRON_JOBS === 'true';
        const shouldRunInProd = nodeEnv === 'production';

        report.environment = {
            NODE_ENV: nodeEnv,
            ENABLE_CRON_JOBS: cronEnabled,
            shouldRun: shouldRunInProd || cronEnabled
        };

        if (!report.environment.shouldRun) {
            report.status = 'disabled';
            report.issues.push('Cron jobs are disabled (not in production and ENABLE_CRON_JOBS not set)');
        }

        // Check package dependencies
        try {
            const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
            const hasNodeCron = packageJson.dependencies && packageJson.dependencies['node-cron'];
            
            report.dependencies = {
                'node-cron': hasNodeCron ? 'installed' : 'missing'
            };

            if (!hasNodeCron) {
                report.status = 'critical';
                report.issues.push('node-cron package not installed');
            }
        } catch (error) {
            report.status = 'critical';
            report.issues.push('Cannot read package.json');
        }

        return report;
    }

    displayReport(report) {
        console.clear();
        console.log('🔍 Cron Job Status Monitor\n');
        
        // Status indicator
        const statusEmoji = {
            'healthy': '🟢',
            'degraded': '🟡', 
            'critical': '🔴',
            'disabled': '⚪'
        };
        
        console.log(`${statusEmoji[report.status]} Overall Status: ${report.status.toUpperCase()}`);
        
        if (report.issues.length > 0) {
            console.log('\n⚠️  Issues:');
            report.issues.forEach(issue => console.log(`   • ${issue}`));
        }

        // Environment status
        console.log('\n🌍 Environment:');
        console.log(`   NODE_ENV: ${report.environment.NODE_ENV}`);
        console.log(`   ENABLE_CRON_JOBS: ${report.environment.ENABLE_CRON_JOBS}`);
        console.log(`   Should Run: ${report.environment.shouldRun ? '✅' : '❌'}`);

        // Dependencies
        if (report.dependencies) {
            console.log('\n📦 Dependencies:');
            Object.entries(report.dependencies).forEach(([dep, status]) => {
                const emoji = status === 'installed' ? '✅' : '❌';
                console.log(`   ${emoji} ${dep}: ${status}`);
            });
        }

        // Job status
        console.log('\n📋 Job Status:');
        Object.entries(report.jobs).forEach(([jobName, jobInfo]) => {
            const serviceEmoji = jobInfo.serviceFile === 'found' ? '✅' : '❌';
            const execEmoji = jobInfo.executionFile === 'found' ? '✅' : '❌';
            
            console.log(`   ${serviceEmoji}${execEmoji} ${jobName}`);
            console.log(`      Service: ${jobInfo.serviceFile} | Execution: ${jobInfo.executionFile}`);
        });

        // Recommendations
        console.log('\n💡 Recommendations:');
        if (report.status === 'critical') {
            console.log('   • Fix critical issues immediately');
            console.log('   • Check file paths and dependencies');
        } else if (report.status === 'degraded') {
            console.log('   • Address missing files');
            console.log('   • Verify cron job configuration');
        } else if (report.status === 'disabled') {
            console.log('   • Set ENABLE_CRON_JOBS=true to enable in development');
            console.log('   • Cron jobs run automatically in production');
        } else {
            console.log('   • All systems operational');
            console.log('   • Monitor logs for execution status');
        }

        console.log(`\n🕐 Last updated: ${new Date(report.timestamp).toLocaleString()}`);
    }

    async start() {
        if (this.isRunning) {
            console.log('Monitor is already running');
            return;
        }

        this.isRunning = true;
        console.log('🚀 Starting cron status monitor...\n');
        
        // Initial check
        const report = await this.checkCronJobHealth();
        this.displayReport(report);

        // Set up periodic monitoring
        this.monitorInterval = setInterval(async () => {
            try {
                const report = await this.checkCronJobHealth();
                this.displayReport(report);
            } catch (error) {
                console.error('❌ Error during monitoring:', error);
            }
        }, 10000); // Check every 10 seconds

        // Handle graceful shutdown
        process.on('SIGINT', () => {
            this.stop();
        });

        process.on('SIGTERM', () => {
            this.stop();
        });
    }

    stop() {
        if (!this.isRunning) {
            return;
        }

        console.log('\n👋 Stopping monitor...');
        
        if (this.monitorInterval) {
            clearInterval(this.monitorInterval);
            this.monitorInterval = null;
        }

        this.isRunning = false;
        process.exit(0);
    }

    async runOnce() {
        const report = await this.checkCronJobHealth();
        this.displayReport(report);
        
        return report;
    }
}

// CLI interface
const args = process.argv.slice(2);
const monitor = new CronStatusMonitor();

if (args.includes('--once') || args.includes('-o')) {
    // Run once and exit
    monitor.runOnce().catch(console.error);
} else {
    // Start continuous monitoring
    monitor.start().catch(console.error);
}