$ErrorActionPreference = 'Stop'
$root = 'C:\Users\SIGMA\AppData\Local\Temp\opencode\android-build'
$sdk = Join-Path $root 'sdk'
New-Item -ItemType Directory -Force $root, $sdk | Out-Null

function Download-And-Extract($url, $zipPath, $dest) {
  if (!(Test-Path $zipPath)) {
    Write-Host "Downloading $url"
    Invoke-WebRequest -Uri $url -OutFile $zipPath -UseBasicParsing
  }
  if (!(Test-Path $dest)) {
    Write-Host "Extracting $zipPath to $dest"
    Expand-Archive -Path $zipPath -DestinationPath $dest -Force
  }
}

$cmdUrl = 'https://dl.google.com/android/repository/commandlinetools-win-13114758_latest.zip'
Download-And-Extract $cmdUrl (Join-Path $root 'cmdline-tools.zip') (Join-Path $root 'cmd-extract')
$cmdLatest = Join-Path $sdk 'cmdline-tools\latest'
if (!(Test-Path $cmdLatest)) {
  New-Item -ItemType Directory -Force (Split-Path $cmdLatest) | Out-Null
  Move-Item (Join-Path $root 'cmd-extract\cmdline-tools') $cmdLatest
}

$env:JAVA_HOME = 'C:\Users\SIGMA\AppData\Local\Temp\opencode\android-tools\jdk-extract\jdk-21.0.13.1+2'
$env:ANDROID_HOME = $sdk
$env:ANDROID_SDK_ROOT = $sdk
$env:PATH = "$env:JAVA_HOME\bin;$sdk\cmdline-tools\latest\bin;$env:PATH"

Write-Host 'Accepting SDK licenses'
cmd /c "for /L %i in (1,1,30) do @echo y" | & (Join-Path $cmdLatest 'bin\sdkmanager.bat') --sdk_root="$sdk" --licenses 2>&1 | Out-Null

Write-Host 'Installing SDK platforms and build-tools'
& (Join-Path $cmdLatest 'bin\sdkmanager.bat') --sdk_root="$sdk" 'platform-tools' 'platforms;android-36' 'build-tools;36.0.0' 2>&1 | Select-Object -Last 20

$gradleZip = Join-Path $root 'gradle-9.8.2-bin.zip'
Download-And-Extract 'https://services.gradle.org/distributions/gradle-9.8.2-bin.zip' $gradleZip $root
Write-Host "DONE: $sdk, gradle at $(Join-Path $root 'gradle-9.8.2\bin\gradle.bat')"
