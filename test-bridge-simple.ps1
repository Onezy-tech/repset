# Bridge System Testing Script for Localhost
# Usage: .\test-bridge-simple.ps1

Write-Host "Testing RepSet Bridge System on Localhost" -ForegroundColor Cyan
Write-Host "Platform: Windows 11 | PowerShell 5.1" -ForegroundColor Gray
Write-Host "============================================================" -ForegroundColor Gray

# 1. Test platform availability
Write-Host "`n1. Testing platform connectivity..." -ForegroundColor Yellow
try {
    $platformTest = Invoke-WebRequest "http://localhost:3000" -TimeoutSec 10 -UseBasicParsing
    if ($platformTest.StatusCode -eq 200) {
        Write-Host "   SUCCESS: Platform accessible at localhost:3000" -ForegroundColor Green
        Write-Host "   Status Code: $($platformTest.StatusCode)" -ForegroundColor Gray
    }
} catch {
    Write-Host "   ERROR: Platform not accessible. Is Docker running?" -ForegroundColor Red
    Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "   Try: docker-compose up -d" -ForegroundColor Yellow
    exit 1
}

# 2. Test database connectivity  
Write-Host "`n2. Testing database health..." -ForegroundColor Yellow
try {
    $dbTest = Invoke-WebRequest "http://localhost:3000/api/health" -TimeoutSec 10 -UseBasicParsing
    if ($dbTest.StatusCode -eq 200) {
        Write-Host "   SUCCESS: Database connection healthy" -ForegroundColor Green
    }
} catch {
    Write-Host "   WARNING: Could not verify database health" -ForegroundColor Yellow
    Write-Host "   This is normal if /api/health endpoint doesn't exist yet" -ForegroundColor Gray
}

# 3. Test installer generation endpoint
Write-Host "`n3. Testing installer generation endpoint..." -ForegroundColor Yellow
$testGymId = "test_gym_" + (Get-Random -Maximum 99999)
$testDeploymentId = "test_dep_" + (Get-Random -Maximum 99999)
$installerUrl = "http://localhost:3000/api/bridge/install?format=powershell&gymId=$testGymId&deploymentId=$testDeploymentId"

Write-Host "   Testing URL: $installerUrl" -ForegroundColor Gray

try {
    $installerTest = Invoke-WebRequest $installerUrl -TimeoutSec 10 -UseBasicParsing
    if ($installerTest.StatusCode -eq 200) {
        $content = $installerTest.Content
        if ($content -like "*bridge*" -or $content -like "*param*" -or $content -like "*PowerShell*") {
            Write-Host "   SUCCESS: Installer generation working" -ForegroundColor Green
            Write-Host "   Response contains expected PowerShell content" -ForegroundColor Gray
        } else {
            Write-Host "   WARNING: Installer endpoint responds but content may be incorrect" -ForegroundColor Yellow
            Write-Host "   Content preview: $($content.Substring(0, [Math]::Min(100, $content.Length)))..." -ForegroundColor Gray
        }
    }
} catch {
    Write-Host "   WARNING: Installer generation endpoint not found" -ForegroundColor Yellow
    Write-Host "   This is expected if API route isn't implemented yet" -ForegroundColor Gray
    Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Gray
}

# 4. Test Docker containers status
Write-Host "`n4. Checking Docker containers..." -ForegroundColor Yellow
try {
    $dockerOutput = docker ps --format "table {{.Names}}`t{{.Status}}`t{{.Ports}}" | Out-String
    Write-Host "   SUCCESS: Docker containers status:" -ForegroundColor Green
    Write-Host $dockerOutput -ForegroundColor Gray
} catch {
    Write-Host "   WARNING: Could not check Docker status" -ForegroundColor Yellow
}

# 5. Generate test URLs for manual testing
Write-Host "`n5. Manual Testing URLs:" -ForegroundColor Yellow
Write-Host "   Platform: http://localhost:3000" -ForegroundColor Cyan
Write-Host "   Sign Up: http://localhost:3000/sign-up" -ForegroundColor Cyan  
Write-Host "   Sign In: http://localhost:3000/sign-in" -ForegroundColor Cyan
Write-Host "   After creating gym, bridge management will be at:" -ForegroundColor Gray
Write-Host "   http://localhost:3000/{gymId}/admin/bridge" -ForegroundColor Cyan

# Summary
Write-Host "`n============================================================" -ForegroundColor Gray
Write-Host "Basic connectivity tests complete!" -ForegroundColor Cyan
Write-Host "`nNext Steps:" -ForegroundColor White
Write-Host "   1. Open browser to http://localhost:3000" -ForegroundColor White
Write-Host "   2. Sign up for a test account" -ForegroundColor White
Write-Host "   3. Create a test gym" -ForegroundColor White
Write-Host "   4. Navigate to /{gymId}/admin/bridge" -ForegroundColor White  
Write-Host "   5. Test bridge deployment creation" -ForegroundColor White

Write-Host "`nPro Tip:" -ForegroundColor Green
Write-Host "   Use browser dev tools (F12) to monitor network requests" -ForegroundColor Green
Write-Host "   and check console for any JavaScript errors" -ForegroundColor Green

Write-Host "`nHappy testing! Your bridge system awaits..." -ForegroundColor Magenta