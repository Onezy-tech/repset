# Simple Bridge Test Script
Write-Host "🔍 Testing Bridge Connection" -ForegroundColor Cyan
Write-Host ("=" * 40)

# Test network connectivity to platform
Write-Host "`nTesting Platform Connectivity..." -ForegroundColor Yellow
$testUrls = @(
    "https://repset.onezy.in",
    "https://repset.onezy.in/api/v1/bridge/heartbeat",
    "https://repset.onezy.in/api/v1/devices/heartbeat"
)

foreach ($url in $testUrls) {
    try {
        $response = Invoke-WebRequest -Uri $url -Method HEAD -TimeoutSec 10 -ErrorAction Stop
        Write-Host "   ✅ $url - Status: $($response.StatusCode)" -ForegroundColor Green
    } catch {
        Write-Host "   ❌ $url - Error: $($_.Exception.Message)" -ForegroundColor Red
    }
}

# Test manual heartbeat with sample data
Write-Host "`nTesting Manual Heartbeat..." -ForegroundColor Yellow

$samplePayload = @{
    device_id = "bridge_test_device"
    device_key = "test_key_12345"
    status = @{
        version = "1.4.0"
        uptime = 3600
        connected_devices = 1
        last_event_time = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssZ")
        system_info = @{
            platform = "windows"
            arch = "amd64"
            memory = 8192
            cpu = 15
        }
    }
} | ConvertTo-Json -Depth 3

$endpoints = @(
    "https://repset.onezy.in/api/v1/bridge/heartbeat",
    "https://repset.onezy.in/api/v1/devices/heartbeat"
)

foreach ($endpoint in $endpoints) {
    Write-Host "   Testing: $endpoint" -ForegroundColor Cyan
    try {
        $response = Invoke-RestMethod -Uri $endpoint -Method POST -Body $samplePayload -ContentType "application/json" -UseBasicParsing -TimeoutSec 30
        Write-Host "   ✅ Response received!" -ForegroundColor Green
        Write-Host "   Success: $($response.success)" -ForegroundColor Green
    } catch {
        Write-Host "   ❌ Error: $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            $statusCode = $_.Exception.Response.StatusCode
            Write-Host "   Status Code: $statusCode" -ForegroundColor Red
        }
    }
}

Write-Host "`n✅ Bridge test complete!" -ForegroundColor Green
Write-Host ("=" * 40)