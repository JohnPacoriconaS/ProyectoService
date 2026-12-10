$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$dockerEnv = Join-Path $root 'docker.env.local'
if (-not (Test-Path -LiteralPath $dockerEnv -PathType Leaf)) { throw 'Falta el archivo docker.env.local.' }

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
  throw 'La creación de administradores solo está permitida en la base local upea_dev.'
}
foreach ($name in @('POSTGRES_PASSWORD', 'POSTGRES_PORT')) {
  if ([string]::IsNullOrWhiteSpace($settings[$name])) { throw "Falta configurar $name en docker.env.local." }
}

$dbUser = [Uri]::EscapeDataString($settings['POSTGRES_USER'])
$dbPassword = [Uri]::EscapeDataString($settings['POSTGRES_PASSWORD'])
$dbUrl = "postgresql://${dbUser}:${dbPassword}@127.0.0.1:$($settings['POSTGRES_PORT'])/upea_dev?schema=public"
$previousDatabaseUrl = [Environment]::GetEnvironmentVariable('DATABASE_URL', 'Process')
$previousNodeEnv = [Environment]::GetEnvironmentVariable('NODE_ENV', 'Process')
$adminSeed = Join-Path $root 'apps/api/.admin-seed.ps1'
Push-Location $root
try {
  & pnpm.cmd --filter @satisfaccion/api build
  if ($LASTEXITCODE -ne 0) { throw 'Falló la compilación de la API; no se creó ningún administrador.' }
  $env:DATABASE_URL = $dbUrl
  $env:NODE_ENV = 'development'
  if (Test-Path -LiteralPath $adminSeed -PathType Leaf) {
    . $adminSeed
    foreach ($name in @('LOCAL_ADMIN_FULL_NAME', 'LOCAL_ADMIN_EMAIL', 'LOCAL_ADMIN_PASSWORD')) {
      if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name, 'Process'))) {
        throw "Falta configurar $name en apps/api/.admin-seed.ps1."
      }
    }
  }
  Write-Output 'Se solicitarán los datos del nuevo administrador. Las credenciales no se mostrarán.'
  # Invoke Node directly to support either secure console input or the ignored local seed.
  Push-Location (Join-Path $root 'apps/api')
  try {
    & node dist/scripts/create-admin.js --confirm-local-admin
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear el administrador local. Revisa los datos e inténtalo nuevamente.' }
  } finally {
    Pop-Location
    foreach ($name in @('LOCAL_ADMIN_FULL_NAME', 'LOCAL_ADMIN_EMAIL', 'LOCAL_ADMIN_PASSWORD')) {
      Remove-Item "Env:$name" -ErrorAction SilentlyContinue
    }
  }
} finally {
  [Environment]::SetEnvironmentVariable('DATABASE_URL', $previousDatabaseUrl, 'Process')
  [Environment]::SetEnvironmentVariable('NODE_ENV', $previousNodeEnv, 'Process')
  Pop-Location
}
