# Deployment Checklist

Use this checklist before every deployment to ensure smooth migrations.

## 📋 Pre-Deployment Checklist

### 1. Code & Migrations
- [ ] All code changes committed
- [ ] All migration files committed (`prisma/migrations/`)
- [ ] No uncommitted changes in `prisma/schema.prisma`
- [ ] Migration files have descriptive names

### 2. Local Testing
- [ ] Migrations tested locally: `npm run db:migrate`
- [ ] Migration status clean: `npm run db:migrate:status`
- [ ] Schema validated: `npx prisma validate`
- [ ] Build succeeds locally: `npm run build`
- [ ] No TypeScript errors: `npm run type-check`

### 3. Environment Variables
- [ ] `DATABASE_URL` set in deployment platform
- [ ] All required env vars configured
- [ ] Secrets are not in code/git

### 4. Database Backup (Production Only)
- [ ] Production database backed up
- [ ] Backup verified and accessible
- [ ] Rollback plan documented

### 5. Migration Review
- [ ] Reviewed generated SQL in migration files
- [ ] No destructive operations without data migration
- [ ] Indexes added for new columns if needed
- [ ] Foreign keys properly configured

### 6. Deployment Platform
- [ ] Correct branch selected for deployment
- [ ] Build command includes migrations: `prisma migrate deploy`
- [ ] Start command includes migrations (if applicable)
- [ ] Database connection pooling configured

## 🚀 Deployment Steps

### Step 1: Run Pre-Deployment Check
```bash
npm run deploy:check
```

### Step 2: Review Changes
```bash
# Check what will be deployed
git log origin/main..HEAD --oneline

# Check migration files
git diff origin/main..HEAD -- prisma/migrations
```

### Step 3: Deploy
- **Vercel**: Push to main branch or deploy via CLI
- **Docker**: Build and start container
- **Manual**: Run `npm run db:migrate:deploy && npm start`

### Step 4: Verify Deployment
- [ ] Application starts successfully
- [ ] No migration errors in logs
- [ ] Database schema updated correctly
- [ ] Application functions as expected
- [ ] No 500 errors in monitoring

## 🔍 Post-Deployment Verification

### Check Migration Status
```bash
# In production environment
npm run db:migrate:status
```

Expected output: "Database schema is up to date!"

### Check Application Health
- [ ] Homepage loads
- [ ] Authentication works
- [ ] Database queries succeed
- [ ] No errors in logs
- [ ] API endpoints respond

### Monitor for Issues
- [ ] Check error tracking (first 15 minutes)
- [ ] Monitor database performance
- [ ] Watch for user reports
- [ ] Verify critical features work

## ⚠️ Rollback Plan

If deployment fails:

### Option 1: Rollback Code
```bash
# Revert to previous deployment
git revert HEAD
git push
```

### Option 2: Fix Forward
```bash
# Create a new migration to fix the issue
npm run db:migrate
git add prisma/migrations
git commit -m "Fix: migration issue"
git push
```

### Option 3: Manual Database Fix
```bash
# Mark migration as rolled back
npx prisma migrate resolve --rolled-back "migration_name"

# Or mark as applied if you fixed manually
npx prisma migrate resolve --applied "migration_name"
```

## 🆘 Emergency Contacts

- **Database Admin**: [Contact Info]
- **DevOps Team**: [Contact Info]
- **On-Call Engineer**: [Contact Info]

## 📊 Deployment Log Template

```
Date: YYYY-MM-DD
Time: HH:MM
Deployer: [Name]
Branch: [branch-name]
Commit: [commit-hash]

Migrations Applied:
- [migration-name-1]
- [migration-name-2]

Pre-Deployment Checks: ✅ Passed
Deployment Status: ✅ Success / ❌ Failed
Post-Deployment Verification: ✅ Passed

Issues Encountered: None / [Description]
Rollback Required: No / Yes - [Reason]

Notes:
[Any additional notes]
```

## 🎯 Success Criteria

Deployment is successful when:
- ✅ All migrations applied without errors
- ✅ Application starts and runs normally
- ✅ No increase in error rates
- ✅ Database queries perform as expected
- ✅ All critical features functional
- ✅ No user-reported issues

## 📚 Additional Resources

- [MIGRATION_GUIDE.md](../MIGRATION_GUIDE.md)
- [MIGRATION_QUICK_REFERENCE.md](../MIGRATION_QUICK_REFERENCE.md)
- [MIGRATION_FIX_SUMMARY.md](../MIGRATION_FIX_SUMMARY.md)

---

**Remember:** A successful deployment is a boring deployment. Follow the checklist! ✅
