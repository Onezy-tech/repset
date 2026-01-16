#!/bin/bash
# Pre-deployment checklist script
# Run this before deploying to ensure everything is ready

set -e

echo "🔍 Pre-Deployment Checklist"
echo "============================"
echo ""

# Check if there are uncommitted migration files
echo "1️⃣ Checking for uncommitted migrations..."
if git status --porcelain prisma/migrations | grep -q '^??'; then
    echo "❌ ERROR: You have uncommitted migration files!"
    echo "   Please commit them before deploying:"
    echo "   git add prisma/migrations"
    echo "   git commit -m 'Add migration: <description>'"
    exit 1
else
    echo "✅ All migrations are committed"
fi
echo ""

# Check migration status
echo "2️⃣ Checking migration status..."
if npx prisma migrate status | grep -q "Database schema is up to date"; then
    echo "✅ Local database is up to date"
else
    echo "⚠️  WARNING: Local database has pending migrations"
    echo "   Run: npm run db:migrate"
fi
echo ""

# Check if schema and migrations are in sync
echo "3️⃣ Validating schema..."
if npx prisma validate; then
    echo "✅ Schema is valid"
else
    echo "❌ ERROR: Schema validation failed"
    exit 1
fi
echo ""

# Check if Prisma client is generated
echo "4️⃣ Checking Prisma Client..."
if [ -d "node_modules/.prisma/client" ]; then
    echo "✅ Prisma Client is generated"
else
    echo "⚠️  WARNING: Prisma Client not found, generating..."
    npx prisma generate
fi
echo ""

# Check environment variables
echo "5️⃣ Checking environment variables..."
if [ -z "$DATABASE_URL" ]; then
    echo "⚠️  WARNING: DATABASE_URL not set in current environment"
    echo "   Make sure it's set in your deployment platform"
else
    echo "✅ DATABASE_URL is set"
fi
echo ""

echo "============================"
echo "✅ Pre-deployment checks complete!"
echo ""
echo "📝 Deployment Checklist:"
echo "   □ All migrations committed"
echo "   □ Schema validated"
echo "   □ DATABASE_URL set in deployment platform"
echo "   □ Backup database (if production)"
echo "   □ Test migrations on staging first"
echo ""
echo "🚀 Ready to deploy!"
