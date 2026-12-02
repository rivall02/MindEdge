param(
    [Parameter(Mandatory = $true)] [string] $SourceDirectory,
    [switch] $Repair
)

$ErrorActionPreference = 'Stop'
$source = (Resolve-Path -LiteralPath $SourceDirectory).Path
$executable = Join-Path $source 'MindEdge.Connector.exe'
if (-not (Test-Path -LiteralPath $executable)) { throw 'Release is missing MindEdge.Connector.exe.' }
if ((Get-AuthenticodeSignature -LiteralPath $executable).Status -ne 'Valid') { throw 'Connector executable must have a valid trusted Authenticode signature.' }
$manifestPath = Join-Path (Split-Path $source -Parent) 'release-manifest.json'
if (-not (Test-Path -LiteralPath $manifestPath)) { throw 'Signed release manifest is missing.' }
$manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
if ($manifest.thumbprint -ne (Get-AuthenticodeSignature -LiteralPath $executable).SignerCertificate.Thumbprint) { throw 'Release publisher does not match the signed executable.' }
$version = [Diagnostics.FileVersionInfo]::GetVersionInfo($executable).ProductVersion
if (-not $version) { throw 'Could not determine signed connector version.' }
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
Write-Output "Installed signed MindEdge Connector $version for $env:USERNAME. Existing data and DPAPI keys were preserved."
