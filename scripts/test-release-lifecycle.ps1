$ErrorActionPreference = 'Stop'
$repositoryRoot = Split-Path -Parent $PSScriptRoot
$connectorScripts = Join-Path $repositoryRoot 'apps\windows-connector\scripts'

foreach ($scriptName in @('package-release.ps1', 'install-release.ps1', 'disable-connector.ps1', 'uninstall-release.ps1')) {
    $tokens = $null
    $parseErrors = $null
    [void][System.Management.Automation.Language.Parser]::ParseFile(
        (Join-Path $connectorScripts $scriptName), [ref]$tokens, [ref]$parseErrors)
    if ($parseErrors.Count -ne 0) { throw "$scriptName has PowerShell parse errors." }
}
Write-Output 'PASS: release lifecycle scripts parse successfully'

$testRoot = Join-Path ([IO.Path]::GetTempPath()) ('mindedge-release-validation-' + [Guid]::NewGuid().ToString('N'))
$payload = Join-Path $testRoot 'payload'
New-Item -ItemType Directory -Path $payload -Force | Out-Null
try {
    [IO.File]::WriteAllBytes((Join-Path $payload 'MindEdge.Connector.exe'), [byte[]](1, 2, 3, 4))
    try {
        & (Join-Path $connectorScripts 'install-release.ps1') -SourceDirectory $payload
        throw 'Unsigned release unexpectedly reached installation.'
    } catch {
        if ($_.Exception.Message -notmatch 'valid trusted Authenticode signature') { throw }
    }
    Write-Output 'PASS: unsigned release is rejected before installation'

    try {
        & (Join-Path $connectorScripts 'uninstall-release.ps1')
        throw 'Uninstall unexpectedly proceeded without a trust decision.'
    } catch {
        if ($_.Exception.Message -notmatch 'Provide -ConnectorExe.*-KeepTrust') { throw }
    }
    Write-Output 'PASS: uninstall requires revocation or explicit trust preservation'
}
finally {
    $resolvedTemp = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\') + '\'
    $resolvedTest = [IO.Path]::GetFullPath($testRoot)
    if ($resolvedTest.StartsWith($resolvedTemp, [StringComparison]::OrdinalIgnoreCase) -and
        (Split-Path -Leaf $resolvedTest) -match '^mindedge-release-validation-[0-9a-f]{32}$') {
        Remove-Item -LiteralPath $resolvedTest -Recurse -Force -ErrorAction SilentlyContinue
    }
}
