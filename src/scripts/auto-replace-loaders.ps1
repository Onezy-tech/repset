# Automated loader replacement script
Write-Host "🚀 Starting automated loader replacement..." -ForegroundColor Green

# Common patterns to replace
$patterns = @(
    @{
        Old = '<Loader2 className="([^"]*animate-spin[^"]*)" />'
        New = '<SmallLoader size="xs" showText={false} duration={0} className="$1" />'
        AddImport = 'import { SmallLoader } from "@/components/ui/UnifiedLoader";'
    },
    @{
        Old = '<Loader2 className="animate-spin" />'
        New = '<SmallLoader size="xs" showText={false} duration={0} />'
        AddImport = 'import { SmallLoader } from "@/components/ui/UnifiedLoader";'
    },
    @{
        Old = 'import.*Loader2.*from "lucide-react"'
        New = 'import { SmallLoader } from "@/components/ui/UnifiedLoader"'
        AddImport = ''
    }
)

# Files to process
$files = Get-ChildItem -Path "src" -Recurse -Filter "*.tsx" | Where-Object { $_.FullName -notmatch "UnifiedLoader" }

$processedCount = 0
$errorCount = 0

foreach ($file in $files) {
    try {
        $content = Get-Content $file.FullName -Raw -ErrorAction Stop
        $originalContent = $content
        $modified = $false

        # Apply each pattern
        foreach ($pattern in $patterns) {
            if ($content -match $pattern.Old) {
                $content = $content -replace $pattern.Old, $pattern.New
                $modified = $true
                
                # Add import if needed and not already present
                if ($pattern.AddImport -and $content -notmatch [regex]::Escape($pattern.AddImport)) {
                    # Find the import section and add our import
                    if ($content -match '(import.*from ["\'][^"\']*["\'];?\s*)') {
                        $lastImport = $matches[0]
                        $content = $content -replace [regex]::Escape($lastImport), "$lastImport`n$($pattern.AddImport)"
                    }
                }
            }
        }

        # Write back if modified
        if ($modified) {
            Set-Content $file.FullName -Value $content -NoNewline -ErrorAction Stop
            Write-Host "  ✅ Updated: $($file.Name)" -ForegroundColor Green
            $processedCount++
        }
    }
    catch {
        Write-Host "  ❌ Error processing $($file.Name): $($_.Exception.Message)" -ForegroundColor Red
        $errorCount++
    }
}

Write-Host "`n📊 Summary:" -ForegroundColor Cyan
Write-Host "  - Files processed: $processedCount" -ForegroundColor Green
Write-Host "  - Errors: $errorCount" -ForegroundColor Red
Write-Host "`n⚠️  Note: Please review changes and test thoroughly!" -ForegroundColor Yellow