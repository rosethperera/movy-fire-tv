param(
    [Parameter(Mandatory = $true)]
    [string]$DeviceIp,

    [string]$ApkPath
)

$ErrorActionPreference = 'Stop'
$ProjectRoot = $PSScriptRoot
$Adb = Join-Path $ProjectRoot '.tooling\android-sdk\platform-tools\adb.exe'

if (-not (Test-Path $Adb)) {
    throw 'ADB is missing. Run setup-toolchain.ps1 first.'
}

if ([string]::IsNullOrWhiteSpace($ApkPath)) {
    $Apk = Get-ChildItem -Path (Join-Path $ProjectRoot 'app\build\outputs\apk') -Filter '*.apk' -File -Recurse |
        Sort-Object LastWriteTime -Descending |
        Select-Object -First 1
    if ($null -eq $Apk) {
        throw 'APK is missing. Run build.ps1 first.'
    }
    $ApkPath = $Apk.FullName
}

if (-not (Test-Path $ApkPath)) {
    throw 'APK is missing. Run build.ps1 first.'
}

& $Adb connect "${DeviceIp}:5555"
if ($LASTEXITCODE -ne 0) { throw 'Could not connect to the Fire TV.' }
& $Adb -s "${DeviceIp}:5555" install -r $ApkPath
if ($LASTEXITCODE -ne 0) { throw 'APK installation failed.' }
& $Adb -s "${DeviceIp}:5555" shell am start -n 'com.movy.firetv/.MainActivity'
if ($LASTEXITCODE -ne 0) { throw 'Movy was installed but could not be launched.' }
