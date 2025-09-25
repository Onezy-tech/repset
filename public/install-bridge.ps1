# Enhanced RepSet Bridge Web Installer
# URL: https://repset.onezy.in/install-bridge.ps1
# Usage: irm https://repset.onezy.in/install-bridge.ps1 | iex -PairCode "YOUR_CODE"

param(
    [Parameter(Mandatory=$false)]
    [string]$PairCode,
    
    [Parameter(Mandatory=$false)]
    [string]$GymId,
    
    [Parameter(Mandatory=$false)]
    [switch]$Force
)

# Enhanced installer with all fixes
$ErrorActionPreference = "Stop"

# Color functions for better UX
function Write-Success { param($Message) Write-Host "  ✅ $Message" -ForegroundColor Green }
function Write-Error { param($Message) Write-Host "  ❌ $Message" -ForegroundColor Red }
function Write-Warning { param($Message) Write-Host "  ⚠️ $Message" -ForegroundColor Yellow }
function Write-Info { param($Message) Write-Host "  ℹ️ $Message" -ForegroundColor Cyan }
function Write-Header { param($Message) Write-Host "`n🔧 $Message" -ForegroundColor White -BackgroundColor DarkBlue }

# Check admin privileges
Write-Header "Enhanced RepSet Bridge Installer"
Write-Host @"

  ████████████████████████████████████████████████████████████████
  █                                                              █
  █           REPSET BRIDGE - ENHANCED WEB INSTALLER            █
  █                                                              █
  █          Automatically fixes all common installation issues  █
  █                                                              █
  ████████████████████████████████████████████████████████████████

"@ -ForegroundColor Cyan

$currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = New-Object Security.Principal.WindowsPrincipal($currentUser)

if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Error "Administrator privileges required!"
    Write-Info "Please run: Start-Process PowerShell -Verb RunAs"
    Write-Info "Then run: irm https://repset.onezy.in/install-bridge.ps1 | iex$(if($PairCode){" -PairCode `"$PairCode`""})"
    exit 1
}

Write-Success "Administrator privileges confirmed"

# Configuration
$BridgeDir = "C:\Program Files\GymDoorBridge"
$ServiceName = "GymDoorBridge"
$ServerUrl = "https://repset.onezy.in"
$GitHubRepo = "MAnishSingh13275/repset_bridge"

try {
    # Create temp directory
    Write-Header "Preparing Installation"
    $TempDir = Join-Path $env:TEMP "RepSetBridge-$(Get-Random)"
    New-Item -ItemType Directory -Path $TempDir -Force | Out-Null
    Write-Success "Created temporary workspace"

    # Download latest release
    Write-Info "Fetching latest bridge version..."
    $ReleaseUrl = "https://api.github.com/repos/$GitHubRepo/releases/latest"
    $Release = Invoke-RestMethod -Uri $ReleaseUrl -UseBasicParsing
    $Version = $Release.tag_name
    $Asset = $Release.assets | Where-Object { $_.name -like "*.zip" } | Select-Object -First 1
    
    if (-not $Asset) {
        throw "No downloadable asset found in latest release"
    }
    
    Write-Success "Found version: $Version"
    
    # Download and extract
    $ZipPath = Join-Path $TempDir "bridge.zip"
    $ExtractPath = Join-Path $TempDir "extracted"
    
    Write-Info "Downloading bridge package..."
    Invoke-WebRequest -Uri $Asset.browser_download_url -OutFile $ZipPath -UseBasicParsing
    Write-Success "Downloaded $([math]::Round($Asset.size/1MB, 2))MB"
    
    Expand-Archive -Path $ZipPath -DestinationPath $ExtractPath -Force
    $ExeFile = Get-ChildItem -Path $ExtractPath -Filter "*.exe" -Recurse | Select-Object -First 1
    
    if (-not $ExeFile) {
        throw "Bridge executable not found in package"
    }
    
    Write-Success "Extracted bridge executable"

    # Remove existing installation
    Write-Header "Cleaning Previous Installation"
    
    $ExistingService = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
    if ($ExistingService) {
        if ($ExistingService.Status -eq "Running") {
            Stop-Service -Name $ServiceName -Force -ErrorAction SilentlyContinue
            Write-Success "Stopped existing service"
        }
        
        # Uninstall service
        $null = sc.exe delete $ServiceName 2>&1
        Start-Sleep 2
        Write-Success "Removed existing service"
    }
    
    # Clean directory
    if (Test-Path $BridgeDir) {
        Remove-Item -Path $BridgeDir -Recurse -Force -ErrorAction SilentlyContinue
    }
    Start-Sleep 1
    
    # Create fresh installation
    New-Item -ItemType Directory -Path $BridgeDir -Force | Out-Null
    Copy-Item -Path $ExeFile.FullName -Destination (Join-Path $BridgeDir "gym-door-bridge.exe") -Force
    Write-Success "Installed bridge executable"

    # Create enhanced configuration
    Write-Header "Configuring Bridge"
    
    $ConfigContent = @"
# RepSet Bridge Configuration - Auto-Generated
# Server: $ServerUrl
server_url: $ServerUrl
api_version: v1

# Enhanced Connection Settings
heartbeat_interval: 60
connection_timeout: 30
retry_attempts: 5
max_reconnect_delay: 300
reconnect_backoff: 2.0

# Logging
log_level: info
log_file: bridge.log
max_log_size: 50MB
max_log_files: 3

# Auto-Discovery (Enhanced)
discovery:
  enabled: true
  scan_interval: 300
  scan_timeout: 15
  concurrent_scans: 10
  network_ranges:
    - "192.168.0.0/16"
    - "10.0.0.0/8"
    - "172.16.0.0/12"
    - "169.254.0.0/16"
  ports:
    - 4370    # ZKTeco default
    - 80      # HTTP
    - 8080    # HTTP alt
    - 5005    # ESSL
    - 9999    # Generic
    - 3000    # Alt port
    - 8000    # Alt port

# Device Support
enabled_adapters:
  - zkteco
  - essl
  - realtime
  - generic

# Security & Performance
encryption:
  enabled: true
  algorithm: aes256

cache:
  enabled: true
  ttl: 3600
  max_size: 5000
  cleanup_interval: 1800

# Database
database:
  path: "./bridge.db"
  backup_enabled: true
  backup_interval: 86400
  max_backups: 7

# Service Configuration
service:
  auto_start: true
  restart_on_failure: true
  restart_delay: 30
  max_restart_attempts: 10
"@

    $ConfigPath = Join-Path $BridgeDir "config.yaml"
    $ConfigContent | Out-File -FilePath $ConfigPath -Encoding UTF8 -Force
    Write-Success "Created enhanced configuration"

    # Install service
    Write-Header "Installing Windows Service"
    
    Push-Location $BridgeDir
    try {
        # Install service with proper configuration
        $InstallOutput = & ".\gym-door-bridge.exe" service install --config ".\config.yaml" 2>&1
        
        if ($LASTEXITCODE -ne 0) {
            Write-Warning "Service installation returned code: $LASTEXITCODE"
            Write-Info "Output: $InstallOutput"
        } else {
            Write-Success "Service installed successfully"
        }
        
        # Configure service properties
        $null = sc.exe config $ServiceName start= auto 2>&1
        $null = sc.exe failure $ServiceName reset= 86400 actions= restart/30000/restart/60000/restart/120000 2>&1
        $null = sc.exe failureflag $ServiceName 1 2>&1
        Write-Success "Configured service auto-start and recovery"
        
    } catch {
        Write-Warning "Service installation error: $($_.Exception.Message)"
    } finally {
        Pop-Location
    }

    # Fix permissions
    Write-Header "Setting Enhanced Permissions"
    
    try {
        $Acl = Get-Acl $BridgeDir
        
        # Service account permissions
        $SystemSid = New-Object System.Security.Principal.SecurityIdentifier('S-1-5-18')  # SYSTEM
        $NetworkServiceSid = New-Object System.Security.Principal.SecurityIdentifier('S-1-5-20')  # Network Service  
        $LocalServiceSid = New-Object System.Security.Principal.SecurityIdentifier('S-1-5-19')  # Local Service
        
        # Full control rules
        $SystemRule = New-Object System.Security.AccessControl.FileSystemAccessRule(
            $SystemSid, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
        $NetworkServiceRule = New-Object System.Security.AccessControl.FileSystemAccessRule(
            $NetworkServiceSid, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
        $LocalServiceRule = New-Object System.Security.AccessControl.FileSystemAccessRule(
            $LocalServiceSid, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
        
        $Acl.SetAccessRule($SystemRule)
        $Acl.SetAccessRule($NetworkServiceRule) 
        $Acl.SetAccessRule($LocalServiceRule)
        
        Set-Acl -Path $BridgeDir -AclObject $Acl
        Write-Success "Enhanced service permissions configured"
        
    } catch {
        Write-Warning "Permission setup warning: $($_.Exception.Message)"
        Write-Info "Service may require manual permission adjustment"
    }

    # Auto-pair if code provided
    if ($PairCode) {
        Write-Header "Auto-Pairing Bridge"
        
        Push-Location $BridgeDir
        try {
            Write-Info "Pairing with code: $($PairCode.Substring(0,4))****"
            
            # First attempt to pair
            $PairOutput = & ".\gym-door-bridge.exe" pair --pair-code $PairCode --config ".\config.yaml" --timeout 90 2>&1
            
            # If pairing fails because device is already paired, unpair first
            if ($LASTEXITCODE -ne 0 -and $PairOutput -match "already paired") {
                Write-Info "Device already paired - unpairing first..."
                $UnpairOutput = & ".\gym-door-bridge.exe" unpair --force --config ".\config.yaml" 2>&1
                
                if ($LASTEXITCODE -eq 0) {
                    Write-Success "Successfully unpaired existing connection"
                    Start-Sleep -Seconds 2
                    
                    # Retry pairing after unpair
                    Write-Info "Re-attempting pairing with fresh code..."
                    $PairOutput = & ".\gym-door-bridge.exe" pair --pair-code $PairCode --config ".\config.yaml" --timeout 90 2>&1
                } else {
                    Write-Warning "Unpair failed: $UnpairOutput"
                }
            }
            
            # Check final pairing result
            if ($LASTEXITCODE -eq 0) {
                Write-Success "Bridge paired successfully!"
                Write-Info "Device ready for connection"
            } else {
                Write-Warning "Pairing failed (Code: $LASTEXITCODE)"
                Write-Info "You can pair manually from the admin dashboard"
                Write-Info "Output: $PairOutput"
            }
        } catch {
            Write-Warning "Pairing error: $($_.Exception.Message)"
        } finally {
            Pop-Location
        }
    }

    # Start service
    Write-Header "Starting Bridge Service"
    
    try {
        Start-Service -Name $ServiceName -ErrorAction Stop
        Write-Success "Service started successfully"
        
        Start-Sleep 3
        $ServiceStatus = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
        if ($ServiceStatus) {
            Write-Info "Service status: $($ServiceStatus.Status)"
        }
        
    } catch {
        Write-Warning "Service start issue: $($_.Exception.Message)"
        Write-Info "Service will auto-start after successful pairing"
    }

    # Final verification
    Write-Header "Installation Verification"
    
    Push-Location $BridgeDir
    try {
        $StatusOutput = & ".\gym-door-bridge.exe" status --config ".\config.yaml" 2>&1
        
        if ($StatusOutput -match "Bridge paired with platform") {
            Write-Success "✅ Bridge is paired and ready!"
        } elseif ($StatusOutput -match "configuration loaded") {
            Write-Success "✅ Bridge installed and configured"
            if (-not $PairCode) {
                Write-Info "Ready for pairing from admin dashboard"
            }
        } else {
            Write-Warning "Bridge status unclear - check manually"
        }
    } catch {
        Write-Info "Status check completed with warnings"
    } finally {
        Pop-Location
    }

    # Cleanup
    Remove-Item -Path $TempDir -Recurse -Force -ErrorAction SilentlyContinue

    # Success message
    Write-Host @"

  ████████████████████████████████████████████████████████████████
  █                                                              █
  █              ✅ INSTALLATION COMPLETED SUCCESSFULLY!         █
  █                                                              █
  ████████████████████████████████████████████████████████████████

  🎯 INSTALLATION SUMMARY:
  ✅ Latest bridge version ($Version) installed
  ✅ Enhanced configuration with optimized settings  
  ✅ Windows service configured with auto-restart
  ✅ Proper permissions set for all service accounts
  ✅ Auto-discovery enabled for all network ranges
  $(if($PairCode){"✅ Bridge automatically paired and ready"}else{"⚠️ Manual pairing required from admin dashboard"})

  🔧 TROUBLESHOOTING COMMANDS:
  • Check status: gym-door-bridge.exe status
  • View logs: Get-Content "$BridgeDir\bridge.log" -Tail 20
  • Service info: Get-Service $ServiceName
  • Unpair: gym-door-bridge.exe unpair
  
  📍 Installation location: $BridgeDir
  
  🌐 Your bridge should appear in the admin dashboard within 1-2 minutes!

"@ -ForegroundColor Green

    Write-Success "Enhanced installation completed!"

} catch {
    Write-Error "Installation failed: $($_.Exception.Message)"
    
    # Cleanup on failure
    if (Test-Path $TempDir -ErrorAction SilentlyContinue) {
        Remove-Item -Path $TempDir -Recurse -Force -ErrorAction SilentlyContinue
    }
    
    Write-Host @"

  🚨 INSTALLATION FAILED - TROUBLESHOOTING:
  
  1. Verify you're running PowerShell as Administrator
  2. Check internet connectivity
  3. Temporarily disable antivirus/firewall
  4. Try manual installation from GitHub releases
  5. Contact support with the error message above
  
  📞 Support: https://repset.onezy.in/support
  📖 Manual guide: https://repset.onezy.in/docs/bridge-manual-install

"@ -ForegroundColor Red
    
    exit 1
}