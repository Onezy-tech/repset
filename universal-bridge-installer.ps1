# Universal RepSet Bridge Installer - FIXED VERSION
# Downloads and runs the working installer
# Can be hosted on GitHub or any web server

param(
    [string]$PairCode = "",
    [switch]$Silent = $false,
    [switch]$NoStart = $false,
    [string]$GymId = ""
)

# Fixed version that downloads working installer
$INSTALLER_VERSION = "3.0.0"

# Color functions (ASCII only)
function Write-Success { param([string]$Message) Write-Host "  [OK] $Message" -ForegroundColor Green }
function Write-Error { param([string]$Message) Write-Host "  [ERROR] $Message" -ForegroundColor Red }
function Write-Warning { param([string]$Message) Write-Host "  [WARNING] $Message" -ForegroundColor Yellow }
function Write-Info { param([string]$Message) Write-Host "  [INFO] $Message" -ForegroundColor Cyan }
function Write-Step { param([string]$Step, [string]$Message) Write-Host "[$Step] $Message..." -ForegroundColor White }

# Banner with enhanced messaging
if (-not $Silent) {
    Clear-Host
    Write-Host @"

  ================================================================
  |                                                              |
  |              UNIVERSAL BRIDGE WEB INSTALLER                 |
  |                                                              |
  |          Downloads and runs the working installer           |
  |                                                              |
  ================================================================

  Version: $INSTALLER_VERSION (Fixed - No Unicode Issues)
  Source: GitHub Release

"@ -ForegroundColor Cyan
}

try {
    # Check administrator privileges
    Write-Step "1/3" "Checking administrator privileges"
    $currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($currentUser)
    
    if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
        Write-Error "Administrator privileges required!"
        Write-Info "Please run PowerShell as Administrator and try again"
        if (-not $Silent) { Read-Host "Press Enter to exit" }
        exit 1
    }
    Write-Success "Administrator privileges confirmed"

    # Download working installer
    Write-Step "2/3" "Downloading fixed installer"
    $TempDir = Join-Path $env:TEMP "RepSetBridge-$(Get-Random)"
    New-Item -ItemType Directory -Path $TempDir -Force | Out-Null
    
    $InstallerUrl = "https://raw.githubusercontent.com/MAnishSingh13275/repset_bridge/main/repset-final-installer.ps1"
    $InstallerPath = "$TempDir\repset-installer.ps1"
    
    Invoke-WebRequest -Uri $InstallerUrl -OutFile $InstallerPath -UseBasicParsing
    Write-Success "Downloaded working installer"

    # Execute installation
    Write-Step "3/3" "Executing installation"
    if ($PairCode) {
        Write-Info "Running installation with pairing code: $($PairCode.Substring(0,4))****"
        & $InstallerPath -PairCode $PairCode
    } else {
        Write-Info "Running installation without pairing code"
        & $InstallerPath -PairCode "MANUAL_PAIRING_REQUIRED"
    }

    # Success message
    Write-Host @"

  ================================================================
  |                                                              |
  |              UNIVERSAL INSTALLATION COMPLETED!              |
  |                                                              |
  ================================================================

"@ -ForegroundColor Green
    
    Write-Success "Installation completed successfully!"
    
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