$ErrorActionPreference = 'Stop'
if (Get-ScheduledTask -TaskName 'MindEdge Connector' -ErrorAction SilentlyContinue) {
    Unregister-ScheduledTask -TaskName 'MindEdge Connector' -Confirm:$false
    Write-Output 'MindEdge Connector startup task removed. Local state and paired keys were not deleted.'
} else {
    Write-Output 'MindEdge Connector startup task is not installed.'
}
