[CmdletBinding()]
param (
    [switch] $Prisma,

    [string[]] $CliArguments = @()
)

$ErrorActionPreference = 'Stop'

$repositoryRoot = Split-Path -Parent $PSScriptRoot
$dockerEnvPath = Join-Path $repositoryRoot 'docker.env.local'

if (-not (Test-Path -LiteralPath $dockerEnvPath -PathType Leaf)) {
    throw 'No se encontró docker.env.local en la raíz del repositorio.'
}

$settings = @{}
foreach ($line in Get-Content -LiteralPath $dockerEnvPath) {
    $trimmedLine = $line.Trim()
    if (-not $trimmedLine -or $trimmedLine.StartsWith('#')) {
        continue
    }

    if ($trimmedLine -notmatch '^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$') {
        throw 'docker.env.local contiene una línea que no se puede interpretar.'
    }

    $name = $Matches[1]
    $value = $Matches[2].Trim()
    if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
        $value = $value.Substring(1, $value.Length - 2)
    }

    $settings[$name] = $value
}

$requiredNames = @(
    'POSTGRES_DB',
    'POSTGRES_USER',
    'POSTGRES_PASSWORD',
    'POSTGRES_PORT',
    'REDIS_PASSWORD',
    'REDIS_PORT'
)
foreach ($name in $requiredNames) {
    if (-not $settings.ContainsKey($name) -or [string]::IsNullOrWhiteSpace($settings[$name])) {
        throw "Falta definir la variable requerida $name en docker.env.local. No se muestra su valor."
    }
}

foreach ($name in @('POSTGRES_PASSWORD', 'REDIS_PASSWORD')) {
    if ($settings[$name] -match '(?i)(change[_ -]?me|replace[_ -]?me|your[_ -]?password|placeholder)') {
        throw "La variable $name en docker.env.local aún parece un marcador de ejemplo. Configura una contraseña local real; su valor no se mostrará."
    }
}

foreach ($portName in @('POSTGRES_PORT', 'REDIS_PORT')) {
    $port = 0
    if (-not [int]::TryParse($settings[$portName], [ref] $port) -or $port -lt 1 -or $port -gt 65535) {
        throw "La variable $portName en docker.env.local debe ser un puerto entre 1 y 65535."
    }
}

if ($Prisma -and $CliArguments.Count -eq 0) {
    throw 'Indica los argumentos del CLI con -CliArguments, por ejemplo: -Prisma -CliArguments @(''--version'').'
}
if (-not $Prisma -and $CliArguments.Count -gt 0) {
    throw 'Los argumentos adicionales requieren el parámetro -Prisma.'
}

if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
    throw 'No se encontró pnpm en PATH. Activa pnpm 12.18.0 mediante Corepack y vuelve a intentarlo.'
}

$databaseName = [Uri]::EscapeDataString($settings['POSTGRES_DB'])
$databaseUser = [Uri]::EscapeDataString($settings['POSTGRES_USER'])
$databasePassword = [Uri]::EscapeDataString($settings['POSTGRES_PASSWORD'])
$redisPassword = [Uri]::EscapeDataString($settings['REDIS_PASSWORD'])

$childEnvironment = @{
    DATABASE_URL = "postgresql://${databaseUser}:${databasePassword}@127.0.0.1:$($settings['POSTGRES_PORT'])/${databaseName}?schema=public"
    REDIS_URL = "redis://:${redisPassword}@127.0.0.1:$($settings['REDIS_PORT'])"
}

$previousEnvironment = @{}
foreach ($name in $childEnvironment.Keys) {
    $previousEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
}
$previousLocation = Get-Location

if ($Prisma) {
    $pnpmArguments = @('--filter', '@satisfaccion/api', 'exec', 'prisma') + $CliArguments
} else {
    $pnpmArguments = @('--filter', '@satisfaccion/api', 'dev')
}

$exitCode = 1
try {
    foreach ($name in $childEnvironment.Keys) {
        [Environment]::SetEnvironmentVariable($name, $childEnvironment[$name], 'Process')
    }

    Set-Location -LiteralPath $repositoryRoot
    & pnpm @pnpmArguments
    $exitCode = $LASTEXITCODE
} finally {
    foreach ($name in $previousEnvironment.Keys) {
        [Environment]::SetEnvironmentVariable($name, $previousEnvironment[$name], 'Process')
    }
    Set-Location -LiteralPath $previousLocation.Path
}

exit $exitCode
