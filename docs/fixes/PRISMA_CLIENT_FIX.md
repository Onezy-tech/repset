# Prisma Client Fix Guide

## Problem

You're seeing this error:
```
The column `(not available)` does not exist in the current database
```

This happens because the Prisma client is out of sync with your database schema after running the migration that removed `totalPaid` and `outstandingAmount` fields.

## Solution

Your Prisma client is generated to a custom location: `src/lib/prisma/generated`

Follow these steps to fix it:

### Step 1: Stop the Development Server

Press `Ctrl+C` in your terminal to stop the running dev server.

### Step 2: Delete the Old Generated Client

```bash
# Windows PowerShell
Remove-Item -Recurse -Force src\lib\prisma\generated

# Or manually delete the folder:
# src/lib/prisma/generated
```

### Step 3: Regenerate the Prisma Client

```bash
npx prisma generate
```

This will regenerate the Prisma client with the updated schema (without `totalPaid` and `outstandingAmount`).

### Step 4: Restart the Development Server

```bash
npm run dev
```

## Verification

After restarting, the errors should be gone. You should see:
- ✅ No more "column `(not available)` does not exist" errors
- ✅ Application loads correctly
- ✅ Members page works
- ✅ Dashboard works

## Why This Happened

1. The database migration removed `totalPaid` and `outstandingAmount` columns ✅
2. The Prisma schema was updated to remove these fields ✅
3. But the generated Prisma client still had references to these fields ❌
4. Regenerating the client syncs it with the new schema ✅

## Alternative: Quick Command

If you want to do everything in one go:

```bash
# Stop server (Ctrl+C), then run:
npx prisma generate && npm run dev
```

## Still Having Issues?

If you still see errors after regenerating:

### Check 1: Verify the schema is correct

Open `prisma/schema.prisma` and search for `GymSubscription`. It should NOT have:
- `totalPaid`
- `outstandingAmount`

It SHOULD have:
- `lastPaymentDate`

### Check 2: Verify the migration ran

```bash
npx prisma migrate status
```

You should see the migration `20260106230725_remove_calculated_financial_fields` as applied.

### Check 3: Clear Next.js cache

```bash
# Delete .next folder
Remove-Item -Recurse -Force .next

# Rebuild
npm run build
npm run dev
```

### Check 4: Verify database state

Connect to your database and check if the columns are actually removed:

```sql
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'GymSubscription';
```

You should NOT see `totalPaid` or `outstandingAmount` in the results.

## Need to Rollback?

If you need to rollback the migration:

```bash
# This will undo the last migration
npx prisma migrate resolve --rolled-back 20260106230725_remove_calculated_financial_fields
```

Then restore the fields in your schema and regenerate:

```bash
npx prisma generate
```

## Summary

**Quick Fix (Most Common)**:
```bash
# 1. Stop server (Ctrl+C)
# 2. Regenerate client
npx prisma generate
# 3. Restart server
npm run dev
```

This should resolve the issue in 99% of cases!
