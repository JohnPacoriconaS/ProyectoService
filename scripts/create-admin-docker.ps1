$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root 'docker.env.local'

if (-not (Test-Path -LiteralPath $envFile -PathType Leaf)) {
    throw 'No se encontró docker.env.local.'
}

$settings = @{}

foreach ($line in Get-Content -LiteralPath $envFile) {
    $line = $line.Trim()

    if (-not $line -or $line.StartsWith('#')) {
        continue
    }

    if ($line -match '^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$') {
        $name = $Matches[1]
        $value = $Matches[2].Trim()

        if ($value.Length -ge 2 -and (
            ($value.StartsWith('"') -and $value.EndsWith('"')) -or
            ($value.StartsWith("'") -and $value.EndsWith("'"))
        )) {
            $value = $value.Substring(1, $value.Length - 2)
        }

        $settings[$name] = $value
    }
}

foreach ($name in @('POSTGRES_DB', 'POSTGRES_USER', 'POSTGRES_PASSWORD', 'POSTGRES_PORT')) {
    if (-not $settings.ContainsKey($name) -or [string]::IsNullOrWhiteSpace($settings[$name])) {
        throw "Falta la variable $name en docker.env.local."
    }
}

$db = [Uri]::EscapeDataString($settings['POSTGRES_DB'])
$user = [Uri]::EscapeDataString($settings['POSTGRES_USER'])
$password = [Uri]::EscapeDataString($settings['POSTGRES_PASSWORD'])

$previous = [Environment]::GetEnvironmentVariable('DATABASE_URL', 'Process')

try {
    $env:DATABASE_URL = "postgresql://${user}:${password}@127.0.0.1:$($settings['POSTGRES_PORT'])/${db}?schema=public"

    Set-Location (Join-Path $root 'apps/api')

    & node .\.admin-temp\scripts\create-admin.js

    if ($LASTEXITCODE -ne 0) {
        throw 'Falló la ejecución del inicializador.'
    }
}
finally {
    [Environment]::SetEnvironmentVariable('DATABASE_URL', $previous, 'Process')
    Set-Location $root
}

