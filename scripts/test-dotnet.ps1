$ErrorActionPreference = 'Stop'

$repositoryRoot = Split-Path -Parent $PSScriptRoot
$localDotnet = Join-Path $repositoryRoot '.dotnet\dotnet.exe'
$dotnet = if (Test-Path -LiteralPath $localDotnet) { $localDotnet } else { 'dotnet' }

$env:DOTNET_CLI_HOME = Join-Path $repositoryRoot '.dotnet-home'
$env:DOTNET_NOLOGO = '1'
$env:DOTNET_SKIP_FIRST_TIME_EXPERIENCE = '1'

& $dotnet run --project (Join-Path $repositoryRoot 'packages\contracts\dotnet\MindEdge.Contracts.Validator\MindEdge.Contracts.Validator.csproj') @args
exit $LASTEXITCODE
