$ErrorActionPreference = 'Stop'

$Root = Split-Path -Parent $PSScriptRoot
$Out = Join-Path $Root 'public\spd'
$Index = Join-Path $Out 'index.html'
$Bridge = Join-Path $Out 'quantum-charge-bridge.js'
$BridgeSrc = Join-Path $Root 'scripts\spd\quantum-charge-bridge.js'

if (-not (Test-Path $Index)) {
    Write-Host '[ensure-spd] public/spd/index.html tidak ada — menjalankan build:spd (butuh JDK 17+, ~1-3 menit)...'
    & (Join-Path $PSScriptRoot 'build-spd.ps1')
    exit $LASTEXITCODE
}

if (-not (Test-Path $BridgeSrc)) {
    Write-Error "[ensure-spd] Missing $BridgeSrc"
    exit 1
}

if (-not (Test-Path $Bridge)) {
    New-Item -ItemType Directory -Path $Out -Force | Out-Null
    Copy-Item -Path $BridgeSrc -Destination $Bridge -Force
    Write-Host '[ensure-spd] Copied quantum-charge-bridge.js'
}

Write-Host '[ensure-spd] SPD bundle OK — jalankan npm run dev lalu buka Dungeon Gate.'
