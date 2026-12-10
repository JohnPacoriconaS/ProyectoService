# Instalación local y creación del administrador

Esta guía prepara el sistema en Windows con PostgreSQL y Redis dentro de Docker. La API y el panel se ejecutan localmente. El flujo de creación del administrador está limitado a la base `upea_dev` en `127.0.0.1`.

## Requisitos

- Git
- Node.js LTS
- Corepack y pnpm `12.18.0` (la versión fijada por el proyecto)
- Docker Desktop iniciado
- PowerShell

## 1. Descargar el proyecto e instalar dependencias

Abre PowerShell en la carpeta raíz del proyecto y ejecuta:

```powershell
corepack enable
corepack prepare pnpm@12.18.0 --activate
pnpm.cmd install
```

## 2. Configurar el entorno local

Crea los archivos locales a partir de los ejemplos si todavía no existen:

```powershell
if (!(Test-Path docker.env.local)) { Copy-Item docker.env.example docker.env.local }
if (!(Test-Path apps/api/.env)) { Copy-Item apps/api/.env.example apps/api/.env }
```

Si ya tienes `apps/api/.env`, no lo sobrescribas; verifica que tenga los secretos locales requeridos.

Edita `docker.env.local` y cambia las contraseñas de ejemplo. Conserva estos valores requeridos para la base local:

```dotenv
POSTGRES_DB=upea_dev
POSTGRES_USER=upea_dev
POSTGRES_PASSWORD=una_contrasena_local_segura
POSTGRES_PORT=55432
REDIS_PASSWORD=otra_contrasena_local_segura
REDIS_PORT=56379
```

En `apps/api/.env`, configura `JWT_SECRET` y `CSRF_SECRET` con valores aleatorios distintos. Puedes generar cada valor ejecutando dos veces:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

`JWT_SECRET` debe tener al menos 32 caracteres. `CSRF_SECRET` debe ser Base64URL y representar al menos 32 bytes aleatorios. Deja `ADMIN_WEB_ORIGINS=http://localhost:5173` para el panel local.

No compartas ni agregues `docker.env.local`, `apps/api/.env` o `apps/api/.admin-seed.ps1` a Git. Están excluidos del repositorio. Para iniciar en Docker, usa los comandos de esta guía: los wrappers configuran `DATABASE_URL` con la base local aunque `apps/api/.env` contenga otra URL.

## 3. Iniciar PostgreSQL y Redis

```powershell
pnpm.cmd infra:up
pnpm.cmd infra:ps
```

Comprueba que los servicios `postgres` y `redis` aparezcan como `healthy`.

## 4. Crear las tablas y aplicar migraciones

Desde la raíz del repositorio, ejecuta el comando en PowerShell:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "& { .\scripts\start-api-docker.ps1 -Prisma -CliArguments @('migrate', 'deploy') }"
```

El wrapper toma las credenciales de `docker.env.local` y ejecuta Prisma contra PostgreSQL local. No uses `prisma migrate reset` para una instalación normal: ese comando borra los datos.

## 5. Crear la cuenta de administrador

Ejecuta:

```powershell
pnpm.cmd admin:bootstrap:local
```

El asistente solicita nombre completo, correo y contraseña. Escribe la contraseña dos veces; no se muestra en pantalla. Debe tener entre 16 y 128 caracteres. El asistente crea el rol administrativo si hace falta, guarda la contraseña como hash y no imprime las credenciales.

El inicializador comprueba que la conexión sea exactamente a `upea_dev`, con el usuario local `upea_dev` y el puerto `55432`. Si la cuenta ya existe, no la modifica.

## 6. Iniciar la API y el panel

```powershell
pnpm.cmd start:local
```

Cuando ambos servicios estén listos, abre <http://localhost:5173/admin> e inicia sesión con el correo y la contraseña creados en el paso anterior. La API escucha en `http://localhost:3001` y Vite envía sus solicitudes `/api` a esa API.

Detén la API y el panel con `Ctrl+C`. Para detener PostgreSQL y Redis sin borrar sus volúmenes:

```powershell
pnpm.cmd infra:down
```

## Si ya vaciaste la base local

Si vaciaste `upea_dev` conservando el esquema, vuelve a crear el administrador con `pnpm.cmd admin:bootstrap:local`. Si se trata de una base nueva y no existen las tablas, ejecuta primero el paso 4 para aplicar las migraciones.

## Documentación relacionada

- [API con PostgreSQL y Redis en Docker](API_DOCKER_LOCAL.md)
- [Integración de sistemas y widgets](FASE7_GUIA_INTEGRACION_SISTEMAS.md)
