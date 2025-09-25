#!/usr/bin/env pwsh
# Bridge System Testing Script for Localhost
# Author: RepSet Bridge Team
# Usage: .\test-bridge-system.ps1

Write-Host "🧪 Testing RepSet Bridge System on Localhost" -ForegroundColor Cyan
Write-Host "Platform: Windows 11 | PowerShell 5.1" -ForegroundColor Gray
Write-Host "Working Directory: $(Get-Location)" -ForegroundColor Gray
Write-Host ("=" * 60) -ForegroundColor Gray

# 1. Test platform availability
Write-Host "`n1️⃣ Testing platform connectivity..." -ForegroundColor Yellow
try {
    $platformTest = Invoke-WebRequest "http://localhost:3000" -TimeoutSec 10 -UseBasicParsing
    if ($platformTest.StatusCode -eq 200) {
        Write-Host "✅ Platform accessible at localhost:3000" -ForegroundColor Green
        Write-Host "   Status Code: $($platformTest.StatusCode)" -ForegroundColor Gray
    }
} catch {
    Write-Host "❌ Platform not accessible. Is Docker running?" -ForegroundColor Red
    Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "   Try: docker-compose up -d" -ForegroundColor Yellow
    exit 1
}

# 2. Test database connectivity  
Write-Host "`n2️⃣ Testing database health..." -ForegroundColor Yellow
try {
    $dbTest = Invoke-WebRequest "http://localhost:3000/api/health" -TimeoutSec 10 -UseBasicParsing
    if ($dbTest.StatusCode -eq 200) {
        Write-Host "✅ Database connection healthy" -ForegroundColor Green
    }
} catch {
    Write-Host "⚠️ Could not verify database health" -ForegroundColor Yellow
    Write-Host "   This is normal if /api/health endpoint doesn't exist yet" -ForegroundColor Gray
}

# 3. Test installer generation endpoint
Write-Host "`n3️⃣ Testing installer generation endpoint..." -ForegroundColor Yellow
$testGymId = "test_gym_" + (Get-Random -Maximum 99999)
$testDeploymentId = "test_dep_" + (Get-Random -Maximum 99999)
$installerUrl = "http://localhost:3000/api/bridge/install?format=powershell&gymId=$testGymId&deploymentId=$testDeploymentId"

Write-Host "   Testing URL: $installerUrl" -ForegroundColor Gray

try {
    $installerTest = Invoke-WebRequest $installerUrl -TimeoutSec 10 -UseBasicParsing
    if ($installerTest.StatusCode -eq 200) {
        $content = $installerTest.Content
        if ($content -like "*bridge*" -or $content -like "*param*" -or $content -like "*PowerShell*") {
            Write-Host "✅ Installer generation working" -ForegroundColor Green
            Write-Host "   Response contains expected PowerShell content" -ForegroundColor Gray
        } else {
            Write-Host "⚠️ Installer endpoint responds but content may be incorrect" -ForegroundColor Yellow
            Write-Host "   Content preview: $($content.Substring(0, [Math]::Min(100, $content.Length)))..." -ForegroundColor Gray
        }
    }
} catch {
    Write-Host "⚠️ Installer generation endpoint not found" -ForegroundColor Yellow
    Write-Host "   This is expected if API route isn't implemented yet" -ForegroundColor Gray
    Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Gray
}

# 4. Test TRPC bridge management endpoints
Write-Host "`n4️⃣ Testing TRPC bridge APIs..." -ForegroundColor Yellow

# Test the heartbeat endpoint (this one should be public)
$heartbeatPayload = @{
    deviceId = "test_device_$(Get-Random -Maximum 99999)"
    status = @{
        version = "1.1.0"
        uptime = 3600
        connectedDevices = 0
        systemInfo = @{
            platform = "windows"
            arch = "x64"
            memory = 8192
            cpu = 45.2
        }
    }
} | ConvertTo-Json -Depth 3

try {
    $heartbeatUrl = "http://localhost:3000/api/trpc/bridgeManagement.bridgeHeartbeat"
    Write-Host "   Testing heartbeat: $heartbeatUrl" -ForegroundColor Gray
    
    $heartbeatTest = Invoke-RestMethod -Uri $heartbeatUrl `
                                      -Method POST `
                                      -Body $heartbeatPayload `
                                      -ContentType "application/json" `
                                      -TimeoutSec 10
    Write-Host "✅ Bridge heartbeat endpoint working" -ForegroundColor Green
    Write-Host "   Response: $($heartbeatTest | ConvertTo-Json -Depth 2)" -ForegroundColor Gray
} catch {
    if ($_.Exception.Message -like "*404*") {
        Write-Host "⚠️ TRPC bridge endpoints not found (expected during development)" -ForegroundColor Yellow
    } elseif ($_.Exception.Message -like "*401*" -or $_.Exception.Message -like "*403*") {
        Write-Host "⚠️ Bridge heartbeat requires authentication" -ForegroundColor Yellow
    } else {
        Write-Host "⚠️ Bridge heartbeat test failed: $($_.Exception.Message)" -ForegroundColor Yellow
    }
    Write-Host "   This is normal if TRPC routes aren't fully configured" -ForegroundColor Gray
}

# 5. Test Docker containers status
Write-Host "`n5️⃣ Checking Docker containers..." -ForegroundColor Yellow
try {
    $dockerOutput = docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | Out-String
    Write-Host "✅ Docker containers status:" -ForegroundColor Green
    Write-Host $dockerOutput -ForegroundColor Gray
} catch {
    Write-Host "⚠️ Could not check Docker status" -ForegroundColor Yellow
}

# 6. Generate test URLs for manual testing
Write-Host "`n6️⃣ Manual Testing URLs:" -ForegroundColor Yellow
Write-Host "   Platform: http://localhost:3000" -ForegroundColor Cyan
Write-Host "   Sign Up: http://localhost:3000/sign-up" -ForegroundColor Cyan
Write-Host "   Sign In: http://localhost:3000/sign-in" -ForegroundColor Cyan
Write-Host "   After creating gym, bridge management will be at:" -ForegroundColor Gray
Write-Host "   http://localhost:3000/{gymId}/admin/bridge" -ForegroundColor Cyan

# Summary
Write-Host "`n" + ("=" * 60) -ForegroundColor Gray
Write-Host "🎉 Basic connectivity tests complete!" -ForegroundColor Cyan
Write-Host "`n📋 Next Steps:" -ForegroundColor White
Write-Host "   1. Open browser to http://localhost:3000" -ForegroundColor White
Write-Host "   2. Sign up for a test account" -ForegroundColor White
Write-Host "   3. Create a test gym" -ForegroundColor White
Write-Host "   4. Navigate to /{gymId}/admin/bridge" -ForegroundColor White
Write-Host "   5. Test bridge deployment creation" -ForegroundColor White
Write-Host "`nPro Tip:" -ForegroundColor Green
Write-Host "   Use browser dev tools (F12) to monitor network requests" -ForegroundColor Green
Write-Host "   and check console for any JavaScript errors" -ForegroundColor Green

Write-Host "`nHappy testing! Your bridge system awaits..." -ForegroundColor Magenta
