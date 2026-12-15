param([switch]$Offline)
$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$signDir = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'MidwayPocket/signing'
$store = Join-Path $signDir 'pocket.p12'
$credentialPath = Join-Path $signDir 'password.dpapi'
$keytool = Join-Path $env:JAVA_HOME 'bin/keytool.exe'
$buildTools = Join-Path $env:ANDROID_HOME 'build-tools/35.0.0'
$signer = Join-Path $buildTools 'apksigner.bat'
Push-Location $project
try {
    $flags = @(':app:assembleRelease', '--console=plain')
    if ($Offline) { $flags += '--offline' }
    & .\gradlew.bat @flags
    if ($LASTEXITCODE) { throw 'Gradle build failed.' }
    New-Item -ItemType Directory -Force -Path $signDir, 'output' | Out-Null
    if (!(Test-Path -LiteralPath $credentialPath)) {
        if (Test-Path -LiteralPath $store) { throw 'Signing credential is missing.' }
        $bytes = [byte[]]::new(32)
        $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
        try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
        $secret = ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force
        $secret | ConvertFrom-SecureString | Set-Content -LiteralPath $credentialPath
    }
    $secret = Get-Content -LiteralPath $credentialPath | ConvertTo-SecureString
    $env:MIDWAY_SIGN_PASS = [Net.NetworkCredential]::new('', $secret).Password
    if (!(Test-Path -LiteralPath $store)) {
        & $keytool -genkeypair -storetype PKCS12 -keystore $store -storepass:env MIDWAY_SIGN_PASS -alias midway -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Midway Pocket Personal'
        if ($LASTEXITCODE) { throw 'Could not create personal signing key.' }
    }
    $metadata = Get-Content -Raw 'app/build/outputs/apk/release/output-metadata.json' | ConvertFrom-Json
    $apk = Join-Path $project "output/MidwayGuidebook-$($metadata.elements[0].versionName).apk"
    & $signer sign --ks $store --ks-key-alias midway --ks-pass env:MIDWAY_SIGN_PASS --v1-signer-name MIDWAY --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --v4-signing-enabled false --out $apk 'app/build/outputs/apk/release/app-release-unsigned.apk'
    if ($LASTEXITCODE) { throw 'APK signing failed.' }
    $report = & $signer verify --verbose --print-certs --min-sdk-version 21 $apk
    if ($LASTEXITCODE) { throw 'APK signature verification failed.' }
    $report | Write-Output
    foreach ($scheme in 1,2,3) {
        if (!($report -match "^Verified using v$scheme scheme .*: true$")) { throw "Missing signature v$scheme." }
    }
    & (Join-Path $buildTools 'zipalign.exe') -c -P 16 4 $apk
    if ($LASTEXITCODE) { throw 'APK is misaligned.' }
    $digest = (Get-FileHash -Algorithm SHA256 -LiteralPath $apk).Hash.ToLowerInvariant()
    "$digest  $(Split-Path $apk -Leaf)" | Set-Content -Encoding ascii -LiteralPath "$apk.sha256"
    Get-Item -LiteralPath $apk | Select-Object FullName,Length
} finally {
    Remove-Item Env:MIDWAY_SIGN_PASS -ErrorAction SilentlyContinue
    Pop-Location
}
