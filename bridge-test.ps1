# Bridge System Testing Script for Localhost
Write-Host "Testing RepSet Bridge System on Localhost" -ForegroundColor Cyan
Write-Host "===========================================" -ForegroundColor Gray

$baseUrl = "http://localhost:3000"

# Test 1: Platform Accessibility
Write-Host "`n1. Testing platform connectivity..." -ForegroundColor Yellow
try {
    $platformTest = Invoke-WebRequest "$baseUrl" -TimeoutSec 10 -UseBasicParsing
    if ($platformTest.StatusCode -eq 200) {
        Write-Host "✅ Platform accessible at localhost:3000" -ForegroundColor Green
    }
} catch {
    Write-Host "❌ Platform not accessible: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Test 2: Database connectivity  
Write-Host "`n2. Testing database health..." -ForegroundColor Yellow
try {
    $dbTest = Invoke-WebRequest "$baseUrl/api/health" -TimeoutSec 10 -UseBasicParsing
    Write-Host "✅ Database connection healthy" -ForegroundColor Green
} catch {
    Write-Host "⚠️ Database health endpoint not available (this is normal)" -ForegroundColor Yellow
}

# Test 3: Bridge installer endpoint
Write-Host "`n3. Testing bridge installer endpoint..." -ForegroundColor Yellow
try {
    $installerTest = Invoke-WebRequest "$baseUrl/api/bridge/installer/test-gym-id" -TimeoutSec 10 -UseBasicParsing
    if ($installerTest.StatusCode -eq 200) {
        Write-Host "✅ Bridge installer endpoint working" -ForegroundColor Green
    }
} catch {
    Write-Host "⚠️ Installer endpoint error (expected without valid gym): $($_.Exception.Message)" -ForegroundColor Yellow
}

# Test 4: TRPC bridge endpoints
Write-Host "`n4. Testing TRPC bridge endpoints..." -ForegroundColor Yellow

# Test heartbeat endpoint (should give 405 for GET)
try {
    $heartbeatTest = Invoke-WebRequest "$baseUrl/api/trpc/bridge.heartbeat" -TimeoutSec 10 -UseBasicParsing
} catch {
    if ($_.Exception.Response.StatusCode -eq 405) {
        Write-Host "✅ Bridge heartbeat endpoint exists (405 Method Not Allowed for GET)" -ForegroundColor Green
    } else {
        Write-Host "⚠️ Bridge heartbeat endpoint: $($_.Exception.Message)" -ForegroundColor Yellow
    }
}

# Test events endpoint (should give 405 for GET)
try {
    $eventsTest = Invoke-WebRequest "$baseUrl/api/trpc/bridge.processEvent" -TimeoutSec 10 -UseBasicParsing
} catch {
    if ($_.Exception.Response.StatusCode -eq 405) {
        Write-Host "✅ Bridge events endpoint exists (405 Method Not Allowed for GET)" -ForegroundColor Green
    } else {
        Write-Host "⚠️ Bridge events endpoint: $($_.Exception.Message)" -ForegroundColor Yellow
    }
}

# Test 5: Docker containers
Write-Host "`n5. Checking Docker containers..." -ForegroundColor Yellow
try {
    $dockerOutput = docker-compose ps --format "table {{.Service}}\t{{.State}}\t{{.Ports}}"
    Write-Host "✅ Docker containers status:" -ForegroundColor Green
    Write-Host $dockerOutput -ForegroundColor Gray
} catch {
    Write-Host "⚠️ Could not check Docker status" -ForegroundColor Yellow
}

# Summary
Write-Host "`n===========================================" -ForegroundColor Gray
Write-Host "🎉 Basic connectivity tests complete!" -ForegroundColor Cyan

Write-Host "`n📋 Manual Testing URLs:" -ForegroundColor White
Write-Host "   Platform: http://localhost:3000" -ForegroundColor Cyan
Write-Host "   Prisma Studio: http://localhost:5555" -ForegroundColor Cyan

Write-Host "`n📝 Next Steps:" -ForegroundColor White
Write-Host "   1. Open browser to http://localhost:3000" -ForegroundColor White
Write-Host "   2. Sign up and create a test gym" -ForegroundColor White
Write-Host "   3. Navigate to bridge management" -ForegroundColor White
Write-Host "   4. Test 'No devices found' scenario" -ForegroundColor White
Write-Host "   5. Test bridge deployment creation" -ForegroundColor White

Write-Host "`nBridge system is ready for testing!" -ForegroundColor Green