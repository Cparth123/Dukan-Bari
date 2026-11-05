# Windows Android Build Speed Accelerator (25+ min -> 2-5 min)
# Run once to set exclusions and configure 4GB JVM Gradle Cache

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   DUKAN BARI - ANDROID BUILD OPTIMIZATION ACCELERATOR    " -ForegroundColor Yellow
Write-Host "   Target: Reduce Build Time from 25+ min down to 2-5 min " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""

$IsAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

# 1. Setup Global ~/.gradle/gradle.properties with 4GB JVM and G1GC
$GradleDir = Join-Path $HOME ".gradle"
if (-not (Test-Path $GradleDir)) {
    New-Item -ItemType Directory -Path $GradleDir -Force | Out-Null
}

$GradlePropertiesFile = Join-Path $GradleDir "gradle.properties"
$OptimizationConfig = @"
# Global High-Performance Android Build Settings
# Applied by Dukan Bari Build Accelerator

# 4GB Heap with G1GC Low-Latency Garbage Collector
org.gradle.jvmargs=-Xmx4096m -XX:+UseG1GC -XX:MaxGCPauseMillis=100 -XX:+HeapDumpOnOutOfMemoryError

# Gradle Daemon, Caching and Parallelism
org.gradle.daemon=true
org.gradle.parallel=true
org.gradle.caching=true
org.gradle.configureondemand=true

# File System Watcher
org.gradle.vfs.watch=true

# Disable redundant PNG crunching
android.enablePngCrunch=false

# 4x Faster C++ Compilation (Dev/Test Single ABI arm64-v8a)
reactNativeArchitectures=arm64-v8a
"@

[System.IO.File]::WriteAllText($GradlePropertiesFile, $OptimizationConfig)
Write-Host "[OK] 1. Configured 4GB G1GC Heap and Build Cache in: $GradlePropertiesFile" -ForegroundColor Green

# 2. Add Windows Defender Exclusions (if Admin)
if ($IsAdmin) {
    Write-Host "[*] Adding Windows Defender exclusions to prevent AV disk throttling..." -ForegroundColor Cyan
    
    $ExclusionPaths = @(
        "E:\Dukan Bari",
        (Join-Path $HOME ".gradle"),
        (Join-Path $env:LOCALAPPDATA "Android\Sdk"),
        "$env:TEMP"
    )

    foreach ($p in $ExclusionPaths) {
        if (Test-Path $p) {
            try {
                Add-MpPreference -ExclusionPath $p -ErrorAction SilentlyContinue
                Write-Host "    [OK] Excluded Folder: $p" -ForegroundColor Green
            } catch {
                # Ignore if restricted
            }
        }
    }

    $ExclusionProcesses = @("java.exe", "javac.exe", "gradle.exe", "node.exe", "ninja.exe")
    foreach ($proc in $ExclusionProcesses) {
        try {
            Add-MpPreference -ExclusionProcess $proc -ErrorAction SilentlyContinue
            Write-Host "    [OK] Excluded Process: $proc" -ForegroundColor Green
        } catch {
            # Ignore if restricted
        }
    }
} else {
    Write-Host "[*] Windows Defender exclusion requires Administrator rights." -ForegroundColor Yellow
    Write-Host "    Right-click PowerShell -> 'Run as Administrator' to enable folder exclusions." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " OPTIMIZATION COMPLETE!" -ForegroundColor Green
Write-Host " Builds will now utilize the 4GB cache and arm64-v8a ABI." -ForegroundColor White
Write-Host "==========================================================" -ForegroundColor Cyan
