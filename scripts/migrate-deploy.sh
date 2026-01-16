#!/bin/bash
# Migration deployment script
# This script safely applies pending migrations to the database

set -e  # Exit on error

echo "🔍 Checking migration status..."
npx prisma migrate status

echo ""
echo "🚀 Deploying pending migrations..."
npx prisma migrate deploy

echo ""
echo "✅ Migrations deployed successfully!"
echo ""
echo "📊 Current migration status:"
npx prisma migrate status
