# Platform Plans Auto-Seed System ✅

## What Was Created

An automatic seeding system that ensures platform subscription plans are always available in the database across all environments (development, preview, production).

## Files Created

1. **`src/lib/seed/platformPlans.ts`** - Core seeding logic
   - Auto-checks if plans exist
   - Seeds missing plans
   - Updates existing plans
   - Provides utility functions

2. **`scripts/seed-platform-plans.ts`** - Manual seed script
   - Run with: `npm run seed:plans`
   - Displays all active plans after seeding

3. **`docs/PLATFORM_PLANS_SEEDING.md`** - Complete documentation

## Files Modified

1. **`src/server/init.ts`** - Added auto-seed on server startup
2. **`package.json`** - Added `seed:plans` script

## How It Works

### Automatic (On Server Start)
```
Server Starts → Check Plans → Missing? → Auto-Seed → Ready!
```

The system runs automatically when your Next.js server starts. No manual intervention needed!

### Manual (When Needed)
```bash
npm run seed:plans
```

## Plans Seeded

| Plan | Tier | Price | Gym Limit | Trial |
|------|------|-------|-----------|-------|
| Launch | 1 | ₹799/month | 1 | 90 days |
| Scale | 2 | ₹1,699/month | 3 | 180 days |
| Dominate | 3 | ₹3,499/month | 5 | 180 days |

**Note**: Enterprise plan is skipped (requires custom pricing)

## What You'll See in Logs

When the server starts, you'll see:

```
🔍 Checking if platform plans need seeding...
📦 Platform plans not found or incomplete. Starting auto-seed...
🌱 Starting platform plans seeding...
✨ Created plan: Launch (Tier 1) - ₹799/month
✨ Created plan: Scale (Tier 2) - ₹1699/month
✨ Created plan: Dominate (Tier 3) - ₹3499/month
⏭️  Skipping custom plan: Enterprise
================================================================================
🌱 Platform Plans Seeding Complete:
  ✨ Created: 3
  ✅ Updated: 0
  ⏭️  Skipped: 1
================================================================================
✅ Platform plans auto-seeding completed successfully!
```

## Benefits

✅ **No More Missing Plans** - Plans are always available
✅ **Works Everywhere** - Development, preview, production
✅ **Auto-Updates** - Change pricing in code, restart server
✅ **No Duplicates** - Smart checking prevents duplicates
✅ **Safe** - Won't crash app if seeding fails
✅ **Manual Override** - Run `npm run seed:plans` anytime

## Usage Examples

### Get Active Plans
```typescript
import { getActivePlatformPlans } from '@/lib/seed/platformPlans';

const plans = await getActivePlatformPlans();
```

### Get Specific Plan
```typescript
import { getPlatformPlanByName, getPlatformPlanByTier } from '@/lib/seed/platformPlans';

const launchPlan = await getPlatformPlanByName('Launch');
const tier2Plan = await getPlatformPlanByTier(2);
```

### Check If Plans Exist
```typescript
import { checkPlatformPlansExist } from '@/lib/seed/platformPlans';

const exist = await checkPlatformPlansExist();
```

## Updating Plans

To update pricing or plan details:

1. Edit `src/lib/pricing/data.ts`
2. Restart server (auto-updates) OR run `npm run seed:plans`

## Testing

### 1. Restart your Docker container to see auto-seed:

```bash
docker-compose restart web
```

Watch the logs for the seeding messages!

### 2. Check what plans exist:

```bash
npm run check:plans
```

This will show all active plans in your database.

### 3. Manually seed/update plans:

```bash
npm run seed:plans
```

## Next Steps

The system is ready to use! Just restart your server and the plans will be automatically seeded if they don't exist.
