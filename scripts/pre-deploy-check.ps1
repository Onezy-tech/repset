# Pre-deployment checklist script for Windows
# Run this before deploying to ensure everything is ready

$ErrorActionPreference = "Stop"

Write-Host "🔍 Pre-Deployment Checklist" -ForegroundColor Cyan
Write-Host "============================" -ForegroundColor Cyan
Write-Host ""

# Check if there are uncommitted migration files
Write-Host "1️⃣ Checking for uncommitted migrations..." -ForegroundColor Yellow
$uncommittedMigrations = git status --porcelain prisma/migrations | Select-String '^\?\?'
if ($uncommittedMigrations) {
    Write-Host "❌ ERROR: You have uncommitted migration files!" -ForegroundColor Red
    Write-Host "   Please commit them before deploying:" -ForegroundColor Red
    Write-Host "   git add prisma/migrations" -ForegroundColor Yellow
    Write-Host "   git commit -m 'Add migration: <description>'" -ForegroundColor Yellow
    exit 1
} else {
    Write-Host "✅ All migrations are committed" -ForegroundColor Green
}
Write-Host ""

# Check migration status
Write-Host "2️⃣ Checking migration status..." -ForegroundColor Yellow
$migrateStatus = npx prisma migrate status 2>&1 | Out-String
if ($migrateStatus -match "Database schema is up to date") {
    Write-Host "✅ Local database is up to date" -ForegroundColor Green
} else {
    Write-Host "⚠️  WARNING: Local database has pending migrations" -ForegroundColor Yellow
    Write-Host "   Run: npm run db:migrate" -ForegroundColor Yellow
}
Write-Host ""

# Check if schema and migrations are in sync
Write-Host "3️⃣ Validating schema..." -ForegroundColor Yellow
try {
    npx prisma validate | Out-Null
    Write-Host "✅ Schema is valid" -ForegroundColor Green
} catch {
    Write-Host "❌ ERROR: Schema validation failed" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Check if Prisma client is generated
Write-Host "4️⃣ Checking Prisma Client..." -ForegroundColor Yellow
if (Test-Path "node_modules/.prisma/client") {
    Write-Host "✅ Prisma Client is generated" -ForegroundColor Green
} else {
    Write-Host "⚠️  WARNING: Prisma Client not found, generating..." -ForegroundColor Yellow
    npx prisma generate
}
Write-Host ""

# Check environment variables
Write-Host "5️⃣ Checking environment variables..." -ForegroundColor Yellow
if ([string]::IsNullOrEmpty($env:DATABASE_URL)) {
    Write-Host "⚠️  WARNING: DATABASE_URL not set in current environment" -ForegroundColor Yellow
    Write-Host "   Make sure it's set in your deployment platform" -ForegroundColor Yellow
} else {
    Write-Host "✅ DATABASE_URL is set" -ForegroundColor Green
}
Write-Host ""

Write-Host "============================" -ForegroundColor Cyan
Write-Host "✅ Pre-deployment checks complete!" -ForegroundColor Green
Write-Host ""
Write-Host "📝 Deployment Checklist:" -ForegroundColor Cyan
Write-Host "   □ All migrations committed"
Write-Host "   □ Schema validated"
Write-Host "   □ DATABASE_URL set in deployment platform"
Write-Host "   □ Backup database (if production)"
Write-Host "   □ Test migrations on staging first"
Write-Host ""
Write-Host "🚀 Ready to deploy!" -ForegroundColor Green
