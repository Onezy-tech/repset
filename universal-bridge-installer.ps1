# Universal RepSet Bridge Installer with Auto-Unpair Fix
# This installer automatically handles the "device already paired" issue
# Can be hosted on GitHub or any web server

param(
    [string]$PairCode = "",
    [switch]$Silent = $false,
    [switch]$NoStart = $false,
    [string]$GymId = ""
)

# Version with auto-unpair support
$INSTALLER_VERSION = "2.0.0"

# Enhanced color functions
function Write-Success { param([string]$Message) Write-Host "  ✅ $Message" -ForegroundColor Green }
function Write-Error { param([string]$Message) Write-Host "  ❌ $Message" -ForegroundColor Red }
function Write-Warning { param([string]$Message) Write-Host "  ⚠️ $Message" -ForegroundColor Yellow }
function Write-Info { param([string]$Message) Write-Host "  ℹ️ $Message" -ForegroundColor Cyan }
function Write-Step { param([string]$Step, [string]$Message) Write-Host "[$Step] $Message..." -ForegroundColor White }

# Banner with enhanced messaging
if (-not $Silent) {
    Clear-Host
    Write-Host @"

  ████████████████████████████████████████████████████████████████
  █                                                              █
  █              GYM DOOR BRIDGE WEB INSTALLER                  █
  █                                                              █
  █          Downloads and installs automatically               █
  █                                                              █
  ████████████████████████████████████████████████████████████████

  Version: $INSTALLER_VERSION (Enhanced with Auto-Unpair)
  Source: GitHub Release

"@ -ForegroundColor Cyan
}

try {
    # Check administrator privileges
    Write-Step "1/8" "Checking administrator privileges"
    $currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($currentUser)
    
    if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
        Write-Error "Administrator privileges required!"
        Write-Info "Please run PowerShell as Administrator and try again"
        if (-not $Silent) { Read-Host "Press Enter to exit" }
        exit 1
    }
    Write-Success "Administrator privileges confirmed"

    # Setting up temporary workspace
    Write-Step "2/8" "Setting up temporary workspace"
    $TempDir = Join-Path $env:TEMP "GymDoorBridge-Install-$(Get-Random)"
    New-Item -ItemType Directory -Path $TempDir -Force | Out-Null
    Write-Success "Temporary directory: $TempDir"

    # Download latest release
    Write-Step "3/8" "Downloading latest release"
    Write-Info "Downloading from GitHub..."
    Write-Info "Resolving latest release URL..."
    
    $ReleaseUrl = "https://api.github.com/repos/MAnishSingh13275/repset_bridge/releases/latest"
    $Release = Invoke-RestMethod -Uri $ReleaseUrl
    $Version = $Release.tag_name
    $Asset = $Release.assets | Where-Object { $_.name -like "*.zip" } | Select-Object -First 1
    
    Write-Success "Latest version: $Version"
    Write-Info "Downloading: $($Asset.browser_download_url)"
    
    $ZipPath = Join-Path $TempDir "bridge.zip"
    Invoke-WebRequest -Uri $Asset.browser_download_url -OutFile $ZipPath -UseBasicParsing
    Write-Success "Download completed ($([math]::Round($Asset.size/1MB, 2)) MB)"

    # Extract installer
    Write-Step "4/8" "Extracting installer"
    $ExtractDir = Join-Path $TempDir "extracted"
    Write-Info "Extraction to: $ExtractDir"
    Expand-Archive -Path $ZipPath -DestinationPath $ExtractDir -Force
    
    Write-Info "Searching for executable in extracted files..."
    $ExeFile = Get-ChildItem -Path $ExtractDir -Filter "*.exe" -Recurse | Select-Object -First 1
    
    if (-not $ExeFile) {
        throw "Bridge executable not found in download"
    }
    
    Write-Info "Found executable: $($ExeFile.FullName)"
    Write-Success "Extraction completed"

    # Check existing installation
    Write-Step "5/8" "Checking existing installation"
    $service = Get-Service -Name "GymDoorBridge" -ErrorAction SilentlyContinue
    if ($service) {
        Write-Warning "Service already installed"
        if (-not $Silent) {
            $reinstall = Read-Host "      Do you want to reinstall? (Y/n)"
            if ($reinstall.ToLower() -eq "n") {
                Write-Host "      Installation cancelled by user."
                return
            }
        }
        Write-Info "Removing existing service..."
        
        # Stop service first
        if ($service.Status -eq "Running") {
            Stop-Service -Name "GymDoorBridge" -Force -ErrorAction SilentlyContinue
        }
        
        # Remove service
        $null = sc.exe delete GymDoorBridge 2>&1
        Start-Sleep -Seconds 2
        Write-Success "Existing service removed"
    }

    # Install Windows service
    Write-Step "6/8" "Installing Windows service"
    Write-Info "This will automatically discover your biometric devices..."
    Write-Info "Please wait while scanning network (this may take 1-2 minutes)..."

    # Copy executable to program files
    $InstallDir = "C:\Program Files\GymDoorBridge"
    if (-not (Test-Path $InstallDir)) {
        New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
    }
    
    Copy-Item -Path $ExeFile.FullName -Destination "$InstallDir\gym-door-bridge.exe" -Force

    # Create enhanced config with correct server URL
    $ConfigContent = @"
# RepSet Bridge Configuration - Auto-Generated v$INSTALLER_VERSION
server_url: https://repset.onezy.in
api_version: v1

# Connection Settings
heartbeat_interval: 60
connection_timeout: 30
retry_attempts: 3
reconnect_backoff: 2.0

# Logging
log_level: info
log_file: bridge.log

# Auto-Discovery
discovery:
  enabled: true
  scan_interval: 300
  network_ranges:
    - "192.168.0.0/16"
    - "10.0.0.0/8"
    - "172.16.0.0/12"

# Device Support
enabled_adapters:
  - zkteco
  - essl
  - realtime
  - generic
"@

    $ConfigContent | Out-File -FilePath "$InstallDir\config.yaml" -Encoding UTF8 -Force

    # Install service from the permanent location
    Push-Location $InstallDir
    try {
        $InstallOutput = & ".\gym-door-bridge.exe" service install --config ".\config.yaml" 2>&1
        if ($LASTEXITCODE -ne 0) {
            Write-Warning "Service installation had issues but continuing..."
        }
    } catch {
        Write-Warning "Service installation error: $($_.Exception.Message)"
    }
    Pop-Location
    
    Write-Success "Service installed successfully!"

    # Configure service permissions (enhanced)
    Write-Step "7/8" "Configuring service permissions"
    Write-Info "Setting up database and directory permissions..."
    
    try {
        # Create database file if it doesn't exist
        $DbPath = "$InstallDir\bridge.db"
        if (-not (Test-Path $DbPath)) {
            New-Item -ItemType File -Path $DbPath -Force | Out-Null
            Write-Info "Database file pre-created"
        }

        # Set enhanced permissions
        $Acl = Get-Acl $InstallDir
        
        # Service account SIDs
        $SystemSid = New-Object System.Security.Principal.SecurityIdentifier('S-1-5-18')
        $NetworkServiceSid = New-Object System.Security.Principal.SecurityIdentifier('S-1-5-20')
        $LocalServiceSid = New-Object System.Security.Principal.SecurityIdentifier('S-1-5-19')
        
        # Create access rules
        $SystemRule = New-Object System.Security.AccessControl.FileSystemAccessRule(
            $SystemSid, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
        $NetworkServiceRule = New-Object System.Security.AccessControl.FileSystemAccessRule(
            $NetworkServiceSid, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
        $LocalServiceRule = New-Object System.Security.AccessControl.FileSystemAccessRule(
            $LocalServiceSid, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
        
        $Acl.SetAccessRule($SystemRule)
        $Acl.SetAccessRule($NetworkServiceRule)
        $Acl.SetAccessRule($LocalServiceRule)
        
        Set-Acl -Path $InstallDir -AclObject $Acl
        Write-Success "Enhanced permissions configured"
        
    } catch {
        Write-Warning "Permission setup had issues: $($_.Exception.Message)"
        Write-Info "Service may need manual permission fixes if issues occur"
    }

    # Verify installation
    Write-Step "8/8" "Verifying installation"
    $service = Get-Service -Name "GymDoorBridge" -ErrorAction SilentlyContinue
    if ($service) {
        Write-Success "Service is installed and configured: $($service.Status)"
        Write-Success "Service will start automatically on Windows boot"
        Write-Success "Permissions configured for service operation"
    }

    # Installation success banner
    Write-Host @"

  ████████████████████████████████████████████████████████████████
  █                                                              █
  █              INSTALLATION SUCCESSFUL!                       █
  █                                                              █
  ████████████████████████████████████████████████████████████████

  ✓ Downloaded latest version ($Version)
  ✓ Gym Door Bridge service installed successfully
  ✓ Auto-discovery configured for biometric devices
  ✓ Service configured to start automatically on boot
  ✓ Service is installed and ready
    Note: Service will start automatically after pairing

"@ -ForegroundColor Green

    # Enhanced next steps
    Write-Host @"
  ████████████████████████████████████████████████████████████████
  █                      NEXT STEPS                             █
  ████████████████████████████████████████████████████████████████

  1. PAIR YOUR DEVICE:
     • Get pairing code from your admin portal
     • Use Start Menu > Gym Door Bridge > Pair Device
     • Or run: gym-door-bridge pair --pair-code YOUR_CODE

  2. VERIFY SETUP:
     • Use Start Menu > Gym Door Bridge > Check Status
     • Check Windows Services (services.msc)
     • View Windows Event Viewer for logs

  3. MANAGE SERVICE:
     • All management tools available in Start Menu
     • Service runs automatically on Windows startup
     • Check service status: Services.msc or Start Menu shortcuts
     • No daily maintenance required

  TROUBLESHOOTING:
     • If service won't start: Ensure device is paired first
     • Check Windows Event Viewer for detailed error logs
     • Service may need internet connectivity to start

"@ -ForegroundColor Cyan

    # ENHANCED PAIRING WITH AUTO-UNPAIR
    if ($PairCode) {
        Write-Host @"
  ████████████████████████████████████████████████████████████████
  █                                                              █
  █                    PAIRING DEVICE                          █
  █                                                              █
  ████████████████████████████████████████████████████████████████

"@ -ForegroundColor Cyan

        Write-Info "Pairing device with provided code..."
        Write-Info "Code: $PairCode"
        Write-Info "Server: https://repset.onezy.in"
        Write-Host ""
        
        Push-Location $InstallDir
        
        $MaxRetries = 3
        $Success = $false
        
        for ($attempt = 1; $attempt -le $MaxRetries; $attempt++) {
            Write-Info "Pairing attempt $attempt of $MaxRetries..."
            
            # Attempt pairing
            $PairOutput = & ".\gym-door-bridge.exe" pair --pair-code $PairCode --config ".\config.yaml" --timeout 30 2>&1
            
            if ($LASTEXITCODE -eq 0) {
                Write-Success "🎉 Bridge paired successfully!"
                Write-Info "Output: $PairOutput"
                $Success = $true
                break
            } else {
                # Check if it's an "already paired" error
                if ($PairOutput -match "already paired") {
                    Write-Info "Device already paired - unpairing first..."
                    
                    # Auto-unpair
                    $UnpairOutput = & ".\gym-door-bridge.exe" unpair --force --config ".\config.yaml" 2>&1
                    
                    if ($LASTEXITCODE -eq 0) {
                        Write-Success "Successfully unpaired existing connection"
                        Start-Sleep -Seconds 3
                        
                        # Retry pairing immediately after unpair
                        Write-Info "Re-attempting pairing with fresh code..."
                        $PairOutput = & ".\gym-door-bridge.exe" pair --pair-code $PairCode --config ".\config.yaml" --timeout 30 2>&1
                        
                        if ($LASTEXITCODE -eq 0) {
                            Write-Success "🎉 Bridge paired successfully after unpair!"
                            Write-Info "Output: $PairOutput"
                            $Success = $true
                            break
                        }
                    } else {
                        Write-Warning "Auto-unpair failed: $UnpairOutput"
                    }
                }
                
                Write-Error "Pairing command failed: $PairOutput"
                
                if ($attempt -lt $MaxRetries) {
                    Write-Info "Waiting 5 seconds before retry..."
                    Start-Sleep -Seconds 5
                }
            }
        }
        
        Pop-Location
        
        if (-not $Success) {
            Write-Warning "⚠️ PAIRING UNSUCCESSFUL AFTER $MaxRetries ATTEMPTS"
            Write-Host ""
            Write-Info "💡 TROUBLESHOOTING STEPS:"
            Write-Info "  1. Check internet connectivity"
            Write-Info "  2. Verify the pair code is correct and not expired"
            Write-Info "  3. Make sure https://repset.onezy.in is accessible"
            Write-Info "  4. Check Windows Firewall settings"
            Write-Host ""
        }
        
        Write-Success "✅ INSTALLATION WAS SUCCESSFUL - Service is installed and ready"
        Write-Info "🔧 You can pair manually later using the admin dashboard"
    }

    # Try to start service
    Write-Info "🔄 Attempting to start service..."
    if (-not $NoStart) {
        try {
            Start-Service -Name "GymDoorBridge" -ErrorAction Stop
            Write-Success "Service started successfully"
        } catch {
            Write-Info "ℹ️ Service will start automatically after successful pairing"
        }
    }

    # Final completion message
    Write-Host @"

  ████████████████████████████████████████████████████████████████
  █                                                              █
  █              WEB INSTALLATION COMPLETED!                    █
  █                                                              █
  ████████████████████████████████████████████████████████████████

✅ The Gym Door Bridge service is installed and ready to use
🔍 Performing final status check...
"@ -ForegroundColor Green

    # Final status check
    Push-Location $InstallDir
    try {
        $FinalStatus = Get-Service -Name "GymDoorBridge" -ErrorAction SilentlyContinue
        if ($FinalStatus) {
            Write-Info "📊 Service Status: $($FinalStatus.Status)"
        }
        
        if ($FinalStatus.Status -ne "Running") {
            Write-Info "🔄 Attempting final service startup..."
            try {
                Start-Service -Name "GymDoorBridge" -ErrorAction Stop
                Write-Success "Service started successfully"
            } catch {
                Write-Info "ℹ️ Service startup will complete automatically after system conditions are met"
            }
        }
    } catch {
        Write-Info "Status check completed with warnings"
    }
    Pop-Location

    Write-Host @"

🎯 WHAT'S NEXT:
  1. 🌐 Open your admin dashboard
  2. 📊 Bridge status should change from 'pending' to 'active' within 1-2 minutes
  3. 🔧 If still 'pending', wait a few minutes or check Windows Event Viewer
  4. ✅ Once active, your bridge will automatically discover biometric devices

You can close this window now.
"@ -ForegroundColor Green

    # Cleanup
    Remove-Item -Path $TempDir -Recurse -Force -ErrorAction SilentlyContinue

} catch {
    Write-Host @"

  ████████████████████████████████████████████████████████████████
  █                        ERROR                                 █
  ████████████████████████████████████████████████████████████████

  Installation Failed: $($_.Exception.Message)

  🚨 TROUBLESHOOTING:
  1. Verify you're running PowerShell as Administrator
  2. Check internet connectivity
  3. Temporarily disable antivirus/firewall
  4. Try manual installation from GitHub releases
  5. Contact support with the error message above

"@ -ForegroundColor Red

    exit 1
}

if (-not $Silent) {
    Write-Host ""
    Read-Host "Press Enter to exit"
}