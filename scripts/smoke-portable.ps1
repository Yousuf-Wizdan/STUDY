$ErrorActionPreference = 'Stop'
$version = (Get-Content 'package.json' -Raw | ConvertFrom-Json).version
$portable = (Resolve-Path "release/Studyline-Portable-$version.exe").Path
$tempRoot = (Resolve-Path $env:TEMP).Path
$profile = Join-Path $tempRoot ('StudylinePortableQA-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $profile | Out-Null
$child = $null
$wrapper = $null
$oldRunAsNode = $env:ELECTRON_RUN_AS_NODE
$env:ELECTRON_RUN_AS_NODE = $null
try {
  $wrapper = Start-Process -FilePath $portable -ArgumentList ('--user-data-dir="' + $profile + '"') -PassThru -WindowStyle Hidden
  $deadline = [DateTime]::UtcNow.AddSeconds(90)
  do {
    $child = Get-CimInstance Win32_Process -Filter "Name = 'Studyline.exe'" |
      Where-Object { $_.CommandLine -like "*$profile*" -and $_.CommandLine -notlike '*--type=*' } |
      Select-Object -First 1
    if ($child) {
      $window = (Get-Process -Id $child.ProcessId).MainWindowHandle
      if ($window -ne [IntPtr]::Zero) { break }
    }
    if ($wrapper.HasExited) { throw "Portable wrapper exited before startup with code $($wrapper.ExitCode)." }
    Start-Sleep -Milliseconds 500
  } while ([DateTime]::UtcNow -lt $deadline)
  if (!$child -or !(Test-Path -LiteralPath (Join-Path $profile 'studyline.sqlite'))) {
    throw 'Portable launch did not create the isolated SQLite profile.'
  }
  if ($window -eq [IntPtr]::Zero) { throw 'The portable app did not show its main window.' }
  & "$PSScriptRoot/../tests/taskbar-properties.ps1" $window.ToInt64() $portable $portable
  node scripts/check-sqlite.mjs (Join-Path $profile 'studyline.sqlite')
  if ($LASTEXITCODE -ne 0) { throw 'The portable database failed its integrity check.' }
  Write-Output 'Portable executable launched and created a healthy SQLite profile.'
} finally {
  $env:ELECTRON_RUN_AS_NODE = $oldRunAsNode
  if ($child) { Stop-Process -Id $child.ProcessId -ErrorAction SilentlyContinue }
  if ($wrapper -and !$wrapper.HasExited) { $null = $wrapper.WaitForExit(10000) }
  if (Test-Path -LiteralPath $profile) {
    $resolved = (Resolve-Path -LiteralPath $profile).Path
    if ($resolved.StartsWith($tempRoot + '\StudylinePortableQA-', [StringComparison]::OrdinalIgnoreCase)) {
      Remove-Item -LiteralPath $resolved -Recurse -Force -ErrorAction SilentlyContinue
    }
  }
}

