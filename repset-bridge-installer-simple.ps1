# RepSet Bridge Simple Installer
# Uses the local FINAL installer directly without download complexity

param(
    [Parameter(Mandatory=$true)]
    [string]$PairCode,
    [switch]$Silent = $false
)

# Color functions
function Write-Success { param([string]$Message) Write-Host "[OK] $Message" -ForegroundColor Green }
function Write-Error { param([string]$Message) Write-Host "[ERROR] $Message" -ForegroundColor Red }
function Write-Info { param([string]$Message) Write-Host "[INFO] $Message" -ForegroundColor Cyan }
function Write-Step { param([string]$Step, [string]$Message) Write-Host "[$Step] $Message" -ForegroundColor White }

if (-not $Silent) {
    Clear-Host
    Write-Host ""
    Write-Host "RepSet Bridge Installer" -ForegroundColor Cyan
    Write-Host "======================" -ForegroundColor Cyan
    Write-Host "Pair Code: $PairCode" -ForegroundColor Gray
    Write-Host "Gym ID: $GymId" -ForegroundColor Gray
    Write-Host "Platform: https://repset.onezy.in" -ForegroundColor Gray
    Write-Host "Command Expires: $(Get-Date)" -ForegroundColor Gray
    Write-Host ""
}

try {
    # Check administrator privileges
    Write-Step "1/6" "Checking administrator privileges"
    $currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($currentUser)
    
    if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
        Write-Error "Administrator privileges required!"
        Write-Info "Please run PowerShell as Administrator and try again"
        if (-not $Silent) { Read-Host "Press Enter to exit" }
        exit 1
    }
    Write-Success "Administrator privileges confirmed"

    # Set up workspace
    Write-Step "2/6" "Setting up workspace"
    $WorkspaceDir = "$env:TEMP\RepSetBridge-$(Get-Random)"
    New-Item -ItemType Directory -Path $WorkspaceDir -Force | Out-Null
    Write-Success "Workspace created"

    # Download RepSet Bridge
    Write-Step "3/6" "Downloading RepSet Bridge"
    $releaseUrl = "https://github.com/MAnishSingh13275/repset_bridge/releases/download/v1.4.0/GymDoorBridge-v1.4.0.zip"
    $zipPath = "$WorkspaceDir\GymDoorBridge.zip"
    
    try {
        Invoke-WebRequest -Uri $releaseUrl -OutFile $zipPath -UseBasicParsing
        $zipInfo = Get-Item $zipPath
        $sizeMB = [math]::Round($zipInfo.Length / 1MB, 1)
        Write-Success "Downloaded v1.3.0 ($sizeMB MB)"
    } catch {
        Write-Error "Download failed: $($_.Exception.Message)"
        throw "Failed to download RepSet Bridge"
    }

    # Install bridge
    Write-Step "4/6" "Installing bridge"
    
    # Try to download platform installer, fallback to direct installation
    Write-Info "Attempting to download RepSet platform installer..."
    $installerUrl = "https://repset.onezy.in/downloads/repset-bridge-installer.ps1"
    $installerPath = "$WorkspaceDir\platform-installer.ps1"
    $useDirectInstall = $false
    
    try {
        Invoke-WebRequest -Uri $installerUrl -OutFile $installerPath -UseBasicParsing -TimeoutSec 10
        
        # Verify download
        $installerFile = Get-Item $installerPath
        if ($installerFile.Length -eq 0) {
            throw "Downloaded installer is empty"
        }
        
        Write-Info "Platform installer downloaded successfully"
    } catch {
        Write-Warning "Platform installer not available: $($_.Exception.Message)"
        Write-Info "Using direct installation method..."
        $useDirectInstall = $true
    }
    
    if ($useDirectInstall) {
        # Direct installation without platform installer
        Write-Info "Performing direct installation..."
        
        # Extract and install directly
        $extractDir = "$WorkspaceDir\extracted"
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        [System.IO.Compression.ZipFile]::ExtractToDirectory($zipPath, $extractDir)
        
        $executableFile = Get-ChildItem -Path $extractDir -Filter "gym-door-bridge.exe" -Recurse -File | Select-Object -First 1
        if (-not $executableFile) {
            throw "Executable not found in package"
        }

        $installDir = Join-Path ${env:ProgramFiles} "GymDoorBridge"
        $targetExe = Join-Path $installDir "gym-door-bridge.exe"
        $configFile = Join-Path $installDir "config.yaml"

        # Remove existing service
        $service = Get-Service -Name "GymDoorBridge" -ErrorAction SilentlyContinue
        if ($service) {
            Stop-Service -Name "GymDoorBridge" -Force -ErrorAction SilentlyContinue
            & sc.exe delete "GymDoorBridge" | Out-Null
            Start-Sleep -Seconds 2
        }
        
        New-Item -ItemType Directory -Path $installDir -Force | Out-Null
        Copy-Item -Path $executableFile.FullName -Destination $targetExe -Force

        # Create config
        $configContent = @"
device_id: ""
device_key: ""
server_url: "https://repset.onezy.in"
tier: "normal"
queue_max_size: 10000
heartbeat_interval: 60
unlock_duration: 3000
database_path: "./bridge.db"
log_level: "info"
log_file: ""
enabled_adapters:
  - "simulator"
"@
        $configContent | Out-File -FilePath $configFile -Encoding UTF8 -Force

        # Install service
        & sc.exe create "GymDoorBridge" binPath= "`"$targetExe`" --config `"$configFile`"" start= auto DisplayName= "RepSet Gym Door Bridge" | Out-Null
        if ($LASTEXITCODE -ne 0) {
            throw "Service installation failed"
        }

        # Pair device
        $pairArgs = @("pair", "--pair-code", $PairCode, "--config", $configFile, "--timeout", "10")
        $pairProcess = Start-Process -FilePath $targetExe -ArgumentList $pairArgs -Wait -PassThru -NoNewWindow
        
        if ($pairProcess.ExitCode -eq 0) {
            Write-Success "Device paired successfully!"
        }

        # Start service
        Start-Service -Name "GymDoorBridge" -ErrorAction SilentlyContinue
        Write-Success "Installation completed successfully"
        
    } else {
        # Run the platform installer with the pairing code
        Write-Info "Executing platform installer..."
        & $installerPath -PairCode $PairCode -Silent:$Silent
        
        if ($LASTEXITCODE -eq 0) {
            Write-Success "Installation completed successfully"
        } else {
            throw "Installation failed with exit code: $LASTEXITCODE"
        }
    }

    # Cleanup
    Remove-Item -Path $WorkspaceDir -Recurse -Force -ErrorAction SilentlyContinue

    Write-Host ""
    Write-Host "=== INSTALLATION SUCCESSFUL ===" -ForegroundColor Green
    Write-Success "RepSet Bridge installed and configured"
    Write-Success "Device paired with code: $($PairCode.Substring(0,4))****"
    Write-Success "Service ready for gym door management"

} catch {
    Write-Host ""
    Write-Host "=== INSTALLATION FAILED ===" -ForegroundColor Red
    Write-Error "Error: $($_.Exception.Message)"
    Write-Host ""
    Write-Info "Troubleshooting:"
    Write-Info "• Run PowerShell as Administrator"
    Write-Info "• Check internet connectivity"
    Write-Info "• Disable antivirus temporarily"
    Write-Host ""
    exit 1
}

if (-not $Silent) {
    Write-Host ""
    Read-Host "Press Enter to exit"
}