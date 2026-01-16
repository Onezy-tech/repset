# Migration deployment script for Windows
# This script safely applies pending migrations to the database

$ErrorActionPreference = "Stop"

Write-Host "🔍 Checking migration status..." -ForegroundColor Cyan
npx prisma migrate status

Write-Host ""
Write-Host "🚀 Deploying pending migrations..." -ForegroundColor Yellow
npx prisma migrate deploy

Write-Host ""
Write-Host "✅ Migrations deployed successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "📊 Current migration status:" -ForegroundColor Cyan
npx prisma migrate status
