$ErrorActionPreference = 'Stop'
$apiRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$projectRoot = (Resolve-Path (Join-Path $apiRoot '..\..')).Path
$apiEnvFile = Join-Path $apiRoot '.env.test.local'
$composeEnvFile = Join-Path $projectRoot 'docker.env.local'
if (-not (Test-Path -LiteralPath $apiEnvFile) -or -not (Test-Path -LiteralPath $composeEnvFile)) {
  throw 'The isolated API test environment and local Compose environment must exist.'
}

function Import-EnvironmentFile([string]$Path, [string[]]$OnlyNames = @()) {
  foreach ($line in Get-Content -LiteralPath $Path) {
    if ($line -match '^\s*([^#=\s]+)\s*=(.*)$') {
      $name = $matches[1].Trim()
      if ($OnlyNames.Count -gt 0 -and $name -notin $OnlyNames) { continue }
      $value = $matches[2].Trim()
      if ($value.Length -ge 2 -and $value.StartsWith('"') -and $value.EndsWith('"')) { $value = $value.Substring(1, $value.Length - 2) }
      [Environment]::SetEnvironmentVariable($name, $value, 'Process')
    }
  }
}

function New-Base64UrlSecret([int]$Bytes) {
  $raw = New-Object byte[] $Bytes
  $generator = [Security.Cryptography.RandomNumberGenerator]::Create()
  $generator.GetBytes($raw)
  $generator.Dispose()
  return [Convert]::ToBase64String($raw).TrimEnd('=').Replace('+', '-').Replace('/', '_')
}

Import-EnvironmentFile $apiEnvFile
Import-EnvironmentFile $composeEnvFile @('REDIS_PASSWORD')
if ([string]::IsNullOrWhiteSpace($env:ADMIN_BOOTSTRAP_DATABASE_URL) -or [string]::IsNullOrWhiteSpace($env:REDIS_PASSWORD)) {
  throw 'Isolated PostgreSQL URL or local Redis credential is missing.'
}
$databaseUrl = [Uri]$env:ADMIN_BOOTSTRAP_DATABASE_URL
$databaseUser = [Uri]::UnescapeDataString($databaseUrl.UserInfo.Split(':')[0])
$databaseName = [Uri]::UnescapeDataString($databaseUrl.AbsolutePath.TrimStart('/'))
if ($databaseUrl.Scheme -notin @('postgres', 'postgresql') -or $databaseUrl.Host -notin @('127.0.0.1', 'localhost', '::1') -or $databaseUrl.Port -ne 55432 -or $databaseName -ne 'upea_test' -or $databaseUser -ne 'upea_test') {
  throw 'Benchmark URL must point to local PostgreSQL database upea_test using role upea_test.'
}

$portListener = Get-NetTCPConnection -State Listen -LocalPort 3001 -ErrorAction SilentlyContinue
if ($portListener) { throw 'Port 3001 is already in use; refusing to stop or reuse an unknown API process.' }
$env:NODE_ENV = 'test'
$env:DATABASE_URL = $env:ADMIN_BOOTSTRAP_DATABASE_URL
$env:DATABASE_POOL_MAX = '20'
$env:JWT_SECRET = New-Base64UrlSecret 48
$env:CSRF_SECRET = New-Base64UrlSecret 32
$env:ADMIN_WEB_ORIGINS = 'http://127.0.0.1:5173'
$env:REDIS_URL = 'redis://:' + [Uri]::EscapeDataString($env:REDIS_PASSWORD) + '@127.0.0.1:56379'
$env:PORT = '3001'
$env:HOST = '127.0.0.1'
$env:PERF_API_URL = 'http://127.0.0.1:3001'

$runId = [Guid]::NewGuid().ToString('N')
$apiStdout = Join-Path $env:TEMP "proyectoservice-p5-api-$runId.out.log"
$apiStderr = Join-Path $env:TEMP "proyectoservice-p5-api-$runId.err.log"
$benchStderr = Join-Path $env:TEMP "proyectoservice-p5-bench-$runId.err.log"
$apiProcess = $null

try {
  $apiProcess = Start-Process -FilePath 'node.exe' -ArgumentList @('dist/main.js') -WorkingDirectory $apiRoot -PassThru -WindowStyle Hidden -RedirectStandardOutput $apiStdout -RedirectStandardError $apiStderr
  $env:PERF_NEST_PID = [string]$apiProcess.Id
  $ready = $false
  for ($attempt = 0; $attempt -lt 40; $attempt++) {
    if ($apiProcess.HasExited) { throw 'NestJS exited during startup; inspect the local API startup log.' }
    try {
      $null = Invoke-WebRequest -Uri 'http://127.0.0.1:3001/widget-config' -TimeoutSec 2 -UseBasicParsing
      $ready = $true
      break
    } catch { Start-Sleep -Milliseconds 500 }
  }
  if (-not $ready) { throw 'NestJS did not become ready on localhost:3001.' }

  $output = & node.exe --env-file=.env.test.local scripts/benchmark-local.mjs --confirm-test-db 2> $benchStderr
  $benchmarkExitCode = $LASTEXITCODE
  if ($benchmarkExitCode -ne 0) {
    $errorTail = if (Test-Path -LiteralPath $benchStderr) { (Get-Content -LiteralPath $benchStderr -Tail 12) -join "`n" } else { '' }
    throw "Local benchmark failed with exit code $benchmarkExitCode. $errorTail"
  }
  $resultLine = ($output | Where-Object { $_.StartsWith('PHASE5_RESULT=') } | Select-Object -Last 1)
  if (-not $resultLine) { throw 'Benchmark completed without its structured result.' }
  $result = $resultLine.Substring('PHASE5_RESULT='.Length) | ConvertFrom-Json
  $result | ConvertTo-Json -Depth 12
} finally {
  if ($apiProcess -and -not $apiProcess.HasExited) { Stop-Process -Id $apiProcess.Id -Force -ErrorAction SilentlyContinue }
  Remove-Item -LiteralPath $apiStdout, $apiStderr, $benchStderr -Force -ErrorAction SilentlyContinue
  [Environment]::SetEnvironmentVariable('JWT_SECRET', $null, 'Process')
  [Environment]::SetEnvironmentVariable('CSRF_SECRET', $null, 'Process')
  [Environment]::SetEnvironmentVariable('REDIS_PASSWORD', $null, 'Process')
  [Environment]::SetEnvironmentVariable('REDIS_URL', $null, 'Process')
  [Environment]::SetEnvironmentVariable('PERF_NEST_PID', $null, 'Process')
}
