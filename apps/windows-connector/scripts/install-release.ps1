param(
    [Parameter(Mandatory = $true)] [string] $SourceDirectory,
    [switch] $Repair
)

$ErrorActionPreference = 'Stop'
$source = (Resolve-Path -LiteralPath $SourceDirectory).Path
$executable = Join-Path $source 'MindEdge.Connector.exe'
if (-not (Test-Path -LiteralPath $executable)) { throw 'Release is missing MindEdge.Connector.exe.' }
if ((Get-AuthenticodeSignature -LiteralPath $executable).Status -ne 'Valid') { throw 'Connector executable must have a valid trusted Authenticode signature.' }
$releaseRoot = Split-Path $source -Parent
$manifestPath = Join-Path $releaseRoot 'release-manifest.psd1'
if (-not (Test-Path -LiteralPath $manifestPath)) { throw 'Signed release manifest is missing.' }
$executableSignature = Get-AuthenticodeSignature -LiteralPath $executable
$manifestSignature = Get-AuthenticodeSignature -LiteralPath $manifestPath
if ($manifestSignature.Status -ne 'Valid') { throw 'Release manifest must have a valid trusted Authenticode signature.' }
$manifest = Import-PowerShellDataFile -LiteralPath $manifestPath
if ($manifest.Thumbprint -ne $executableSignature.SignerCertificate.Thumbprint -or
    $manifestSignature.SignerCertificate.Thumbprint -ne $executableSignature.SignerCertificate.Thumbprint) {
    throw 'Release manifest and executable must have the same trusted publisher.'
}
if ($manifest.PayloadSha256 -ne (Get-FileHash -LiteralPath $executable -Algorithm SHA256).Hash) {
    throw 'Release payload hash does not match the signed manifest.'
}
$version = [Diagnostics.FileVersionInfo]::GetVersionInfo($executable).ProductVersion
if (-not $version) { throw 'Could not determine signed connector version.' }
if ($manifest.Version -ne $version) { throw 'Release manifest version does not match the executable.' }
$lifecycleScripts = @{}
foreach ($scriptName in @('disable-connector.ps1', 'uninstall-release.ps1')) {
    $scriptPath = Join-Path $releaseRoot $scriptName
    $scriptSignature = if (Test-Path -LiteralPath $scriptPath) { Get-AuthenticodeSignature -LiteralPath $scriptPath } else { $null }
    if ($null -eq $scriptSignature -or $scriptSignature.Status -ne 'Valid' -or
        $scriptSignature.SignerCertificate.Thumbprint -ne $manifest.Thumbprint) {
        throw "Lifecycle tool is missing or has an invalid publisher signature: $scriptName"
    }
    $lifecycleScripts[$scriptName] = $scriptPath
}
$installRoot = Join-Path $env:LOCALAPPDATA 'Programs\MindEdge\Connector'
$versionDirectory = Join-Path $installRoot $version
$stage = Join-Path $installRoot ('.stage-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $stage -Force | Out-Null
try {
    Copy-Item -Path (Join-Path $source '*') -Destination $stage -Recurse -Force
    if ((Get-AuthenticodeSignature -LiteralPath (Join-Path $stage 'MindEdge.Connector.exe')).Status -ne 'Valid') { throw 'Staged executable signature validation failed.' }
    if (Test-Path -LiteralPath $versionDirectory) {
        if (-not $Repair) { throw "Version $version is already installed; pass -Repair to repair it." }
        Stop-ScheduledTask -TaskName 'MindEdge Connector' -ErrorAction SilentlyContinue
        Remove-Item -LiteralPath $versionDirectory -Recurse -Force
    }
    Move-Item -LiteralPath $stage -Destination $versionDirectory
} finally {
    if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force }
}
$action = New-ScheduledTaskAction -Execute (Join-Path $versionDirectory 'MindEdge.Connector.exe') -Argument 'run' -WorkingDirectory $versionDirectory
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName 'MindEdge Connector' -Description 'MindEdge encrypted connector (current user, least privilege).' -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Force | Out-Null
$toolsDirectory = Join-Path $installRoot 'tools'
New-Item -ItemType Directory -Path $toolsDirectory -Force | Out-Null
foreach ($scriptName in @('disable-connector.ps1', 'uninstall-release.ps1')) {
    Copy-Item -LiteralPath $lifecycleScripts[$scriptName] -Destination $toolsDirectory -Force
}
Write-Output "Installed signed MindEdge Connector $version for $env:USERNAME. Existing data and DPAPI keys were preserved."
