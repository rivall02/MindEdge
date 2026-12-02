param(
    [Parameter(Mandatory = $true)] [string] $ConnectorExe,
    [string] $StateDirectory = (Join-Path $env:LOCALAPPDATA 'MindEdge\Connector')
)
$ErrorActionPreference = 'Stop'
if (Get-ScheduledTask -TaskName 'MindEdge Connector' -ErrorAction SilentlyContinue) {
    Stop-ScheduledTask -TaskName 'MindEdge Connector' -ErrorAction SilentlyContinue
    Disable-ScheduledTask -TaskName 'MindEdge Connector' | Out-Null
}
$exe = (Resolve-Path -LiteralPath $ConnectorExe).Path
$env:MINDEDGE_STATE_DIR = $StateDirectory
& $exe disable
if ($LASTEXITCODE -ne 0) { throw 'Connector failed to revoke local pairing credentials.' }
Write-Output 'Connector disabled. Local DPAPI pairing/recovery keys were removed; relay-side account access may still exist until revoked or re-paired.'
