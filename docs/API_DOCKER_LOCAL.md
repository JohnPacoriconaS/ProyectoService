# Ejecutar la API con PostgreSQL y Redis locales

`docker.env.example` se conserva como ejemplo. Las credenciales locales están en `docker.env.local`, que está excluido de Git. Ese archivo se usa tanto por los comandos `infra:*` de Docker Compose como por el wrapper de NestJS; no es necesario editar `apps/api/.env`.

## Configurar credenciales

Se creó `docker.env.local` con credenciales aleatorias locales y los nombres de la base de datos, el usuario y los puertos derivados del ejemplo. Para rotarlas o ajustar el entorno, edita solo `docker.env.local` y conserva estas seis variables:

- `POSTGRES_DB`
- `POSTGRES_USER`
- `POSTGRES_PASSWORD`
- `POSTGRES_PORT`
- `REDIS_PASSWORD`
- `REDIS_PORT`

No copies las contraseñas a `apps/api/.env`. No compartas ni agregues `docker.env.local` a Git. El wrapper valida que las contraseñas no sean marcadores de ejemplo y nunca muestra sus valores.

## Iniciar servicios y API

Desde la raíz del repositorio, levanta PostgreSQL y Redis, confirma el estado y luego inicia NestJS:

```powershell
pnpm infra:up
pnpm infra:ps
.\scripts\start-api-docker.ps1
```

Los comandos `infra:up`, `infra:down`, `infra:ps` e `infra:logs` leen `docker.env.local`. El wrapper también lee ese archivo y pasa `DATABASE_URL` y `REDIS_URL` al proceso de NestJS usando los mismos usuarios, contraseñas y puertos. Prisma 7 hereda esas variables si su CLI se invoca a través del wrapper:

```powershell
.\scripts\start-api-docker.ps1 -Prisma -CliArguments @('--version')
```

El wrapper, de forma predeterminada, no inicia Docker ni ejecuta migraciones. La API se conecta a los puertos publicados en `127.0.0.1`. Al finalizar el proceso, restaura las variables de entorno y el directorio de la sesión de PowerShell.

## Volver a Neon

Detén la API local con `Ctrl+C` e inicia NestJS sin el wrapper:

```powershell
pnpm --filter @satisfaccion/api dev
```

La ejecución normal usa la configuración existente de `apps/api/.env`; `docker.env.local` no la reemplaza ni modifica.

## Errores frecuentes

- **Falta `docker.env.local`:** crea el archivo con las seis variables anteriores; conserva `docker.env.example` como referencia.
- **Falta una variable o el puerto no es válido:** revisa los nombres y que ambos puertos estén entre 1 y 65535. El wrapper informa los nombres de las variables, nunca las credenciales.
- **La API no conecta:** verifica `pnpm infra:ps` y confirma que los puertos locales no esten ocupados.
- **Cambiaste una contraseña de PostgreSQL después de inicializar el volumen:** Postgres conserva las credenciales iniciales en su volumen persistente. La nueva variable de entorno, por sí sola, no cambia la contraseña guardada en la base.
- **Quieres Redis compartido:** ejecuta la API con el wrapper para que `REDIS_URL` apunte al contenedor local.
