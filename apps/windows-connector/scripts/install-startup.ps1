param(
    [Parameter(Mandatory = $true)]
    [string]$ConnectorExe
)

$ErrorActionPreference = 'Stop'
$resolvedExe = (Resolve-Path -LiteralPath $ConnectorExe).Path
if ([IO.Path]::GetExtension($resolvedExe) -ne '.exe') { throw 'ConnectorExe must point to MindEdge.Connector.exe.' }

$action = New-ScheduledTaskAction -Execute $resolvedExe -Argument 'run' -WorkingDirectory ([IO.Path]::GetDirectoryName($resolvedExe))
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName 'MindEdge Connector' -Description 'Runs the user-scoped MindEdge encrypted connector after sign-in.' -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Force | Out-Null
Write-Output 'MindEdge Connector startup task installed for the current Windows user.'
