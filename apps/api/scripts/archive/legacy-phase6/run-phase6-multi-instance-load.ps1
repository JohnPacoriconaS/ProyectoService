$ErrorActionPreference = 'Stop'
$apiRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$projectRoot = (Resolve-Path (Join-Path $apiRoot '..\..')).Path
$apiEnvFile = Join-Path $apiRoot '.env.test.local'
$composeEnvFile = Join-Path $projectRoot 'docker.env.local'
if (-not (Test-Path -LiteralPath $apiEnvFile) -or -not (Test-Path -LiteralPath $composeEnvFile)) {
  throw 'The isolated API test and local Compose environment files must exist.'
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
  throw 'The isolated PostgreSQL URL or local Redis credential is missing.'
}
$databaseUrl = [Uri]$env:ADMIN_BOOTSTRAP_DATABASE_URL
$databaseUser = [Uri]::UnescapeDataString($databaseUrl.UserInfo.Split(':')[0])
$databaseName = [Uri]::UnescapeDataString($databaseUrl.AbsolutePath.TrimStart('/'))
if ($databaseUrl.Scheme -notin @('postgres', 'postgresql') -or $databaseUrl.Host -notin @('127.0.0.1', 'localhost', '::1') -or $databaseUrl.Port -ne 55432 -or $databaseName -ne 'upea_test' -or $databaseUser -ne 'upea_test') {
  throw 'The test URL must point to local PostgreSQL upea_test using role upea_test.'
}

$compose = @('compose', '--env-file', $composeEnvFile, '-f', (Join-Path $projectRoot 'compose.yaml'), 'ps', '--status', 'running', '--services')
$runningServices = & docker @compose
if ($LASTEXITCODE -ne 0 -or 'postgres' -notin $runningServices -or 'redis' -notin $runningServices) {
  throw 'Local PostgreSQL and Redis containers must already be running; this runner never changes Docker services.'
}
foreach ($port in @(3011, 3012)) {
  if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) {
    throw "Port $port is already in use; refusing to reuse or stop an unknown process."
  }
}

$env:NODE_ENV = 'test'
$env:DATABASE_URL = $env:ADMIN_BOOTSTRAP_DATABASE_URL
$env:DATABASE_POOL_MAX = '10'
$env:JWT_SECRET = New-Base64UrlSecret 48
$env:CSRF_SECRET = New-Base64UrlSecret 32
$env:ADMIN_WEB_ORIGINS = 'http://127.0.0.1:5173'
$env:REDIS_URL = 'redis://:' + [Uri]::EscapeDataString($env:REDIS_PASSWORD) + '@127.0.0.1:56379'
$env:HOST = '127.0.0.1'
$env:TRUST_PROXY = 'loopback'

$runId = [Guid]::NewGuid().ToString('N')
$apiProcesses = @()
$logFiles = @()
try {
  foreach ($port in @(3011, 3012)) {
    $env:PORT = [string]$port
    $stdout = Join-Path $env:TEMP "proyectoservice-p6-api-$runId-$port.out.log"
    $stderr = Join-Path $env:TEMP "proyectoservice-p6-api-$runId-$port.err.log"
    $logFiles += @($stdout, $stderr)
    $process = Start-Process -FilePath 'node.exe' -ArgumentList @('dist/main.js') -WorkingDirectory $apiRoot -PassThru -WindowStyle Hidden -RedirectStandardOutput $stdout -RedirectStandardError $stderr
    $apiProcesses += $process
  }

  foreach ($process in $apiProcesses) {
    $port = if ($process.Id -eq $apiProcesses[0].Id) { 3011 } else { 3012 }
    $ready = $false
    for ($attempt = 0; $attempt -lt 50; $attempt++) {
      if ($process.HasExited) { throw 'A test NestJS instance exited during startup.' }
      try {
        $response = Invoke-WebRequest -Uri "http://127.0.0.1:$port/widget-config" -TimeoutSec 2 -UseBasicParsing
        if ($response.StatusCode -eq 200) { $ready = $true; break }
      } catch { Start-Sleep -Milliseconds 300 }
    }
    if (-not $ready) { throw "NestJS test instance on port $port did not become ready." }
  }

  $before = @{}
  foreach ($process in $apiProcesses) {
    $process.Refresh()
    $before[$process.Id] = [pscustomobject]@{ cpu = $process.TotalProcessorTime.TotalMilliseconds; memory = $process.WorkingSet64 }
  }
  $env:PORT = '3011'
  & node.exe scripts/phase6-multi-instance-load.mjs --confirm-test-db
  if ($LASTEXITCODE -ne 0) { throw "The multi-instance load validation exited with code $LASTEXITCODE." }
  $apiMeasurements = @()
  foreach ($process in $apiProcesses) {
    $process.Refresh()
    $apiMeasurements += [pscustomobject]@{
      pid = $process.Id
      cpuMilliseconds = [math]::Round($process.TotalProcessorTime.TotalMilliseconds - $before[$process.Id].cpu, 2)
      memoryBeforeMiB = [math]::Round($before[$process.Id].memory / 1MB, 2)
      memoryAfterMiB = [math]::Round($process.WorkingSet64 / 1MB, 2)
    }
  }
  $composeIds = & docker @('compose', '--env-file', $composeEnvFile, '-f', (Join-Path $projectRoot 'compose.yaml'), 'ps', '-q', 'postgres', 'redis')
  $dockerStats = if ($LASTEXITCODE -eq 0 -and $composeIds) { & docker stats --no-stream --format '{{.Name}}|{{.CPUPerc}}|{{.MemUsage}}' $composeIds } else { @('unavailable') }
  [pscustomobject]@{ apiProcessMeasurements = $apiMeasurements; postgresRedisSnapshotAfterLoad = $dockerStats } | ConvertTo-Json -Depth 4
} finally {
  foreach ($process in $apiProcesses) {
    if ($process -and -not $process.HasExited) { Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue }
  }
  foreach ($file in $logFiles) { Remove-Item -LiteralPath $file -Force -ErrorAction SilentlyContinue }
  foreach ($name in @('JWT_SECRET', 'CSRF_SECRET', 'REDIS_PASSWORD', 'REDIS_URL', 'DATABASE_URL', 'DATABASE_POOL_MAX', 'PORT', 'HOST', 'TRUST_PROXY', 'ADMIN_BOOTSTRAP_DATABASE_URL')) {
    [Environment]::SetEnvironmentVariable($name, $null, 'Process')
  }
}
