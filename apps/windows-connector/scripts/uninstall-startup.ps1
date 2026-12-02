$ErrorActionPreference = 'Stop'
if (Get-ScheduledTask -TaskName 'MindEdge Connector' -ErrorAction SilentlyContinue) {
    Unregister-ScheduledTask -TaskName 'MindEdge Connector' -Confirm:$false
    Write-Output 'MindEdge Connector startup task removed. Local data was preserved. To revoke local trust, run disable-connector.ps1 before uninstalling.'
} else {
    Write-Output 'MindEdge Connector startup task is not installed.'
}
