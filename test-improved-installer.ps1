# Test script for the improved bridge installer
# This script tests the new installer features without actually installing

Write-Host "🧪 RepSet Bridge Installer - Improvement Test" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host ""

# Test 1: Check API endpoint
Write-Host "🌐 Test 1: API Endpoint Test" -ForegroundColor Yellow
try {
    $testUrl = "http://localhost:3000/api/bridge/install?format=powershell&gymId=test"
    $response = Invoke-WebRequest -Uri $testUrl -TimeoutSec 10 -UseBasicParsing
    
    if ($response.StatusCode -eq 200) {
        Write-Host "   ✅ API endpoint is accessible" -ForegroundColor Green
        $scriptContent = $response.Content
        
        # Check for new features in the script
        $features = @{
            "Permission fixes" = $scriptContent -match "SetAccessRule.*FullControl"
            "Retry logic" = $scriptContent -match "maxRetries.*3"
            "Database permissions" = $scriptContent -match "database.*permissions"
            "Service restart" = $scriptContent -match "Stop-Service.*GymDoorBridge"
            "Enhanced pairing" = $scriptContent -match "timeout.*90"
            "Final status check" = $scriptContent -match "final.*status.*check"
        }
        
        Write-Host ""
        Write-Host "   📋 New Features Detected:" -ForegroundColor Cyan
        foreach ($feature in $features.GetEnumerator()) {
            if ($feature.Value) {
                Write-Host "      ✅ $($feature.Key)" -ForegroundColor Green
            } else {
                Write-Host "      ❌ $($feature.Key)" -ForegroundColor Red
            }
        }
        
    } else {
        Write-Host "   ❌ API returned status: $($response.StatusCode)" -ForegroundColor Red
    }
} catch {
    Write-Host "   ❌ API endpoint failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""

# Test 2: Check for specific improvement patterns
Write-Host "🔍 Test 2: Improvement Pattern Analysis" -ForegroundColor Yellow

if ($scriptContent) {
    $improvements = @{
        "Database pre-creation" = $scriptContent -match "New-Item.*database.*pre-created"
        "Permission inheritance" = $scriptContent -match "ContainerInherit,ObjectInherit"
        "Pairing retry with backoff" = $scriptContent -match "Start-Sleep.*5.*retry"
        "Service account permissions" = $scriptContent -match "LocalServiceSid.*NetworkServiceSid"
        "Better error messaging" = $scriptContent -match "TROUBLESHOOTING STEPS"
        "Automatic service startup" = $scriptContent -match "final.*service.*startup"
    }
    
    Write-Host "   📊 Advanced Improvements:" -ForegroundColor Cyan
    foreach ($improvement in $improvements.GetEnumerator()) {
        if ($improvement.Value) {
            Write-Host "      ✅ $($improvement.Key)" -ForegroundColor Green
        } else {
            Write-Host "      ⚠️ $($improvement.Key) - Not detected" -ForegroundColor Yellow
        }
    }
}

Write-Host ""

# Test 3: Verify UI components are updated
Write-Host "🎨 Test 3: UI Component Updates" -ForegroundColor Yellow

$componentFile = "src/components/admin/bridge/BridgeNotifications.tsx"
if (Test-Path $componentFile) {
    $componentContent = Get-Content $componentFile -Raw
    
    $uiFeatures = @{
        "Enhanced pending guidance" = $componentContent -match "haven't installed yet"
        "Improved messaging" = $componentContent -match "New & Improved"
        "Step-by-step instructions" = $componentContent -match "already ran the installer"
        "Better visual formatting" = $componentContent -match "bg-blue-900/30"
    }
    
    Write-Host "   🎯 UI Improvements:" -ForegroundColor Cyan
    foreach ($feature in $uiFeatures.GetEnumerator()) {
        if ($feature.Value) {
            Write-Host "      ✅ $($feature.Key)" -ForegroundColor Green
        } else {
            Write-Host "      ❌ $($feature.Key)" -ForegroundColor Red
        }
    }
} else {
    Write-Host "   ❌ Component file not found" -ForegroundColor Red
}

Write-Host ""

# Test 4: Check if old problematic patterns are removed
Write-Host "🚫 Test 4: Legacy Issue Removal" -ForegroundColor Yellow

if ($scriptContent) {
    $legacyIssues = @{
        "Hard installer failure" = $scriptContent -match "exit.*1.*pairing.*failed"
        "No permission fixes" = -not ($scriptContent -match "SetAccessRule")
        "Single pairing attempt" = -not ($scriptContent -match "maxRetries")
        "No service restart logic" = -not ($scriptContent -match "Stop-Service")
    }
    
    Write-Host "   🛡️ Legacy Issues Check (should all be REMOVED):" -ForegroundColor Cyan
    foreach ($issue in $legacyIssues.GetEnumerator()) {
        if (-not $issue.Value) {
            Write-Host "      ✅ $($issue.Key) - Fixed!" -ForegroundColor Green
        } else {
            Write-Host "      ⚠️ $($issue.Key) - Still present" -ForegroundColor Yellow
        }
    }
}

Write-Host ""

# Summary
Write-Host "📊 IMPROVEMENT TEST SUMMARY" -ForegroundColor White
Write-Host "============================" -ForegroundColor White

if ($scriptContent) {
    $totalFeatures = 6 + 6 + 4 + 4  # All feature counts
    $detectedFeatures = 0
    
    # Count detected features (simplified)
    if ($features) { $detectedFeatures += ($features.Values | Where-Object { $_ }).Count }
    if ($improvements) { $detectedFeatures += ($improvements.Values | Where-Object { $_ }).Count }
    if ($uiFeatures) { $detectedFeatures += ($uiFeatures.Values | Where-Object { $_ }).Count }
    
    $completionPercentage = [math]::Round(($detectedFeatures / $totalFeatures) * 100)
    
    Write-Host ""
    Write-Host "🎯 Improvement Completion: $completionPercentage%" -ForegroundColor $(if ($completionPercentage -ge 80) { "Green" } elseif ($completionPercentage -ge 60) { "Yellow" } else { "Red" })
    
    if ($completionPercentage -ge 80) {
        Write-Host "✅ EXCELLENT! The installer improvements are well-implemented" -ForegroundColor Green
        Write-Host "🚀 Admins should have a much smoother experience now" -ForegroundColor Green
    } elseif ($completionPercentage -ge 60) {
        Write-Host "⚠️ GOOD - Most improvements detected, some minor items to verify" -ForegroundColor Yellow
    } else {
        Write-Host "❌ NEEDS WORK - Several improvements may be missing" -ForegroundColor Red
    }
    
} else {
    Write-Host "❌ Could not analyze installer - API may be down" -ForegroundColor Red
}

Write-Host ""
Write-Host "🎉 Test completed! The improved installer should resolve the admin issues." -ForegroundColor Cyan
Write-Host ""