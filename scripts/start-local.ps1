$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$dockerEnv = Join-Path $root 'docker.env.local'
if (-not (Test-Path -LiteralPath $dockerEnv -PathType Leaf)) {
  throw 'docker.env.local is required.'
}

$settings = @{}
foreach ($line in Get-Content -LiteralPath $dockerEnv) {
  if ($line.Trim() -match '^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$') {
    $name = $Matches[1]
    $value = $Matches[2].Trim()
    if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
      $value = $value.Substring(1, $value.Length - 2)
    }
    $settings[$name] = $value
  }
}

if ($settings['POSTGRES_DB'] -ne 'upea_dev' -or $settings['POSTGRES_USER'] -ne 'upea_dev') {
  throw 'Local startup requires POSTGRES_DB and POSTGRES_USER to both be upea_dev.'
}
foreach ($name in @('POSTGRES_PASSWORD', 'POSTGRES_PORT', 'REDIS_PASSWORD', 'REDIS_PORT')) {
  if ([string]::IsNullOrWhiteSpace($settings[$name])) { throw "Missing $name in docker.env.local." }
}
if (-not (Test-Path -LiteralPath (Join-Path $root 'apps/api/.env') -PathType Leaf)) {
  throw 'apps/api/.env is required for local JWT, CSRF and admin-origin settings.'
}

$dbUser = [Uri]::EscapeDataString($settings['POSTGRES_USER'])
$dbPassword = [Uri]::EscapeDataString($settings['POSTGRES_PASSWORD'])
$redisPassword = [Uri]::EscapeDataString($settings['REDIS_PASSWORD'])
$dbUrl = "postgresql://${dbUser}:${dbPassword}@127.0.0.1:$($settings['POSTGRES_PORT'])/upea_dev?schema=public"
$redisUrl = "redis://:${redisPassword}@127.0.0.1:$($settings['REDIS_PORT'])"
$compose = Join-Path $root 'compose.yaml'

Push-Location $root
try {
  & docker compose --env-file $dockerEnv -f $compose up -d --wait
  if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL or Redis did not become healthy.' }

  $names = @('DATABASE_URL', 'REDIS_URL', 'NODE_ENV', 'HOST', 'PORT', 'API_PROXY_TARGET')
  $previous = @{}
  foreach ($name in $names) { $previous[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }
  try {
    $env:DATABASE_URL = $dbUrl
    $env:REDIS_URL = $redisUrl
    $env:NODE_ENV = 'development'
    $env:HOST = '127.0.0.1'
    $env:PORT = '3001'
    $env:API_PROXY_TARGET = 'http://127.0.0.1:3001'
    Write-Output 'Starting local PostgreSQL-backed NestJS and the Vite admin panel.'
    Write-Output 'Open http://localhost:5173 after both development servers are ready.'
    & pnpm.cmd --parallel --filter @satisfaccion/api --filter @satisfaccion/web-vite run dev
    if ($LASTEXITCODE -ne 0) { throw 'A local development server exited with an error.' }
  } finally {
    foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name, $previous[$name], 'Process') }
  }
} finally {
  Pop-Location
}
