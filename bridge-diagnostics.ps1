# Bridge Diagnostics Script
# Quick check of bridge status and configuration

Write-Host "🔍 RepSet Bridge Diagnostics" -ForegroundColor Cyan
Write-Host "============================" -ForegroundColor Cyan
Write-Host ""

# Check bridge installation
$bridgeDir = "C:\Program Files\GymDoorBridge"
Write-Host "📂 Bridge Directory: $bridgeDir"

if (Test-Path $bridgeDir) {
    Write-Host "   ✅ Bridge installation found" -ForegroundColor Green
    
    # Check files
    $files = Get-ChildItem $bridgeDir
    Write-Host "   📄 Files in directory:" -ForegroundColor Yellow
    foreach ($file in $files) {
        $sizeMB = [math]::Round($file.Length / 1MB, 2)
        Write-Host "     • $($file.Name) ($sizeMB MB)" -ForegroundColor Gray
    }
} else {
    Write-Host "   ❌ Bridge not installed" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Check service
Write-Host "🔧 Windows Service Status:"
$service = Get-Service -Name "GymDoorBridge" -ErrorAction SilentlyContinue
if ($service) {
    Write-Host "   ✅ Service found: $($service.DisplayName)" -ForegroundColor Green
    Write-Host "   📊 Status: $($service.Status)" -ForegroundColor Cyan
    Write-Host "   🔄 Start Type: $((Get-WmiObject -Class Win32_Service -Filter "Name='GymDoorBridge'").StartMode)" -ForegroundColor Cyan
} else {
    Write-Host "   ❌ Service not found" -ForegroundColor Red
}

Write-Host ""

# Check configuration
Write-Host "⚙️ Configuration Analysis:"
$configPath = Join-Path $bridgeDir "config.yaml"

if (Test-Path $configPath) {
    Write-Host "   ✅ Config file found" -ForegroundColor Green
    
    $config = Get-Content $configPath -Raw
    
    # Extract key values
    if ($config -match "device_id:\s*(.+)") {
        $deviceId = $matches[1].Trim()
        Write-Host "   📱 Device ID: $deviceId" -ForegroundColor Cyan
    }
    
    if ($config -match "device_key:\s*(.+)") {
        $deviceKey = $matches[1].Trim()
        $maskedKey = $deviceKey.Substring(0, 8) + "..." + $deviceKey.Substring($deviceKey.Length - 8)
        Write-Host "   🔑 Device Key: $maskedKey" -ForegroundColor Cyan
    }
    
    if ($config -match "server_url:\s*(.+)") {
        $serverUrl = $matches[1].Trim()
        Write-Host "   🌐 Server URL: $serverUrl" -ForegroundColor Cyan
    }
    
    if ($config -match "enabled_adapters:\s*\n\s*-\s*(.+)") {
        $adapter = $matches[1].Trim()
        Write-Host "   🔌 Enabled Adapter: $adapter" -ForegroundColor Cyan
    }
    
    if ($config -match "heartbeat_interval:\s*(.+)") {
        $heartbeat = $matches[1].Trim()
        Write-Host "   💓 Heartbeat Interval: $heartbeat seconds" -ForegroundColor Cyan
    }
    
} else {
    Write-Host "   ❌ Config file not found" -ForegroundColor Red
}

Write-Host ""

# Check database
Write-Host "💾 Database Status:"
$dbPath = Join-Path $bridgeDir "bridge.db"

if (Test-Path $dbPath) {
    $dbSize = [math]::Round((Get-Item $dbPath).Length / 1KB, 2)
    Write-Host "   ✅ Database file found ($dbSize KB)" -ForegroundColor Green
    
    # Check permissions
    $acl = Get-Acl $dbPath
    Write-Host "   🔒 Database permissions:" -ForegroundColor Yellow
    $acl.Access | ForEach-Object {
        Write-Host "     • $($_.IdentityReference): $($_.FileSystemRights)" -ForegroundColor Gray
    }
} else {
    Write-Host "   ⚠️ Database file not found (will be created on first run)" -ForegroundColor Yellow
}

Write-Host ""

# Test connectivity
Write-Host "🌐 Connectivity Test:"
try {
    $response = Invoke-WebRequest -Uri "https://repset.onezy.in" -TimeoutSec 10 -UseBasicParsing
    Write-Host "   ✅ Can reach repset.onezy.in (HTTP $($response.StatusCode))" -ForegroundColor Green
} catch {
    Write-Host "   ❌ Cannot reach repset.onezy.in: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""

# Summary and next steps
Write-Host "📋 SUMMARY & RECOMMENDATIONS:" -ForegroundColor White
Write-Host ""

if ($service -and $service.Status -eq "Running") {
    Write-Host "🟢 Bridge service is RUNNING - should be active on dashboard" -ForegroundColor Green
} elseif ($service -and $service.Status -eq "Stopped") {
    Write-Host "🟡 Bridge service is STOPPED - needs pairing or has an issue" -ForegroundColor Yellow
    Write-Host "   💡 Run the fix-bridge-pairing.ps1 script to complete setup" -ForegroundColor Cyan
} else {
    Write-Host "🔴 Bridge service issue - reinstallation may be needed" -ForegroundColor Red
}

Write-Host ""
Write-Host "🎯 TO COMPLETE SETUP:" -ForegroundColor White
Write-Host "1. Get pair code from: https://repset.onezy.in/[gymId]/admin/bridge" -ForegroundColor Gray
Write-Host "2. Run: powershell -ExecutionPolicy Bypass -File fix-bridge-pairing.ps1" -ForegroundColor Gray
Write-Host "3. Enter the pair code when prompted" -ForegroundColor Gray
Write-Host "4. Check admin dashboard for status change to 'active'" -ForegroundColor Gray

Write-Host ""