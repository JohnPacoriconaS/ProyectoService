[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$apiRoot = Join-Path $root 'apps/api'
$apiEnvPath = Join-Path $apiRoot '.env'
$testEnvPath = Join-Path $apiRoot '.env.test.local'
$composeEnvPath = Join-Path $root 'docker.env.local'

foreach ($path in @($apiEnvPath, $testEnvPath, $composeEnvPath)) {
  if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw 'Faltan archivos de configuración local requeridos; no se mostró ningún valor secreto.' }
}

function Read-EnvironmentFile([string] $Path) {
  $values = @{}
  foreach ($line in Get-Content -LiteralPath $Path) {
    $trimmed = $line.Trim()
    if (-not $trimmed -or $trimmed.StartsWith('#')) { continue }
    if ($trimmed -notmatch '^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$') { throw 'Una línea de configuración local no tiene el formato esperado.' }
    $name = $Matches[1]
    $value = $Matches[2].Trim()
    if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
      $value = $value.Substring(1, $value.Length - 2)
    }
    $values[$name] = $value
  }
  return $values
}

$appSettings = Read-EnvironmentFile $apiEnvPath
$testSettings = Read-EnvironmentFile $testEnvPath
$composeSettings = Read-EnvironmentFile $composeEnvPath
$testUrl = $testSettings['ADMIN_BOOTSTRAP_DATABASE_URL']
if ([string]::IsNullOrWhiteSpace($testUrl) -or $testUrl -eq $appSettings['DATABASE_URL']) { throw 'La URL de test está ausente o no está aislada de DATABASE_URL.' }

$testUri = [Uri] $testUrl
$databaseName = [Uri]::UnescapeDataString($testUri.AbsolutePath.TrimStart('/'))
$databaseUser = [Uri]::UnescapeDataString($testUri.UserInfo.Split(':')[0])
if ($testUri.Scheme -notin @('postgres', 'postgresql') -or $testUri.Host -notin @('127.0.0.1', 'localhost', '::1') -or $testUri.Port -ne 55432 -or $databaseName -ne 'upea_test' -or $databaseUser -ne 'upea_test') {
  throw 'El arranque exige PostgreSQL local upea_test con el rol upea_test.'
}

foreach ($name in @('JWT_SECRET', 'CSRF_SECRET', 'ADMIN_WEB_ORIGINS', 'REDIS_PASSWORD', 'REDIS_PORT')) {
  $source = if ($name -in @('REDIS_PASSWORD', 'REDIS_PORT')) { $composeSettings } else { $appSettings }
  if ([string]::IsNullOrWhiteSpace($source[$name])) { throw "Falta la configuración local requerida para $name." }
}

$originList = $appSettings['ADMIN_WEB_ORIGINS'].Split(',') | ForEach-Object { $_.Trim().TrimEnd('/') }
if ('http://localhost:5173' -notin $originList) { throw 'ADMIN_WEB_ORIGINS debe permitir exactamente el origen local http://localhost:5173.' }

$composeArgs = @('compose', '--env-file', $composeEnvPath, '-f', (Join-Path $root 'compose.yaml'), 'ps', '--status', 'running', '--services')
$runningServices = & docker @composeArgs
if ($LASTEXITCODE -ne 0 -or 'postgres' -notin $runningServices -or 'redis' -notin $runningServices) {
  throw 'Primero inicia PostgreSQL y Redis con pnpm.cmd infra:up; este script no cambia ni reinicia contenedores.'
}

foreach ($port in @(3001, 5173)) {
  if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) { throw "El puerto local $port ya está ocupado; no se detendrá ningún proceso desconocido." }
}

$previous = @{}
$valuesToSet = @{
  DATABASE_URL = $testUrl
  REDIS_URL = "redis://:$([Uri]::EscapeDataString($composeSettings['REDIS_PASSWORD']))@127.0.0.1:$($composeSettings['REDIS_PORT'])"
  NODE_ENV = 'development'
  HOST = '127.0.0.1'
  PORT = '3001'
  ADMIN_WEB_ORIGINS = $appSettings['ADMIN_WEB_ORIGINS']
  JWT_SECRET = $appSettings['JWT_SECRET']
  CSRF_SECRET = $appSettings['CSRF_SECRET']
}
foreach ($name in $valuesToSet.Keys) { $previous[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }

try {
  foreach ($name in $valuesToSet.Keys) { [Environment]::SetEnvironmentVariable($name, $valuesToSet[$name], 'Process') }
  Push-Location -LiteralPath $apiRoot
  & node.exe scripts/assert-local-test-db.mjs
  if ($LASTEXITCODE -ne 0) { throw 'La validación de identidad de PostgreSQL falló.' }
  Write-Output 'NestJS usará únicamente upea_test y Redis local. No se ejecutan migraciones.'
  & pnpm.cmd dev
  if ($LASTEXITCODE -ne 0) { throw "NestJS terminó con código $LASTEXITCODE." }
} finally {
  if ((Get-Location).Path -eq $apiRoot) { Pop-Location }
  foreach ($name in $previous.Keys) { [Environment]::SetEnvironmentVariable($name, $previous[$name], 'Process') }
}
