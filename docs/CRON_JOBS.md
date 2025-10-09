# Cron Jobs System

This document explains the automated cron jobs system that has been implemented in your application.

## 🔍 Current Status

**FIXED**: All cron jobs are now properly configured and ready to run automatically.

## 📅 Scheduled Jobs

| Job Name | Schedule | Purpose |
|----------|----------|---------|
| Trial Expiry Job | Daily at 9:00 AM UTC | Check and process trial expirations |
| Invite Expiration Job | Daily at 2:00 AM UTC | Process invite expirations and send reminders |
| Gym Status Sync Job | Every hour | Sync gym statuses with subscription states |
| Subscription-Gym Sync Job | Every 30 minutes | Comprehensive subscription and gym status sync |
| Cleanup Maintenance Job | Weekly on Sundays at 3:00 AM UTC | Clean up expired invites and orphaned records |
| Monitoring Job | Every 15 minutes | System monitoring and alerting |

## 🚀 Quick Start

### 1. Activate Cron Jobs
```bash
# Restart your development server to activate cron jobs
npm run dev
```

### 2. Verify Status
```bash
# Check if cron jobs are running
node scripts/cron-status-monitor.js --once
```

### 3. Test Individual Jobs
```bash
# Interactive testing menu
node scripts/test-cron-jobs.js
```

## 🔧 Configuration

### Environment Variables
- `ENABLE_CRON_JOBS=true` - Enables cron jobs in development
- `NODE_ENV=production` - Automatically enables cron jobs in production

### Files Structure
```
src/server/
├── cron/
│   ├── cronScheduler.ts          # Main scheduler
│   ├── trialExpiryCron.ts        # Trial expiry job
│   ├── inviteExpirationCron.ts   # Invite expiration job
│   ├── gymStatusSyncCron.ts      # Gym status sync job
│   ├── subscriptionGymSyncCron.ts # Subscription sync job
│   ├── cleanupMaintenanceCron.ts # Cleanup job
│   └── monitoringCron.ts         # Monitoring job
├── services/scheduled/
│   ├── trialExpiryJob.ts         # Trial expiry service
│   ├── inviteExpirationJob.ts    # Invite expiration service
│   ├── gymStatusSyncJob.ts       # Gym status sync service
│   ├── subscriptionGymSyncJob.ts # Subscription sync service
│   └── cleanupMaintenanceJob.ts  # Cleanup service
└── init.ts                       # Server initialization
```

## 📊 Monitoring

### Real-time Monitoring
```bash
# Continuous monitoring (updates every 10 seconds)
node scripts/cron-status-monitor.js
```

### Check Logs
Cron job execution is logged in your server console with prefixes:
- `🔄 Starting cron job: [jobName]`
- `✅ Completed cron job: [jobName] (duration)`
- `❌ Failed cron job: [jobName] (duration)`

## 🧪 Testing

### Manual Job Execution
```bash
# Interactive menu to test individual jobs
node scripts/test-cron-jobs.js
```

### Test Initialization
```bash
# Test cron scheduler initialization
node scripts/test-cron-init.js
```

## 🌐 Production Deployment

Cron jobs automatically activate in production environments:
- No additional configuration required
- Uses UTC timezone for consistency
- Comprehensive error handling and logging
- Automatic retry logic for failed jobs

## 🔧 Troubleshooting

### Cron Jobs Not Running
1. Check environment variable: `ENABLE_CRON_JOBS=true` in `.env`
2. Restart your development server
3. Verify database connection is working
4. Check server logs for initialization errors

### Individual Job Failures
1. Check server logs for specific error messages
2. Verify database connectivity
3. Test job manually using `node scripts/test-cron-jobs.js`
4. Check job-specific service files for issues

### Performance Issues
- Jobs are designed to run in background without blocking requests
- Each job includes execution time monitoring
- Failed jobs don't crash the server
- Jobs include proper cleanup and resource management

## 📈 Job Details

### Trial Expiry Job
- Checks for expiring and expired trials
- Sends notifications to users
- Updates subscription statuses
- Syncs gym statuses accordingly

### Invite Expiration Job
- Processes expired invitations
- Sends reminder emails before expiration
- Cleans up expired invite records
- Maintains invite statistics

### Gym Status Sync Job
- Ensures gym statuses match subscription states
- Handles subscription renewals and cancellations
- Updates gym access permissions
- Maintains data consistency

### Subscription-Gym Sync Job
- Comprehensive sync between subscriptions and gyms
- Handles complex state transitions
- Processes batch updates efficiently
- Maintains audit trails

### Cleanup Maintenance Job
- Removes old expired invites
- Cleans up orphaned database records
- Optimizes database performance
- Maintains system health

### Monitoring Job
- Tracks system health metrics
- Sends alerts for critical issues
- Generates performance reports
- Maintains service availability

## 🛠️ Maintenance

### Regular Tasks
- Monitor cron job execution logs
- Review job performance metrics
- Update job schedules if needed
- Test jobs after major deployments

### Scaling Considerations
- Jobs are designed for single-instance execution
- Use database locks to prevent concurrent runs
- Consider job queues for high-volume processing
- Monitor resource usage during peak times

## 📞 Support

If you encounter issues with cron jobs:
1. Check this README for common solutions
2. Review server logs for error messages
3. Use the provided monitoring and testing tools
4. Verify environment configuration

---

**Status**: ✅ All cron jobs are configured and ready to run automatically.
**Last Updated**: October 9, 2025