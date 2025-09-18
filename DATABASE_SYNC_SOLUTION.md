# Database Schema Sync Solution

## Problem
Your Prisma schema includes fields in the `StaffInvite` model that don't exist in the actual database table, causing runtime errors.

## Immediate Fix Applied
✅ Modified `src/lib/auth.ts` to use selective field querying to avoid the missing `enhancedEmploymentDetails` column.

## Complete Solution Steps

### 1. When Database is Available
Run the migration script to add missing columns:

```bash
# Start your database first
docker-compose up -d db  # or however you start your database

# Then run the migration
psql -h localhost -p 5432 -U your_username -d repset -f prisma/migrations/add_enhanced_employment_details.sql

# Or use Prisma to sync the schema
npx prisma db push
```

### 2. Alternative: Reset and Regenerate
If you want to start fresh:

```bash
# Reset the database (WARNING: This will delete all data)
npx prisma migrate reset

# Generate new migration
npx prisma migrate dev --name init_with_enhanced_fields
```

### 3. Verify Schema Sync
After running migrations:

```bash
# Pull the current database schema to verify
npx prisma db pull

# Generate Prisma client
npx prisma generate
```

## Files Modified
- ✅ `src/lib/auth.ts` - Added selective field querying
- ✅ `prisma/migrations/add_enhanced_employment_details.sql` - Migration script created
- ✅ `next.config.mjs` - Fixed CSP violations for Cloudflare Turnstile
- ✅ `prisma/schema.prisma` - Fixed duplicate Invoice relations in User model
- ✅ Regenerated Prisma client to resolve schema inconsistencies

## Missing Database Columns
The following columns need to be added to the `StaffInvite` table:
- `enhancedEmploymentDetails` (TEXT, nullable)
- `message` (TEXT, nullable)  
- `expiresAt` (TIMESTAMP, nullable)
- `status` (VARCHAR(50), default 'PENDING')
- `createdUserId` (TEXT, nullable, FK to User.id)
- `createdStaffProfileId` (TEXT, nullable, FK to StaffProfile.id)

## Next Steps
1. Start your database server
2. Run the migration script provided
3. Test the staff invitation functionality
4. Remove the temporary selective querying once the schema is synced

The CSP violations for Cloudflare Turnstile have been resolved by adding the necessary domains to your Content Security Policy.