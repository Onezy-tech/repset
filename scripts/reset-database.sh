#!/bin/bash

# Database Reset Script
# This script will reset your database and create fresh migrations
# WARNING: This will DELETE ALL DATA in your database!

set -e  # Exit on error

echo "🔄 RepSet Database Reset Script"
echo "================================"
echo ""
echo "⚠️  WARNING: This will DELETE ALL DATA in your database!"
echo ""
read -p "Are you sure you want to continue? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo "❌ Database reset cancelled."
    exit 0
fi

echo ""
echo "📋 Step 1: Backing up current schema..."
cp prisma/schema.prisma prisma/schema.prisma.backup
echo "✅ Schema backed up to prisma/schema.prisma.backup"

echo ""
echo "📋 Step 2: Removing old migrations..."
if [ -d "prisma/migrations" ]; then
    rm -rf prisma/migrations
    echo "✅ Old migrations removed"
else
    echo "ℹ️  No migrations directory found"
fi

echo ""
echo "📋 Step 3: Resetting database..."
npx prisma migrate reset --force --skip-seed
echo "✅ Database reset complete"

echo ""
echo "📋 Step 4: Creating initial migration..."
npx prisma migrate dev --name init
echo "✅ Initial migration created"

echo ""
echo "📋 Step 5: Generating Prisma Client..."
npx prisma generate
echo "✅ Prisma Client generated"

echo ""
echo "📋 Step 6: Verifying migration status..."
npx prisma migrate status
echo ""

echo "✅ Database reset complete!"
echo ""
echo "📝 Next steps:"
echo "   1. Run 'npm run db:seed' to populate with demo data (optional)"
echo "   2. Start your development server with 'npm run dev'"
echo ""
echo "💡 Your old schema was backed up to: prisma/schema.prisma.backup"
