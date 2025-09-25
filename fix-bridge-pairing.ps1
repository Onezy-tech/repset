# Bridge Pairing Fix Script
# This script fixes common issues with bridge installation and completes pairing

Write-Host "🔧 RepSet Bridge Pairing Fix Script" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""

# Check if running as administrator
$currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = New-Object Security.Principal.WindowsPrincipal($currentUser)

if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host "❌ ERROR: This script requires administrator privileges!" -ForegroundColor Red
    Write-Host "Please run PowerShell as administrator and try again" -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ Administrator privileges confirmed" -ForegroundColor Green
Write-Host ""

# Bridge installation directory
$bridgeDir = "C:\Program Files\GymDoorBridge"

if (-not (Test-Path $bridgeDir)) {
    Write-Host "❌ ERROR: Bridge installation not found at $bridgeDir" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Bridge installation found" -ForegroundColor Green

# Navigate to bridge directory
Push-Location $bridgeDir

try {
    # Step 1: Fix database permissions
    Write-Host ""
    Write-Host "🔧 Step 1: Fixing database permissions..." -ForegroundColor Yellow
    
    if (Test-Path "bridge.db") {
        # Give SYSTEM and Local Service full control over the database
        $acl = Get-Acl "bridge.db"
        $systemSid = [System.Security.Principal.SecurityIdentifier]'S-1-5-18'  # SYSTEM
        $localServiceSid = [System.Security.Principal.SecurityIdentifier]'S-1-5-19'  # Local Service
        $networkServiceSid = [System.Security.Principal.SecurityIdentifier]'S-1-5-20'  # Network Service
        
        # Add full control for SYSTEM
        $systemRule = New-Object System.Security.AccessControl.FileSystemAccessRule(
            $systemSid, 'FullControl', 'Allow')
        $acl.SetAccessRule($systemRule)
        
        # Add full control for Local Service
        $localServiceRule = New-Object System.Security.AccessControl.FileSystemAccessRule(
            $localServiceSid, 'FullControl', 'Allow')
        $acl.SetAccessRule($localServiceRule)
        
        # Add full control for Network Service
        $networkServiceRule = New-Object System.Security.AccessControl.FileSystemAccessRule(
            $networkServiceSid, 'FullControl', 'Allow')
        $acl.SetAccessRule($networkServiceRule)
        
        Set-Acl "bridge.db" $acl
        Write-Host "  ✅ Database permissions updated" -ForegroundColor Green
    } else {
        Write-Host "  ⚠️ Database file not found (will be created on first run)" -ForegroundColor Yellow
    }
    
    # Step 2: Test bridge executable
    Write-Host ""
    Write-Host "🔧 Step 2: Testing bridge executable..." -ForegroundColor Yellow
    
    $testOutput = & ".\gym-door-bridge.exe" --help 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  ✅ Bridge executable is working" -ForegroundColor Green
    } else {
        Write-Host "  ❌ Bridge executable test failed" -ForegroundColor Red
        Write-Host "  Output: $testOutput" -ForegroundColor Gray
    }
    
    # Step 3: Check current pairing status
    Write-Host ""
    Write-Host "🔧 Step 3: Checking current bridge status..." -ForegroundColor Yellow
    
    # Read config to get device info
    if (Test-Path "config.yaml") {
        $config = Get-Content "config.yaml" -Raw
        Write-Host "  📋 Current configuration loaded" -ForegroundColor Green
        
        # Extract device ID from config
        if ($config -match "device_id:\s*(.+)") {
            $deviceId = $matches[1].Trim()
            Write-Host "  📱 Device ID: $deviceId" -ForegroundColor Cyan
        }
        
        if ($config -match "server_url:\s*(.+)") {
            $serverUrl = $matches[1].Trim()
            Write-Host "  🌐 Server URL: $serverUrl" -ForegroundColor Cyan
        }
    } else {
        Write-Host "  ❌ Config file not found!" -ForegroundColor Red
        exit 1
    }
    
    # Step 4: Try to pair with a test pair code (you'll need to provide this)
    Write-Host ""
    Write-Host "🔧 Step 4: Manual pairing..." -ForegroundColor Yellow
    Write-Host "  📝 You need to get the pair code from your admin dashboard" -ForegroundColor Cyan
    Write-Host "  🌐 Go to: https://repset.onezy.in/[gymId]/admin/bridge" -ForegroundColor Cyan
    Write-Host ""
    
    $pairCode = Read-Host "  Enter your pair code"
    
    if ($pairCode.Trim()) {
        Write-Host "  🔄 Attempting to pair with code: $pairCode" -ForegroundColor Yellow
        
        $pairOutput = & ".\gym-door-bridge.exe" pair --pair-code $pairCode --timeout 60 2>&1
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "  🎉 PAIRING SUCCESSFUL!" -ForegroundColor Green
            Write-Host "  Output: $pairOutput" -ForegroundColor Gray
        } else {
            Write-Host "  ❌ Pairing failed" -ForegroundColor Red
            Write-Host "  Output: $pairOutput" -ForegroundColor Gray
            Write-Host ""
            Write-Host "  💡 Common solutions:" -ForegroundColor Yellow
            Write-Host "    • Check internet connectivity" -ForegroundColor Gray
            Write-Host "    • Verify the pair code is correct and not expired" -ForegroundColor Gray
            Write-Host "    • Make sure https://repset.onezy.in is accessible" -ForegroundColor Gray
        }
    }
    
    # Step 5: Try to start the service
    Write-Host ""
    Write-Host "🔧 Step 5: Starting bridge service..." -ForegroundColor Yellow
    
    try {
        Start-Service -Name "GymDoorBridge" -ErrorAction Stop
        Write-Host "  ✅ Service started successfully!" -ForegroundColor Green
    } catch {
        Write-Host "  ⚠️ Service start failed: $($_.Exception.Message)" -ForegroundColor Yellow
        Write-Host "  💡 This is normal if pairing hasn't completed yet" -ForegroundColor Gray
    }
    
    # Step 6: Check final status
    Write-Host ""
    Write-Host "🔧 Step 6: Final status check..." -ForegroundColor Yellow
    
    $service = Get-Service -Name "GymDoorBridge" -ErrorAction SilentlyContinue
    if ($service) {
        Write-Host "  📊 Service Status: $($service.Status)" -ForegroundColor Cyan
        Write-Host "  📊 Service DisplayName: $($service.DisplayName)" -ForegroundColor Cyan
    }
    
    Write-Host ""
    Write-Host "🎯 NEXT STEPS:" -ForegroundColor White
    Write-Host "1. Check your admin dashboard - bridge status should change from 'pending' to 'active'" -ForegroundColor Gray
    Write-Host "2. If still pending, wait 1-2 minutes for the bridge to connect" -ForegroundColor Gray
    Write-Host "3. If issues persist, check Windows Event Viewer > Windows Logs > Application" -ForegroundColor Gray
    Write-Host "4. Look for GymDoorBridge entries for detailed error logs" -ForegroundColor Gray
    Write-Host ""
    
} catch {
    Write-Host ""
    Write-Host "❌ Error during bridge fix: $($_.Exception.Message)" -ForegroundColor Red
} finally {
    Pop-Location
}

Write-Host "🏁 Bridge fix script completed!" -ForegroundColor Green
Write-Host ""
Read-Host "Press Enter to exit"