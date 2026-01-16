# Deployment Guide

## Quick Deploy to Vercel

The project is configured for seamless Vercel deployment:

```bash
npm run vercel-build
```

This will:
1. Install dependencies
2. Generate Prisma Client
3. Build the Next.js application

## Database Setup

### First-Time Production Database Setup

If deploying to a database that already has tables but no migration history, you need to baseline it:

1. Go to your Neon console: https://console.neon.tech
2. Open the SQL Editor for your database
3. Run the baseline SQL from `scripts/baseline-direct.sql`

This creates the `_prisma_migrations` table and marks all existing migrations as applied.

### Future Migrations

After baselining, you can add migrations back to the build process:

```json
"vercel-build": "npm install --legacy-peer-deps && prisma generate && prisma migrate deploy && next build"
```

## Environment Variables

Ensure these are set in your Vercel project:

- `DATABASE_URL` - Your Neon database connection string (pooled)
- `CLERK_SECRET_KEY` - Clerk authentication secret
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` - Clerk public key
- All other required env vars from `.env.example`

## Troubleshooting

### P3005 Error (Database not empty)

If you see "The database schema is not empty" error:
- Run the baseline SQL script in your database
- Or temporarily remove `prisma migrate deploy` from the build script

### Build Failures

Check:
- All environment variables are set
- Database is accessible from Vercel
- No TypeScript errors in the codebase
