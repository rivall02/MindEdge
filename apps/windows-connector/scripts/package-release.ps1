param(
    [Parameter(Mandatory = $true)] [string] $Version,
    [Parameter(Mandatory = $true)] [string] $CertificateThumbprint
)

$ErrorActionPreference = 'Stop'
$certificate = Get-ChildItem "Cert:\CurrentUser\My\$CertificateThumbprint" -ErrorAction Stop
if (-not $certificate.HasPrivateKey) { throw 'Signing certificate must include an accessible private key.' }
$output = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\artifacts\$Version"))
if (Test-Path -LiteralPath $output) { throw "Artifact directory already exists: $output" }
$publish = Join-Path $output 'payload'
New-Item -ItemType Directory -Path $publish -Force | Out-Null
try {
    dotnet publish (Join-Path $PSScriptRoot '..\src\MindEdge.Connector\MindEdge.Connector.csproj') -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:Version=$Version -o $publish
    if ($LASTEXITCODE -ne 0) { throw 'dotnet publish failed.' }
    $exe = Join-Path $publish 'MindEdge.Connector.exe'
    if (-not (Test-Path -LiteralPath $exe)) { throw 'Published connector executable was not found.' }
    Set-AuthenticodeSignature -FilePath $exe -Certificate $certificate -TimestampServer 'http://timestamp.digicert.com' | Out-Null
    if ((Get-AuthenticodeSignature -FilePath $exe).Status -ne 'Valid') { throw 'Published executable signature did not validate.' }
    foreach ($scriptName in @('install-release.ps1', 'disable-connector.ps1', 'uninstall-release.ps1')) {
        Copy-Item (Join-Path $PSScriptRoot $scriptName) $output
    }
    $escapeData = { param([string] $Value) $Value.Replace("'", "''") }
    $manifestPath = Join-Path $output 'release-manifest.psd1'
    $payloadHash = (Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash
    @"
@{
    Version = '$(& $escapeData $Version)'
    Publisher = '$(& $escapeData $certificate.GetNameInfo('SimpleName', $false))'
    Thumbprint = '$($certificate.Thumbprint)'
    Architecture = 'win-x64'
    SignedAt = '$((Get-Date).ToUniversalTime().ToString('o'))'
    PayloadSha256 = '$payloadHash'
}
"@ | Set-Content -LiteralPath $manifestPath -Encoding utf8
    Get-ChildItem $output -File | Where-Object { $_.Extension -in @('.ps1', '.psd1') } | ForEach-Object {
        Set-AuthenticodeSignature -FilePath $_.FullName -Certificate $certificate -TimestampServer 'http://timestamp.digicert.com' | Out-Null
        if ((Get-AuthenticodeSignature -FilePath $_.FullName).Status -ne 'Valid') { throw "Signature validation failed: $($_.Name)" }
    }
} catch {
    Remove-Item -LiteralPath $output -Recurse -Force -ErrorAction SilentlyContinue
    throw
}
Write-Output "Signed release prepared at $output. The publisher certificate must be trusted on target devices."
