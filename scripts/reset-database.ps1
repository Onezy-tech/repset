# Database Reset Script (PowerShell)
# This script will reset your database and create fresh migrations
# WARNING: This will DELETE ALL DATA in your database!

$ErrorActionPreference = "Stop"

Write-Host "🔄 RepSet Database Reset Script" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "⚠️  WARNING: This will DELETE ALL DATA in your database!" -ForegroundColor Yellow
Write-Host ""

$confirm = Read-Host "Are you sure you want to continue? (yes/no)"

if ($confirm -ne "yes") {
    Write-Host "❌ Database reset cancelled." -ForegroundColor Red
    exit 0
}

Write-Host ""
Write-Host "📋 Step 1: Backing up current schema..." -ForegroundColor Cyan
Copy-Item "prisma/schema.prisma" "prisma/schema.prisma.backup" -Force
Write-Host "✅ Schema backed up to prisma/schema.prisma.backup" -ForegroundColor Green

Write-Host ""
Write-Host "📋 Step 2: Removing old migrations..." -ForegroundColor Cyan
if (Test-Path "prisma/migrations") {
    Remove-Item -Recurse -Force "prisma/migrations"
    Write-Host "✅ Old migrations removed" -ForegroundColor Green
} else {
    Write-Host "ℹ️  No migrations directory found" -ForegroundColor Gray
}

Write-Host ""
Write-Host "📋 Step 3: Resetting database..." -ForegroundColor Cyan
npx prisma migrate reset --force --skip-seed
Write-Host "✅ Database reset complete" -ForegroundColor Green

Write-Host ""
Write-Host "📋 Step 4: Creating initial migration..." -ForegroundColor Cyan
npx prisma migrate dev --name init
Write-Host "✅ Initial migration created" -ForegroundColor Green

Write-Host ""
Write-Host "📋 Step 5: Generating Prisma Client..." -ForegroundColor Cyan
npx prisma generate
Write-Host "✅ Prisma Client generated" -ForegroundColor Green

Write-Host ""
Write-Host "📋 Step 6: Verifying migration status..." -ForegroundColor Cyan
npx prisma migrate status
Write-Host ""

Write-Host "✅ Database reset complete!" -ForegroundColor Green
Write-Host ""
Write-Host "📝 Next steps:" -ForegroundColor Cyan
Write-Host "   1. Run 'npm run db:seed' to populate with demo data (optional)"
Write-Host "   2. Start your development server with 'npm run dev'"
Write-Host ""
Write-Host "💡 Your old schema was backed up to: prisma/schema.prisma.backup" -ForegroundColor Gray
