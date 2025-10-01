# Bridge Heartbeat Troubleshooting Script
# Run this on the machine where the bridge is installed

param(
    [string]$LogPath = "C:\Program Files\GymDoorBridge\heartbeat.log",
    [string]$ConfigPath = "C:\Program Files\GymDoorBridge\config.yaml"
)

Write-Host "🔍 RepSet Bridge Heartbeat Troubleshooting" -ForegroundColor Cyan
Write-Host ("=" * 50)

# 1. Check if bridge service is running
Write-Host "`n1. Checking Bridge Service Status..." -ForegroundColor Yellow
try {
    $service = Get-Service "RepSet Bridge" -ErrorAction Stop
    Write-Host "   Service Status: $($service.Status)" -ForegroundColor $(if($service.Status -eq 'Running') {'Green'} else {'Red'})
    Write-Host "   Start Type: $($service.StartType)"
} catch {
    Write-Host "   ❌ RepSet Bridge service not found or not accessible" -ForegroundColor Red
    Write-Host "   Try running as Administrator" -ForegroundColor Yellow
}

# 2. Check scheduled task for heartbeat
Write-Host "`n2. Checking Heartbeat Scheduled Task..." -ForegroundColor Yellow
try {
    $task = Get-ScheduledTask -TaskName "RepSet Bridge Heartbeat" -ErrorAction Stop
    Write-Host "   Task Status: $($task.State)" -ForegroundColor $(if($task.State -eq 'Ready') {'Green'} else {'Red'})
    Write-Host "   Last Run: $($task.LastRunTime)"
    Write-Host "   Next Run: $($task.NextRunTime)"
} catch {
    Write-Host "   ❌ Heartbeat scheduled task not found" -ForegroundColor Red
}

# 3. Check configuration file
Write-Host "`n3. Checking Configuration..." -ForegroundColor Yellow
if (Test-Path $ConfigPath) {
    Write-Host "   ✅ Config file exists: $ConfigPath" -ForegroundColor Green
    try {
        $config = Get-Content $ConfigPath -Raw
        if ($config -match 'device_id:\s*(.+)') {
            $deviceId = $matches[1].Trim()
            Write-Host "   Device ID: $deviceId" -ForegroundColor Green
        }
        if ($config -match 'server_url:\s*(.+)') {
            $serverUrl = $matches[1].Trim()
            Write-Host "   Server URL: $serverUrl" -ForegroundColor Green
        }
    } catch {
        Write-Host "   ❌ Error reading config file" -ForegroundColor Red
    }
} else {
    Write-Host "   ❌ Config file not found: $ConfigPath" -ForegroundColor Red
}

# 4. Check heartbeat logs
Write-Host "`n4. Checking Heartbeat Logs..." -ForegroundColor Yellow
if (Test-Path $LogPath) {
    Write-Host "   ✅ Log file exists: $LogPath" -ForegroundColor Green
    try {
        $logs = Get-Content $LogPath -Tail 10
        Write-Host "   Recent log entries:" -ForegroundColor Cyan
        foreach ($log in $logs) {
            if ($log -match "SUCCESS") {
                Write-Host "   $log" -ForegroundColor Green
            } elseif ($log -match "ERROR|FAIL") {
                Write-Host "   $log" -ForegroundColor Red
            } else {
                Write-Host "   $log" -ForegroundColor White
            }
        }
    } catch {
        Write-Host "   ❌ Error reading log file" -ForegroundColor Red
    }
} else {
    Write-Host "   ❌ Log file not found: $LogPath" -ForegroundColor Red
}

# 5. Test network connectivity
Write-Host "`n5. Testing Network Connectivity..." -ForegroundColor Yellow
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

# 6. Manual heartbeat test
Write-Host "`n6. Testing Manual Heartbeat..." -ForegroundColor Yellow
if (Test-Path $ConfigPath) {
    try {
        # Read config
        $config = @{}
        $content = Get-Content $ConfigPath -Raw
        
        if ($content -match 'device_id:\s*(.+)') {
            $config.device_id = $matches[1].Trim()
        }
        if ($content -match 'device_key:\s*(.+)') {
            $config.device_key = $matches[1].Trim()
        }
        if ($content -match 'server_url:\s*(.+)') {
            $config.server_url = $matches[1].Trim()
        }
        
        if ($config.device_id -and $config.device_key -and $config.server_url) {
            # Test both endpoints
            $endpoints = @(
                "$($config.server_url)/api/v1/bridge/heartbeat",
                "$($config.server_url)/api/v1/devices/heartbeat"
            )
            
            foreach ($endpoint in $endpoints) {
                Write-Host "   Testing: $endpoint" -ForegroundColor Cyan
                
                $heartbeatPayload = @{
                    device_id = $config.device_id
                    device_key = $config.device_key
                    status = @{
                        version = "1.4.0"
                        uptime = 3600
                        connected_devices = 1
                        last_event_time = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssZ")
                        system_info = @{
                            platform = "windows"
                            arch = "amd64"
                            memory = [math]::Round((Get-WmiObject -Class Win32_ComputerSystem).TotalPhysicalMemory / 1MB)
                            cpu = (Get-WmiObject -Class Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average
                        }
                    }
                } | ConvertTo-Json -Depth 3
                
                try {
                    $response = Invoke-RestMethod -Uri $endpoint -Method POST -Body $heartbeatPayload -ContentType "application/json" -UseBasicParsing -TimeoutSec 30
                    Write-Host "   ✅ Heartbeat successful!" -ForegroundColor Green
                    Write-Host "   Response: $($response | ConvertTo-Json -Compress)" -ForegroundColor Green
                } catch {
                    Write-Host "   ❌ Heartbeat failed: $($_.Exception.Message)" -ForegroundColor Red
                    if ($_.Exception.Response) {
                        $statusCode = $_.Exception.Response.StatusCode
                        Write-Host "   Status Code: $statusCode" -ForegroundColor Red
                    }
                }
            }
        } else {
            Write-Host "   ❌ Missing configuration values" -ForegroundColor Red
        }
    } catch {
        Write-Host "   ❌ Error during manual test: $($_.Exception.Message)" -ForegroundColor Red
    }
}

# 7. Recommendations
Write-Host "`n7. Recommendations:" -ForegroundColor Yellow
Write-Host "   • If service is not running: Start-Service 'RepSet Bridge'" -ForegroundColor Cyan
Write-Host "   • If scheduled task failed: Run task manually from Task Scheduler" -ForegroundColor Cyan
Write-Host "   • If network issues: Check firewall and proxy settings" -ForegroundColor Cyan
Write-Host "   • If config issues: Verify device_id and device_key are correct" -ForegroundColor Cyan
Write-Host "   • Check Windows Event Logs for additional errors" -ForegroundColor Cyan

Write-Host "`n✅ Troubleshooting complete!" -ForegroundColor Green
Write-Host ("=" * 50)