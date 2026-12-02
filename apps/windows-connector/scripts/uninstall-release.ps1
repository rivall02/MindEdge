param(
    [string] $ConnectorExe,
    [switch] $KeepTrust,
    [switch] $RemoveVersions,
    [switch] $DeleteState,
    [string] $StateDirectory = (Join-Path $env:LOCALAPPDATA 'MindEdge\Connector')
)

$ErrorActionPreference = 'Stop'
if (-not $KeepTrust -and [string]::IsNullOrWhiteSpace($ConnectorExe)) {
    throw 'Provide -ConnectorExe to revoke paired trust, or pass -KeepTrust explicitly.'
}
if (-not $KeepTrust) {
    $resolvedExe = (Resolve-Path -LiteralPath $ConnectorExe).Path
    $env:MINDEDGE_STATE_DIR = $StateDirectory
    & $resolvedExe disable
    if ($LASTEXITCODE -ne 0) { throw 'Connector trust revocation failed; uninstall stopped so it can be retried.' }
}

if (Get-ScheduledTask -TaskName 'MindEdge Connector' -ErrorAction SilentlyContinue) {
    Stop-ScheduledTask -TaskName 'MindEdge Connector' -ErrorAction SilentlyContinue
    Unregister-ScheduledTask -TaskName 'MindEdge Connector' -Confirm:$false
}

$installRoot = [IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA 'Programs\MindEdge\Connector'))
$expectedParent = [IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA 'Programs\MindEdge'))
if ($RemoveVersions) {
    if ([IO.Path]::GetDirectoryName($installRoot) -ne $expectedParent) { throw 'Resolved install root is outside the expected per-user directory.' }
    if (Test-Path -LiteralPath $installRoot) { Remove-Item -LiteralPath $installRoot -Recurse -Force }
}
if ($DeleteState) {
    $resolvedState = [IO.Path]::GetFullPath($StateDirectory)
    $expectedState = [IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA 'MindEdge\Connector'))
    if ($resolvedState -ne $expectedState) { throw 'State deletion is limited to the default per-user connector directory.' }
    if (Test-Path -LiteralPath $resolvedState) { Remove-Item -LiteralPath $resolvedState -Recurse -Force }
}

Write-Output "MindEdge Connector startup was removed. Versions removed: $RemoveVersions. Local state removed: $DeleteState. Trust preserved: $KeepTrust."
