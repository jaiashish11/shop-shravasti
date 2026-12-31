$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$androidDir = Join-Path $project 'android'
$root = 'C:\Users\SIGMA\AppData\Local\Temp\opencode\android-build'
$sdk = Join-Path $root 'sdk'
$jdk = 'C:\Users\SIGMA\AppData\Local\Temp\opencode\android-tools\jdk-extract\jdk-21.0.13.1+2'
$keystore = 'C:\Users\SIGMA\AppData\Local\Temp\opencode\android-tools\debug.keystore'
$storepass = 'android'
$alias = 'androiddebugkey'
$tools = Join-Path $sdk 'build-tools\36.0.0'

$env:JAVA_HOME = $jdk
$env:ANDROID_HOME = $sdk
$env:ANDROID_SDK_ROOT = $sdk
$env:PATH = "$jdk\bin;$sdk\platform-tools;$tools;$env:PATH"

Push-Location $androidDir
try {
  & (Join-Path $root 'gradle-9.8.2\bin\gradle.bat') assembleRelease --no-daemon --console=plain
  if ($LASTEXITCODE -ne 0) { throw "Gradle build failed ($LASTEXITCODE)" }
} finally {
  Pop-Location
}

$unsigned = Join-Path $androidDir 'app\build\outputs\apk\release\app-release-unsigned.apk'
$aligned = Join-Path $androidDir 'app\build\outputs\apk\release\app-release-aligned.apk'
$signed = Join-Path $androidDir 'app\build\outputs\apk\release\app-release-signed.apk'

& (Join-Path $tools 'zipalign.exe') -f -p 4 $unsigned $aligned
if ($LASTEXITCODE -ne 0) { throw 'zipalign failed' }

& (Join-Path $tools 'apksigner.bat') sign --ks $keystore --ks-key-alias $alias --ks-pass "pass:$storepass" --key-pass "pass:$storepass" --v2-signing-enabled true --v3-signing-enabled true --out $signed $aligned
if ($LASTEXITCODE -ne 0) { throw 'apksigner failed' }

& (Join-Path $tools 'apksigner.bat') verify --verbose --print-certs $signed | Select-Object -First 12

Copy-Item $signed (Join-Path $project 'public\apk\shop-shravasti.bin') -Force
Copy-Item $signed (Join-Path $project 'apk-release\shop-shravasti.apk') -Force
Write-Host "APK ready: $((Get-Item $signed).Length) bytes"
