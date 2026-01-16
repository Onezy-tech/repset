# Scripts Directory

Utility scripts for database management, deployment, and maintenance.

## Database Management

- `seed-platform-plans.ts` - Seeds platform subscription plans
- `check-platform-plans.ts` - Verifies platform plans are correctly seeded
- `baseline-direct.sql` - Baselines production database with migration history

## Performance Optimization

### User Query Optimization

- `test-user-query-performance.ts` - Tests and benchmarks user query performance
- `diagnose-db-performance.ts` - Diagnoses database performance issues
- `optimize-user-queries.sql` - SQL optimizations for user queries
- `apply-indexes-directly.ts` - Applies database indexes
- `check-optimization-status.sql` - Checks current optimization status

**Quick Fix for Slow Queries:**
```bash
# 1. Check status
psql -U user -d db -f scripts/check-optimization-status.sql

# 2. Apply optimizations
psql -U user -d db -f scripts/optimize-user-queries.sql

# 3. Test performance
npx tsx scripts/test-user-query-performance.ts
```

## Deployment

- `pre-deploy-check.ps1` / `pre-deploy-check.sh` - Pre-deployment validation
- `migrate-deploy.ps1` / `migrate-deploy.sh` - Migration deployment scripts

## Setup

- `setup-android.sh` - Android development environment setup

## Usage

**TypeScript scripts:**
```bash
npx tsx scripts/<script-name>.ts
```

**SQL scripts:**
Run directly in your database console or via psql.

**PowerShell scripts:**
```powershell
.\scripts\<script-name>.ps1
```

## Maintenance Schedule

- **Weekly:** Monitor slow query logs
- **Monthly:** Run check-optimization-status.sql
- **Quarterly:** Run optimize-user-queries.sql
