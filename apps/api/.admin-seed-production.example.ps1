# Copia este archivo como .admin-seed-production.ps1 y completa los cuatro valores.
# El archivo real estÃ¡ excluido de Git. Borra la contraseÃ±a despuÃ©s de usarlo.
$env:PRODUCTION_ADMIN_FULL_NAME = ''
$env:PRODUCTION_ADMIN_EMAIL = ''
$env:PRODUCTION_ADMIN_PASSWORD = ''
$env:PRODUCTION_ADMIN_PASSWORD_CONFIRMATION = ''

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
Push-Location $repoRoot
try {
    pnpm admin:bootstrap:production
    if ($LASTEXITCODE -ne 0) {
        throw 'No se pudo crear el administrador de producciÃ³n.'
    }
}
finally {
    Remove-Item Env:PRODUCTION_ADMIN_FULL_NAME -ErrorAction SilentlyContinue
    Remove-Item Env:PRODUCTION_ADMIN_EMAIL -ErrorAction SilentlyContinue
    Remove-Item Env:PRODUCTION_ADMIN_PASSWORD -ErrorAction SilentlyContinue
    Remove-Item Env:PRODUCTION_ADMIN_PASSWORD_CONFIRMATION -ErrorAction SilentlyContinue
    Pop-Location
}
