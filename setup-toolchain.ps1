$ErrorActionPreference = 'Stop'

$ProjectRoot = $PSScriptRoot
$ToolingRoot = Join-Path $ProjectRoot '.tooling'
$SdkRoot = Join-Path $ToolingRoot 'android-sdk'
$GradleVersion = '8.9'
$GradleRoot = Join-Path $ToolingRoot "gradle-$GradleVersion"
$Downloads = Join-Path $ToolingRoot 'downloads'

New-Item -ItemType Directory -Force -Path $ToolingRoot, $SdkRoot, $Downloads | Out-Null

if (-not (Test-Path (Join-Path $GradleRoot 'bin\gradle.bat'))) {
    $GradleZip = Join-Path $Downloads "gradle-$GradleVersion-bin.zip"
    if (-not (Test-Path $GradleZip)) {
        Invoke-WebRequest -UseBasicParsing -Uri "https://services.gradle.org/distributions/gradle-$GradleVersion-bin.zip" -OutFile $GradleZip
    }
    & "$env:SystemRoot\System32\tar.exe" -xf $GradleZip -C $ToolingRoot
    if ($LASTEXITCODE -ne 0) { throw 'Could not extract Gradle.' }
}

$SdkManager = Join-Path $SdkRoot 'cmdline-tools\latest\bin\sdkmanager.bat'
if (-not (Test-Path $SdkManager)) {
    $CommandToolsZip = Join-Path $Downloads 'commandlinetools-win-latest.zip'
    $CommandToolsExtract = Join-Path $ToolingRoot 'cmdline-tools-extract'
    if (-not (Test-Path $CommandToolsZip)) {
        Invoke-WebRequest -UseBasicParsing -Uri 'https://dl.google.com/android/repository/commandlinetools-win-16111833_latest.zip' -OutFile $CommandToolsZip
    }
    New-Item -ItemType Directory -Force -Path (Join-Path $SdkRoot 'cmdline-tools') | Out-Null
    New-Item -ItemType Directory -Force -Path $CommandToolsExtract | Out-Null
    & "$env:SystemRoot\System32\tar.exe" -xf $CommandToolsZip -C $CommandToolsExtract
    if ($LASTEXITCODE -ne 0) { throw 'Could not extract Android command-line tools.' }
    Move-Item -LiteralPath (Join-Path $CommandToolsExtract 'cmdline-tools') -Destination (Join-Path $SdkRoot 'cmdline-tools\latest')
}

$env:ANDROID_HOME = $SdkRoot
$env:ANDROID_SDK_ROOT = $SdkRoot

1..50 | ForEach-Object { 'y' } | & $SdkManager --sdk_root=$SdkRoot --licenses | Out-Null
& $SdkManager --sdk_root=$SdkRoot 'platform-tools' 'platforms/android-35' 'build-tools/35.0.0'

Write-Output "Android toolchain ready at $ToolingRoot"
