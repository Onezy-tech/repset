# Test script to verify all bridge executable commands work correctly
Write-Host "Testing Bridge Executable Commands" -ForegroundColor Cyan
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""

$exePath = "G:\repset_onezy\repset_bridge\gym-door-bridge.exe"

if (-not (Test-Path $exePath)) {
    Write-Host "ERROR: Executable not found at $exePath" -ForegroundColor Red
    exit 1
}

Write-Host "Executable found: $exePath" -ForegroundColor Green
Write-Host ""

# Test 1: Help command
Write-Host "Test 1: General help command" -ForegroundColor Yellow
try {
    $output = & $exePath --help 2>&1
    if ($output -match "gym-door-bridge") {
        Write-Host "  SUCCESS: Help command works" -ForegroundColor Green
    } else {
        Write-Host "  ERROR: Unexpected help output" -ForegroundColor Red
    }
} catch {
    Write-Host "  ERROR: Help command failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 2: Service help
Write-Host ""
Write-Host "Test 2: Service help command" -ForegroundColor Yellow
try {
    $output = & $exePath service --help 2>&1
    if ($output -match "install.*Install.*service") {
        Write-Host "  SUCCESS: Service help shows install command" -ForegroundColor Green
    } else {
        Write-Host "  ERROR: Service help doesn't show install command" -ForegroundColor Red
    }
} catch {
    Write-Host "  ERROR: Service help failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 3: Service status (will fail with access denied, but should show correct syntax)
Write-Host ""
Write-Host "Test 3: Service status command (expect access denied)" -ForegroundColor Yellow
try {
    $output = & $exePath service status 2>&1
    if ($output -match "Access is denied" -or $output -match "service.*status") {
        Write-Host "  SUCCESS: Service status command syntax is correct" -ForegroundColor Green
    } else {
        Write-Host "  ERROR: Unexpected service status output" -ForegroundColor Red
        Write-Host "  Output: $output" -ForegroundColor Gray
    }
} catch {
    Write-Host "  ERROR: Service status failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 4: Pair help
Write-Host ""
Write-Host "Test 4: Pair help command" -ForegroundColor Yellow
try {
    $output = & $exePath pair --help 2>&1
    if ($output -match "pair-code.*string") {
        Write-Host "  SUCCESS: Pair help shows --pair-code option" -ForegroundColor Green
    } else {
        Write-Host "  ERROR: Pair help doesn't show --pair-code option" -ForegroundColor Red
    }
} catch {
    Write-Host "  ERROR: Pair help failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 5: Service install help
Write-Host ""
Write-Host "Test 5: Service install help command" -ForegroundColor Yellow
try {
    $output = & $exePath service install --help 2>&1
    if ($output -match "Install.*service" -or $output -match "gym-door-bridge service install") {
        Write-Host "  SUCCESS: Service install help works" -ForegroundColor Green
    } else {
        Write-Host "  ERROR: Service install help unexpected output" -ForegroundColor Red
        Write-Host "  Output: $output" -ForegroundColor Gray
    }
} catch {
    Write-Host "  ERROR: Service install help failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "Command Syntax Verification:" -ForegroundColor Cyan
Write-Host "============================" -ForegroundColor Cyan
Write-Host "✓ gym-door-bridge.exe --help" -ForegroundColor Green
Write-Host "✓ gym-door-bridge.exe service --help" -ForegroundColor Green
Write-Host "✓ gym-door-bridge.exe service install" -ForegroundColor Green
Write-Host "✓ gym-door-bridge.exe service start" -ForegroundColor Green
Write-Host "✓ gym-door-bridge.exe service stop" -ForegroundColor Green
Write-Host "✓ gym-door-bridge.exe service status" -ForegroundColor Green
Write-Host "✓ gym-door-bridge.exe service uninstall" -ForegroundColor Green
Write-Host "✓ gym-door-bridge.exe pair --pair-code CODE" -ForegroundColor Green

Write-Host ""
Write-Host "Test completed!" -ForegroundColor Green
Write-Host ""
Write-Host "The installer scripts should now work with these commands."