param(
    [ValidateSet('Debug', 'Release')]
    [string]$Configuration = 'Debug'
)

$ErrorActionPreference = 'Stop'

$ProjectRoot = $PSScriptRoot
$SdkRoot = Join-Path $ProjectRoot '.tooling\android-sdk'
$Gradle = Join-Path $ProjectRoot '.tooling\gradle-8.9\bin\gradle.bat'

if (-not (Test-Path $Gradle)) {
    throw 'Run setup-toolchain.ps1 first.'
}

$env:ANDROID_HOME = $SdkRoot
$env:ANDROID_SDK_ROOT = $SdkRoot

Push-Location $ProjectRoot
try {
    $Variant = $Configuration.ToLowerInvariant()
    $VariantTitle = $Configuration
    & $Gradle --no-daemon clean "lint$VariantTitle" "test${VariantTitle}UnitTest" "assemble$VariantTitle"
    if ($LASTEXITCODE -ne 0) {
        throw "Gradle failed with exit code $LASTEXITCODE."
    }
}
finally {
    Pop-Location
}

$ApkDirectory = Join-Path $ProjectRoot "app\build\outputs\apk\$Variant"
$Apk = Get-ChildItem -Path $ApkDirectory -Filter '*.apk' -File |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1
if ($null -eq $Apk) {
    throw 'The APK was not produced.'
}

Write-Output "APK=$($Apk.FullName)"
