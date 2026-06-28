$ErrorActionPreference = 'Stop'

function Find-JavaHome {
    if ($env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME 'bin\java.exe'))) {
        return $env:JAVA_HOME
    }

    $candidates = @(
        'C:\Program Files\Eclipse Adoptium\jdk-*',
        'C:\Program Files\Java\jdk-*',
        'C:\Program Files\Microsoft\jdk-*',
        'C:\Program Files\Amazon Corretto\jdk*'
    )

    foreach ($pattern in $candidates) {
        $match = Get-ChildItem -Path $pattern -Directory -ErrorAction SilentlyContinue |
            Sort-Object Name -Descending |
            Select-Object -First 1
        if ($match -and (Test-Path (Join-Path $match.FullName 'bin\java.exe'))) {
            return $match.FullName
        }
    }

    $javaCmd = Get-Command java -ErrorAction SilentlyContinue
    if ($javaCmd) {
        return (Split-Path (Split-Path $javaCmd.Source -Parent) -Parent)
    }

    return $null
}

$JavaHome = Find-JavaHome
if (-not $JavaHome) {
    Write-Error '[build-spd] Java JDK 17+ not found. Install from https://adoptium.net/ or set JAVA_HOME.'
    exit 1
}

$env:JAVA_HOME = $JavaHome
$env:Path = "$JavaHome\bin;" + $env:Path

$Root = Split-Path -Parent $PSScriptRoot
$Vendor = Join-Path $Root 'vendor\shattered-pixel-dungeon'
$Out = Join-Path $Root 'public\spd'
$Build = Join-Path $Vendor 'web\build\release\webapp'

$javaVersion = (cmd /c "`"$JavaHome\bin\java.exe`" -version 2>&1") | Out-String
Write-Host "[build-spd] JAVA_HOME=$JavaHome"
Write-Host "[build-spd] $($javaVersion.Trim().Split([Environment]::NewLine)[0])"

Write-Host '[build-spd] Compiling TeaVM web bundle (first run may take several minutes)...'
Push-Location $Vendor
try {
    & .\gradlew.bat ':web:buildWebReleaseBundle' --no-daemon
    if ($LASTEXITCODE -ne 0) {
        throw "Gradle exited with code $LASTEXITCODE"
    }
}
finally {
    Pop-Location
}

$indexPath = Join-Path $Build 'index.html'
if (-not (Test-Path $indexPath)) {
    Write-Error "[build-spd] Expected bundle at $Build"
    exit 1
}

Copy-Item -Path (Join-Path $Root 'public\quantum-charge-title-banner.png') -Destination (Join-Path $Vendor 'core\src\main\assets\interfaces\quantum_charge_title.png') -Force -ErrorAction SilentlyContinue

Write-Host '[build-spd] Copying to public\spd ...'
if (Test-Path $Out) {
    Remove-Item -Recurse -Force $Out
}
New-Item -ItemType Directory -Path $Out -Force | Out-Null
Copy-Item -Path (Join-Path $Build '*') -Destination $Out -Recurse -Force

$BridgeSrc = Join-Path $Root 'scripts\spd\quantum-charge-bridge.js'
if (Test-Path $BridgeSrc) {
    Copy-Item -Path $BridgeSrc -Destination (Join-Path $Out 'quantum-charge-bridge.js') -Force
    Write-Host '[build-spd] Copied quantum-charge-bridge.js'
}

Write-Host '[build-spd] Done. Run: npm run dev'
