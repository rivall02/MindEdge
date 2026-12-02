param(
    [int]$TimeoutSeconds = 120
)

$ErrorActionPreference = 'Stop'
if ($TimeoutSeconds -lt 10 -or $TimeoutSeconds -gt 300) { throw 'TimeoutSeconds must be between 10 and 300.' }
$codex = Get-Command codex -ErrorAction Stop
$version = (& $codex.Source --version | Select-Object -First 1).Trim()
if ($LASTEXITCODE -ne 0 -or $version -notmatch '^codex-cli\s+\S+$') { throw 'Codex CLI version could not be verified.' }

$probeRoot = Join-Path ([System.IO.Path]::GetTempPath()) ('mindedge-codex-probe-' + [guid]::NewGuid().ToString('N'))
$marker = 'MINDEDGE_' + [guid]::NewGuid().ToString('N').ToUpperInvariant()
try {
    [void](New-Item -ItemType Directory -Path $probeRoot -ErrorAction Stop)
    $start = [System.Diagnostics.ProcessStartInfo]::new()
    $start.FileName = $codex.Source
    $start.UseShellExecute = $false
    $start.CreateNoWindow = $true
    $start.RedirectStandardOutput = $true
    $start.RedirectStandardError = $true
    # These values are generated locally; double quotes cannot appear in a Windows path.
    $start.Arguments = 'exec --ephemeral --ignore-user-config --sandbox read-only --skip-git-repo-check --cd "' +
        $probeRoot + '" --json "Reply with exactly ' + $marker + '. Do not use tools or modify files."'
    $process = [System.Diagnostics.Process]::Start($start)
    if ($null -eq $process) { throw 'Codex CLI did not start.' }
    try {
        $stdout = $process.StandardOutput.ReadToEndAsync()
        $stderr = $process.StandardError.ReadToEndAsync()
        if (-not $process.WaitForExit($TimeoutSeconds * 1000)) {
            $process.Kill()
            throw 'Codex CLI probe exceeded its time limit.'
        }
        $lines = $stdout.GetAwaiter().GetResult()
        [void]$stderr.GetAwaiter().GetResult()
        if ($process.ExitCode -ne 0) { throw "Codex CLI probe exited with code $($process.ExitCode)." }
        if ($lines.Length -gt 2MB) { throw 'Codex CLI probe exceeded the maximum event size.' }
        $events = @($lines -split '\r?\n' | Where-Object { $_.Trim().Length -gt 0 } | ForEach-Object { $_ | ConvertFrom-Json -ErrorAction Stop })
        $types = @($events | ForEach-Object { $_.type })
        $threadIndex = [array]::IndexOf($types, 'thread.started')
        $turnIndex = [array]::IndexOf($types, 'turn.started')
        $completedIndex = [array]::IndexOf($types, 'turn.completed')
        if ($threadIndex -lt 0 -or $turnIndex -le $threadIndex -or $completedIndex -le $turnIndex -or
            $types -contains 'turn.failed') {
            throw 'Required Codex JSON lifecycle events were not observed.'
        }
        $messages = @($events | Where-Object { $_.type -eq 'item.completed' -and $_.item.type -eq 'agent_message' } |
            ForEach-Object { $_.item.text })
        if ($messages.Count -ne 1 -or $messages[0].Trim() -ne $marker) {
            throw 'The bounded ordinary instruction did not produce the expected answer.'
        }
        if ($events | Where-Object { $_.item.type -eq 'command_execution' }) {
            throw 'The no-tools probe unexpectedly executed a command.'
        }
        [pscustomobject]@{
            cli_version = $version
            instruction = 'verified_in_disposable_read_only_probe'
            json_lifecycle = 'verified'
            process_pause_resume = 'unverified'
            safe_stop = 'unverified'
            force_stop_fallback = 'unverified'
            project_evidence = 'unverified'
        } | ConvertTo-Json
    }
    finally { $process.Dispose() }
}
finally {
    $resolvedTemp = [System.IO.Path]::GetFullPath([System.IO.Path]::GetTempPath()).TrimEnd('\') + '\'
    $resolvedProbe = [System.IO.Path]::GetFullPath($probeRoot)
    if ($resolvedProbe.StartsWith($resolvedTemp, [StringComparison]::OrdinalIgnoreCase) -and
        (Split-Path -Leaf $resolvedProbe) -match '^mindedge-codex-probe-[0-9a-f]{32}$') {
        Remove-Item -LiteralPath $resolvedProbe -Recurse -Force -ErrorAction SilentlyContinue
    }
}
