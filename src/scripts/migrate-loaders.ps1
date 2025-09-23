# Migration script for updating loaders to unified system

Write-Host "Finding files with Loader2 usage..." -ForegroundColor Yellow
Select-String -Path "src\**\*.tsx" -Pattern "Loader2" | Select-Object Path -Unique | ForEach-Object { 
    Write-Host "  - $($_.Path)" -ForegroundColor White
}

Write-Host "\nCommon patterns to replace:" -ForegroundColor Cyan
Write-Host "  Loader2 -> SmallLoader with duration={0}" -ForegroundColor White

Write-Host "\nFiles already updated:" -ForegroundColor Green
Write-Host "  - src/components/ui/Loader.tsx" -ForegroundColor Green
Write-Host "  - src/components/ui/InlineLoader.tsx" -ForegroundColor Green
Write-Host "  - src/components/simple-support/TicketCreateForm.tsx" -ForegroundColor Green
Write-Host "  - src/components/ClerkStatus.tsx" -ForegroundColor Green
Write-Host "  - src/components/gym/GymAccessGuard.tsx" -ForegroundColor Green
