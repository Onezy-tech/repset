# Platform Plans Auto-Seeding System

## Overview

The platform plans auto-seeding system ensures that subscription plans are always available in the database across all environments (development, preview, and production). This prevents issues when new users try to register gyms.

## How It Works

### Automatic Seeding

The system automatically checks and seeds platform plans on application startup:

1. **On Server Start**: When the Next.js server starts, it checks if platform plans exist
2. **Missing Plans**: If plans are missing or incomplete, it automatically seeds them
3. **Updates**: If plans exist but pricing has changed, it updates them
4. **No Duplicates**: The system prevents duplicate plans by checking name and tier

### Plans Seeded

The following plans are automatically seeded from `src/lib/pricing/data.ts`:

- **Launch** (Tier 1)
  - Price: ₹799/month
  - Gym Limit: 1
  - Trial: 90 days

- **Scale** (Tier 2)
  - Price: ₹1,699/month
  - Gym Limit: 3
  - Trial: 180 days

- **Dominate** (Tier 3)
  - Price: ₹3,499/month
  - Gym Limit: 5
  - Trial: 180 days

**Note**: Enterprise plan is skipped as it requires custom pricing.

## Manual Seeding

You can manually seed or update plans using the provided script:

```bash
# Run the manual seed script
npm run seed:plans
```

This will:
- Create missing plans
- Update existing plans with new pricing
- Display all active plans after seeding

## Logs

The seeding system provides detailed logs:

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

## Environment Support

The auto-seeding works in all environments:

- **Development** (localhost): Seeds on first run
- **Preview** (repset.onezy.in): Seeds on deployment
- **Production**: Seeds on deployment

## Database Schema

Plans are stored in the `PlatformPlan` table:

```prisma
model PlatformPlan {
  id            String   @id @default(cuid())
  name          String
  description   String?
  price         Decimal  @db.Decimal(10, 2)
  duration      Int      // Days (30 for monthly)
  trialDuration Int      // Trial days
  gymLimit      Int      // Max gyms allowed
  tier          Int      // Plan tier
  status        PlatformPlanStatus @default(ACTIVE)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}
```

## Updating Plans

To update plan pricing or details:

1. Edit `src/lib/pricing/data.ts`
2. Restart the server (auto-seed will update plans)
3. Or run `npm run seed:plans` manually

## Troubleshooting

### Plans Not Seeding

If plans aren't seeding automatically:

1. Check server logs for errors
2. Verify database connection
3. Run manual seed: `npm run seed:plans`

### Duplicate Plans

The system prevents duplicates by checking:
- Plan name
- Plan tier

If you see duplicates, they likely have different names or tiers.

### Custom Plans

Enterprise/custom plans are intentionally skipped during auto-seeding as they require manual pricing configuration.

## API Functions

The seeding module exports useful functions:

```typescript
import { 
  autoSeedPlatformPlans,
  checkPlatformPlansExist,
  seedPlatformPlans,
  getActivePlatformPlans,
  getPlatformPlanByTier,
  getPlatformPlanByName
} from '@/lib/seed/platformPlans';

// Check if plans exist
const exist = await checkPlatformPlansExist();

// Get all active plans
const plans = await getActivePlatformPlans();

// Get specific plan
const launchPlan = await getPlatformPlanByName('Launch');
const tier2Plan = await getPlatformPlanByTier(2);
```

## Integration

The auto-seed is integrated into `src/server/init.ts` and runs automatically when the server starts. No manual intervention is required.
