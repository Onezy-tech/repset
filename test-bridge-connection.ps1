# Simple Bridge Connection Test
Write-Host "Testing Bridge Connection to Platform" -ForegroundColor Cyan
Write-Host "========================================="

# Test network connectivity
Write-Host "`nTesting Platform Connectivity..." -ForegroundColor Yellow

try {
    $response = Invoke-WebRequest -Uri "https://repset.onezy.in" -Method HEAD -TimeoutSec 10 -ErrorAction Stop
    Write-Host "   Platform reachable - Status: $($response.StatusCode)" -ForegroundColor Green
} catch {
    Write-Host "   Platform unreachable - Error: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Test heartbeat endpoints
Write-Host "`nTesting Heartbeat Endpoints..." -ForegroundColor Yellow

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
        Write-Host "   SUCCESS - Response received!" -ForegroundColor Green
        Write-Host "   Success: $($response.success)" -ForegroundColor Green
        if ($response.error) {
            Write-Host "   Error: $($response.error)" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "   FAILED - Error: $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            $statusCode = $_.Exception.Response.StatusCode
            Write-Host "   Status Code: $statusCode" -ForegroundColor Red
        }
    }
}

Write-Host "`nBridge connection test complete!" -ForegroundColor Green
Write-Host "========================================="