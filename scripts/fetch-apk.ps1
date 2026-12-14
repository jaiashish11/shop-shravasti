$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$targetDir = Join-Path $root 'public\apk'
$target = Join-Path $targetDir 'shop-shravasti.apk'

New-Item -ItemType Directory -Force -Path $targetDir | Out-Null

& git -C $root fetch origin apk-build --quiet
if ($LASTEXITCODE -ne 0) {
  throw 'Could not fetch the apk-build branch from GitHub.'
}

& git -C $root show-ref --verify --quiet refs/remotes/origin/apk-build
if ($LASTEXITCODE -ne 0) {
  throw 'The apk-build branch does not exist yet. Wait for the Android APK workflow to finish.'
}

$escapedRoot = $root -replace '"', '\"'
$escapedTarget = $target -replace '"', '\"'
& cmd /c "git -C `"$escapedRoot`" show origin/apk-build:shop-shravasti.apk > `"$escapedTarget`""
if ($LASTEXITCODE -ne 0) {
  throw 'Could not extract the APK from the apk-build branch.'
}

$bytes = [System.IO.File]::ReadAllBytes($target)
if ($bytes.Length -lt 1000 -or $bytes[0] -ne 0x50 -or $bytes[1] -ne 0x4b) {
  throw 'The downloaded file is not a valid APK (ZIP) file.'
}

"APK ready: $target ($($bytes.Length) bytes)"
