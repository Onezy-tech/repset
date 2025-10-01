# Test Bridge Connection to Production Platform
Write-Host "Testing Bridge Connection to Production Platform" -ForegroundColor Cyan
Write-Host "=================================================="

$productionUrl = "https://repset.onezy.in"

# Test 1: Platform connectivity
Write-Host "`n1. Testing Platform Connectivity..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri $productionUrl -Method HEAD -TimeoutSec 10 -ErrorAction Stop
    Write-Host "   ✅ Platform reachable - Status: $($response.StatusCode)" -ForegroundColor Green
} catch {
    Write-Host "   ❌ Platform unreachable - Error: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Test 2: Get real deployment data from database
Write-Host "`n2. Getting Real Bridge Deployment Data..." -ForegroundColor Yellow

# We'll use a sample payload first, then try to get real data
$samplePayload = @{
    device_id = "bridge_cmfzol7d5000el204izvgexi4_7d34f2819ad13cfd"
    device_key = "test_key_placeholder"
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

# Test 3: Test heartbeat endpoints
Write-Host "`n3. Testing Heartbeat Endpoints..." -ForegroundColor Yellow

$endpoints = @(
    "$productionUrl/api/v1/bridge/heartbeat",
    "$productionUrl/api/v1/devices/heartbeat"
)

foreach ($endpoint in $endpoints) {
    Write-Host "   Testing: $endpoint" -ForegroundColor Cyan
    try {
        $response = Invoke-RestMethod -Uri $endpoint -Method POST -Body $samplePayload -ContentType "application/json" -UseBasicParsing -TimeoutSec 30
        Write-Host "   ✅ SUCCESS - Response received!" -ForegroundColor Green
        Write-Host "   Success: $($response.success)" -ForegroundColor Green
        if ($response.error) {
            Write-Host "   Error: $($response.error)" -ForegroundColor Yellow
        }
        if ($response.configuration) {
            Write-Host "   Configuration received: $($response.configuration.gym_name)" -ForegroundColor Green
        }
    } catch {
        Write-Host "   ❌ FAILED - Error: $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            $statusCode = $_.Exception.Response.StatusCode
            Write-Host "   Status Code: $statusCode" -ForegroundColor Red
            
            # Try to read the response body for more details
            try {
                $stream = $_.Exception.Response.GetResponseStream()
                $reader = New-Object System.IO.StreamReader($stream)
                $responseBody = $reader.ReadToEnd()
                Write-Host "   Response: $responseBody" -ForegroundColor Yellow
            } catch {
                Write-Host "   Could not read response body" -ForegroundColor Yellow
            }
        }
    }
}

# Test 4: Test pairing endpoint
Write-Host "`n4. Testing Pairing Endpoints..." -ForegroundColor Yellow

$pairPayload = @{
    pair_code = "TEST-CODE-1234"
    device_info = @{
        platform = "windows"
        arch = "amd64"
        version = "1.4.0"
    }
} | ConvertTo-Json -Depth 3

$pairEndpoints = @(
    "$productionUrl/api/v1/bridge/pair",
    "$productionUrl/api/v1/devices/pair"
)

foreach ($endpoint in $pairEndpoints) {
    Write-Host "   Testing: $endpoint" -ForegroundColor Cyan
    try {
        $response = Invoke-RestMethod -Uri $endpoint -Method POST -Body $pairPayload -ContentType "application/json" -UseBasicParsing -TimeoutSec 30
        Write-Host "   ✅ SUCCESS - Response received!" -ForegroundColor Green
        Write-Host "   Success: $($response.success)" -ForegroundColor Green
        if ($response.error) {
            Write-Host "   Error: $($response.error)" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "   ❌ FAILED - Error: $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            $statusCode = $_.Exception.Response.StatusCode
            Write-Host "   Status Code: $statusCode" -ForegroundColor Red
        }
    }
}

# Test 5: Test other bridge endpoints
Write-Host "`n5. Testing Other Bridge Endpoints..." -ForegroundColor Yellow

$otherEndpoints = @(
    @{ url = "$productionUrl/api/v1/health"; method = "GET"; body = $null },
    @{ url = "$productionUrl/api/v1/devices"; method = "GET"; body = $null },
    @{ url = "$productionUrl/api/v1/devices/config"; method = "GET"; body = $null }
)

foreach ($endpoint in $otherEndpoints) {
    Write-Host "   Testing: $($endpoint.url)" -ForegroundColor Cyan
    try {
        if ($endpoint.method -eq "GET") {
            $response = Invoke-RestMethod -Uri $endpoint.url -Method $endpoint.method -UseBasicParsing -TimeoutSec 30
        } else {
            $response = Invoke-RestMethod -Uri $endpoint.url -Method $endpoint.method -Body $endpoint.body -ContentType "application/json" -UseBasicParsing -TimeoutSec 30
        }
        Write-Host "   ✅ SUCCESS - Response received!" -ForegroundColor Green
        if ($response.success -ne $null) {
            Write-Host "   Success: $($response.success)" -ForegroundColor Green
        }
    } catch {
        Write-Host "   ❌ FAILED - Error: $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            $statusCode = $_.Exception.Response.StatusCode
            Write-Host "   Status Code: $statusCode" -ForegroundColor Red
        }
    }
}

# Test 6: Test immediate heartbeat functionality
Write-Host "`n6. Testing Immediate Heartbeat Features..." -ForegroundColor Yellow

$immediateEndpoints = @(
    "$productionUrl/api/v1/devices/status",
    "$productionUrl/api/v1/devices/heartbeat/trigger"
)

$statusPayload = @{
    gymId = "cmfzol7d5000el204izvgexi4"
} | ConvertTo-Json

foreach ($endpoint in $immediateEndpoints) {
    Write-Host "   Testing: $endpoint" -ForegroundColor Cyan
    try {
        $response = Invoke-RestMethod -Uri $endpoint -Method POST -Body $statusPayload -ContentType "application/json" -UseBasicParsing -TimeoutSec 30
        Write-Host "   ✅ SUCCESS - Response received!" -ForegroundColor Green
        Write-Host "   Success: $($response.success)" -ForegroundColor Green
        if ($response.message) {
            Write-Host "   Message: $($response.message)" -ForegroundColor Green
        }
    } catch {
        Write-Host "   ❌ FAILED - Error: $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            $statusCode = $_.Exception.Response.StatusCode
            Write-Host "   Status Code: $statusCode" -ForegroundColor Red
        }
    }
}

Write-Host "`n✅ Production Bridge Test Complete!" -ForegroundColor Green
Write-Host "=================================================="

Write-Host "`nSummary:" -ForegroundColor Cyan
Write-Host "   • Platform connectivity: Tested" -ForegroundColor White
Write-Host "   • Heartbeat endpoints: Tested" -ForegroundColor White
Write-Host "   • Pairing endpoints: Tested" -ForegroundColor White
Write-Host "   • Status check endpoints: Tested" -ForegroundColor White
Write-Host "   • Immediate heartbeat features: Tested" -ForegroundColor White

Write-Host "`nNext Steps:" -ForegroundColor Cyan
Write-Host "   1. If endpoints are working, the bridge should connect successfully" -ForegroundColor White
Write-Host "   2. Check bridge logs for any authentication issues" -ForegroundColor White
Write-Host "   3. Verify device_id and device_key are correct" -ForegroundColor White
Write-Host "   4. Test with real bridge software installation" -ForegroundColor White