$ErrorActionPreference = 'Stop'

$repositoryRoot = Split-Path -Parent $PSScriptRoot
$localDotnet = Join-Path $repositoryRoot '.dotnet\dotnet.exe'
$dotnet = if (Test-Path -LiteralPath $localDotnet) { $localDotnet } else { 'dotnet' }

$env:DOTNET_CLI_HOME = Join-Path $repositoryRoot '.dotnet-home'
$env:DOTNET_NOLOGO = '1'
$env:DOTNET_SKIP_FIRST_TIME_EXPERIENCE = '1'

$projects = @(
    'apps\windows-connector\src\MindEdge.Connector.Core\MindEdge.Connector.Core.csproj',
    'apps\windows-connector\src\MindEdge.Connector\MindEdge.Connector.csproj',
    'apps\windows-connector\tests\MindEdge.Connector.BoundaryValidation\MindEdge.Connector.BoundaryValidation.csproj',
    'apps\windows-connector\tests\MindEdge.Connector.CodexValidation\MindEdge.Connector.CodexValidation.csproj',
    'apps\windows-connector\tests\MindEdge.Connector.TestAgent\MindEdge.Connector.TestAgent.csproj',
    'packages\contracts\dotnet\MindEdge.Contracts.Validator\MindEdge.Contracts.Validator.csproj'
)

foreach ($project in $projects) {
    & $dotnet build (Join-Path $repositoryRoot $project) @args
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

exit 0
