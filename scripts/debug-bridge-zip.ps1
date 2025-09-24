# Debug script to inspect the contents of the bridge ZIP file
# This will help us understand the structure and fix the installer

param(
    [string]$ZipUrl = "https://github.com/MAnishSingh13275/repset_bridge/releases/download/v1.0.0/GymDoorBridge-v1.0.0.zip"
)

Write-Host "🔍 Debugging Bridge ZIP Contents" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""

try {
    # Create temp directory
    $tempDir = "$env:TEMP\BridgeZipDebug-$(Get-Random)"
    New-Item -ItemType Directory -Path $tempDir -Force | Out-Null
    Write-Host "📁 Temp directory: $tempDir" -ForegroundColor Green
    
    # Download ZIP
    $zipPath = "$tempDir\GymDoorBridge.zip"
    Write-Host "📥 Downloading ZIP from GitHub..." -ForegroundColor Yellow
    
    try {
        Invoke-WebRequest -Uri $ZipUrl -OutFile $zipPath -UseBasicParsing
        $zipInfo = Get-Item $zipPath
        $sizeMB = [math]::Round($zipInfo.Length / 1MB, 2)
        Write-Host "✅ Download completed ($sizeMB MB)" -ForegroundColor Green
    }
    catch {
        Write-Host "❌ Download failed: $($_.Exception.Message)" -ForegroundColor Red
        exit 1
    }
    
    # Extract ZIP
    Write-Host "📂 Extracting ZIP..." -ForegroundColor Yellow
    $extractDir = "$tempDir\extracted"
    
    try {
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        [System.IO.Compression.ZipFile]::ExtractToDirectory($zipPath, $extractDir)
        Write-Host "✅ Extraction completed" -ForegroundColor Green
    }
    catch {
        Write-Host "❌ Extraction failed: $($_.Exception.Message)" -ForegroundColor Red
        exit 1
    }
    
    # List all files
    Write-Host "" 
    Write-Host "📋 Contents of extracted ZIP:" -ForegroundColor Cyan
    Write-Host "=============================" -ForegroundColor Cyan
    
    $allFiles = Get-ChildItem -Path $extractDir -Recurse
    foreach ($file in $allFiles) {
        $relativePath = $file.FullName.Substring($extractDir.Length + 1)
        if ($file.PSIsContainer) {
            Write-Host "📁 $relativePath/" -ForegroundColor Blue
        } else {
            $sizeMB = [math]::Round($file.Length / 1MB, 2)
            Write-Host "📄 $relativePath ($sizeMB MB)" -ForegroundColor White
        }
    }
    
    Write-Host ""
    Write-Host "🔍 Searching for executables..." -ForegroundColor Cyan
    
    # Search for executable files
    $executables = Get-ChildItem -Path $extractDir -Filter "*.exe" -Recurse -File
    if ($executables) {
        Write-Host "🎯 Found executable files:" -ForegroundColor Green
        foreach ($exe in $executables) {
            $relativePath = $exe.FullName.Substring($extractDir.Length + 1)
            $sizeMB = [math]::Round($exe.Length / 1MB, 2)
            Write-Host "  ✅ $relativePath ($sizeMB MB)" -ForegroundColor Green
        }
    } else {
        Write-Host "❌ No .exe files found!" -ForegroundColor Red
    }
    
    # Search specifically for gym-door-bridge.exe
    Write-Host ""
    Write-Host "🎯 Searching for gym-door-bridge.exe..." -ForegroundColor Cyan
    
    $targetExe = Get-ChildItem -Path $extractDir -Filter "gym-door-bridge.exe" -Recurse -File
    if ($targetExe) {
        Write-Host "✅ Found gym-door-bridge.exe:" -ForegroundColor Green
        $relativePath = $targetExe.FullName.Substring($extractDir.Length + 1)
        $sizeMB = [math]::Round($targetExe.Length / 1MB, 2)
        Write-Host "  📍 Location: $relativePath" -ForegroundColor Green
        Write-Host "  📏 Size: $sizeMB MB" -ForegroundColor Green
        Write-Host "  🔗 Full Path: $($targetExe.FullName)" -ForegroundColor Green
    } else {
        Write-Host "❌ gym-door-bridge.exe not found!" -ForegroundColor Red
        
        # Look for any files with similar names
        Write-Host ""
        Write-Host "🔍 Looking for similar files..." -ForegroundColor Yellow
        $similarFiles = Get-ChildItem -Path $extractDir -Recurse -File | Where-Object { $_.Name -like "*bridge*" -or $_.Name -like "*gym*" }
        if ($similarFiles) {
            Write-Host "📋 Files with 'bridge' or 'gym' in name:" -ForegroundColor Yellow
            foreach ($file in $similarFiles) {
                $relativePath = $file.FullName.Substring($extractDir.Length + 1)
                Write-Host "  📄 $relativePath" -ForegroundColor Yellow
            }
        }
    }
    
    Write-Host ""
    Write-Host "🎯 Searching for installer files..." -ForegroundColor Cyan
    
    # Search for installer files
    $installerBat = Get-ChildItem -Path $extractDir -Filter "*Installer*.bat" -Recurse -File
    $installerPs1 = Get-ChildItem -Path $extractDir -Filter "*Installer*.ps1" -Recurse -File
    
    if ($installerBat) {
        Write-Host "✅ Found batch installer:" -ForegroundColor Green
        foreach ($bat in $installerBat) {
            $relativePath = $bat.FullName.Substring($extractDir.Length + 1)
            Write-Host "  📄 $relativePath" -ForegroundColor Green
        }
    }
    
    if ($installerPs1) {
        Write-Host "✅ Found PowerShell installer:" -ForegroundColor Green
        foreach ($ps1 in $installerPs1) {
            $relativePath = $ps1.FullName.Substring($extractDir.Length + 1)
            Write-Host "  📄 $relativePath" -ForegroundColor Green
        }
    }
    
    Write-Host ""
    Write-Host "✅ Debug completed!" -ForegroundColor Green
    
} catch {
    Write-Host "❌ Error during debugging: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
} finally {
    # Cleanup
    if ($tempDir -and (Test-Path $tempDir)) {
        try {
            Remove-Item $tempDir -Recurse -Force -ErrorAction SilentlyContinue
            Write-Host "🧹 Cleaned up temp directory" -ForegroundColor Gray
        } catch {
            Write-Host "⚠️ Could not clean up temp directory: $tempDir" -ForegroundColor Yellow
        }
    }
}

Write-Host ""
Write-Host "Press Enter to exit..."
Read-Host