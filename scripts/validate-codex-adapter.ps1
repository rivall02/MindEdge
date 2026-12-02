param([int] $TimeoutSeconds = 120)

$ErrorActionPreference = 'Stop'
$repositoryRoot = Split-Path -Parent $PSScriptRoot
$codex = Get-Command codex -ErrorAction Stop
& (Join-Path $PSScriptRoot 'validate-codex-cli.ps1') -TimeoutSeconds $TimeoutSeconds
if ($LASTEXITCODE -ne 0) { throw 'Codex structured-instruction probe failed.' }

$localDotnet = Join-Path $repositoryRoot '.dotnet\dotnet.exe'
$dotnet = if (Test-Path -LiteralPath $localDotnet) { $localDotnet } else { 'dotnet' }
$env:DOTNET_CLI_HOME = Join-Path $repositoryRoot '.dotnet-home'
$env:DOTNET_NOLOGO = '1'
$env:DOTNET_SKIP_FIRST_TIME_EXPERIENCE = '1'
& $dotnet run --project (Join-Path $repositoryRoot 'apps\windows-connector\tests\MindEdge.Connector.CodexValidation\MindEdge.Connector.CodexValidation.csproj') -- $codex.Source
if ($LASTEXITCODE -ne 0) { throw 'Codex Windows lifecycle probe failed.' }
