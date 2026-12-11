# Instalación local y creación del administrador

Esta guía prepara el sistema en Windows con PostgreSQL y Redis dentro de Docker. La API y el panel se ejecutan localmente. El flujo de creación del administrador está limitado a la base `upea_dev` en `127.0.0.1`.

## Requisitos

- Windows 10/11 de 64 bits
- Git
- Node.js 22.12 o posterior (Node.js 24 LTS recomendado)
- Corepack y pnpm `12.18.0` (la versión fijada por el proyecto)
- Docker Desktop iniciado con el motor Linux
- PowerShell 5.1 o PowerShell 7

## 1. Clonar el repositorio e instalar dependencias

Abre PowerShell en la carpeta donde guardarás el proyecto. Sustituye la URL de ejemplo por la URL real del repositorio:

```powershell
git clone https://servidor-git/organizacion/ProyectoService.git
cd ProyectoService
```

Si ya clonaste el proyecto, entra a esa carpeta y actualízala antes de continuar:

```powershell
cd C:\ruta\a\ProyectoService
git pull
```

Comprueba las herramientas, activa Corepack e instala exactamente las dependencias del lockfile:

```powershell
node --version
git --version
corepack enable
corepack prepare pnpm@12.18.0 --activate
pnpm.cmd --version
pnpm.cmd install --frozen-lockfile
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

Hazlo después de aplicar las migraciones. Abre PowerShell en la raíz de `ProyectoService` y ejecuta:

```powershell
pnpm.cmd admin:bootstrap:local
```

El asistente te guía por estos pasos:

1. Escribe el nombre y apellido que se mostrarán en el panel.
2. Escribe el correo que usarás como usuario para iniciar sesión. El sistema lo guarda en minúsculas.
3. Escribe una contraseña de entre 16 y 128 caracteres y vuelve a escribirla para confirmarla. Mientras escribes no aparecerán caracteres en pantalla.
4. Espera el mensaje `Administrador local creado. No se mostraron las credenciales.`

Ejemplo de los datos que te pedirá (usa tus propios datos; no copies una contraseña de ejemplo):

```text
Nombre completo del administrador: Nombre Apellido
Correo del administrador: admin@universidad.edu
Nueva contraseña (16-128 caracteres): [escritura oculta]
Repita la contraseña: [escritura oculta]
```

El correo será el usuario para entrar; no hay un nombre de usuario separado. Usa una contraseña única guardada en un gestor de contraseñas. La contraseña se almacena como hash y el comando no la imprime. El inicializador crea el rol `admin` si todavía no existe.

Por seguridad, el inicializador valida que la conexión sea exactamente a PostgreSQL local `upea_dev`, usuario `upea_dev`, puerto `55432`. Si ya existe una cuenta con ese correo, no la modifica ni cambia su contraseña. Si falla, revisa primero que el paso 4 de migraciones haya terminado correctamente.

Para crear el administrador con el archivo seed, primero debes completar estos tres datos en `apps/api/.admin-seed.ps1`: `LOCAL_ADMIN_FULL_NAME`, `LOCAL_ADMIN_EMAIL` y `LOCAL_ADMIN_PASSWORD`. El archivo de ejemplo trae marcadores `REEMPLAZAR_...`; sustitúyelos por el nombre completo, un correo válido y una contraseña real de 16 a 128 caracteres. No ejecutes el comando dejando los marcadores del ejemplo.

Créalo solo si todavía no existe y edítalo antes de ejecutar el bootstrap:

```powershell
Copy-Item apps/api/.admin-seed.ps1.example apps/api/.admin-seed.ps1
notepad apps/api/.admin-seed.ps1
pnpm.cmd admin:bootstrap:local
```

Si prefieres no guardar la contraseña en un archivo, no crees `.admin-seed.ps1`: ejecuta `pnpm.cmd admin:bootstrap:local` y escribe los datos cuando los pida la terminal. Si usas el seed, recuerda que guarda la contraseña en texto mientras exista: no lo compartas, no lo subas a Git y elimínalo después de crear la cuenta. Si el archivo ya existe, edítalo; no lo copies encima.

## 6. Iniciar la API y el panel

```powershell
pnpm.cmd start:local
```

Cuando ambos servicios estén listos, abre <http://localhost:5173/admin> e inicia sesión con el correo y la contraseña creados en el paso anterior. La API escucha en `http://localhost:3001` y Vite envía sus solicitudes `/api` a esa API.

En la pantalla de acceso escribe el correo completo usado al crear el administrador y su contraseña. Si la cuenta no entra, confirma que estás abriendo `/admin`, que migraciones finalizaron y que `pnpm.cmd admin:bootstrap:local` mostró el mensaje de creación correcta.

Detén la API y el panel con `Ctrl+C`. Para detener PostgreSQL y Redis sin borrar sus volúmenes:

```powershell
pnpm.cmd infra:down
```

## Comandos frecuentes

Ejecuta estos comandos desde la raíz `ProyectoService`:

```powershell
# Ver el estado de PostgreSQL y Redis
pnpm.cmd infra:ps

# Ver los registros de los contenedores
pnpm.cmd infra:logs

# Levantar de nuevo la API y el panel
pnpm.cmd start:local

# Detener PostgreSQL y Redis sin borrar sus datos
pnpm.cmd infra:down
```

`infra:down` conserva los volúmenes de PostgreSQL y Redis. No uses `docker compose down -v` salvo que quieras borrar también los datos locales.

## Ejemplo de instalación desde cero

El orden completo, una vez instalado Git, Node y Docker Desktop, es:

```powershell
git clone https://servidor-git/organizacion/ProyectoService.git
cd ProyectoService
corepack enable
corepack prepare pnpm@12.18.0 --activate
pnpm.cmd install --frozen-lockfile
Copy-Item docker.env.example docker.env.local
Copy-Item apps/api/.env.example apps/api/.env
```

Después edita `docker.env.local` y `apps/api/.env` como se explica arriba, y continúa con los pasos 3 a 6. No reemplaces los archivos locales si ya existen: podrías perder contraseñas o secretos que ya configuraste.

## Si ya vaciaste la base local

Si vaciaste `upea_dev` conservando el esquema, vuelve a crear el administrador con `pnpm.cmd admin:bootstrap:local`. Si se trata de una base nueva y no existen las tablas, ejecuta primero el paso 4 para aplicar las migraciones.

## Documentación relacionada

- [API con PostgreSQL y Redis en Docker](docs/API_DOCKER_LOCAL.md)
- [Integración de sistemas y widgets](docs/FASE7_GUIA_INTEGRACION_SISTEMAS.md)
- [Despliegue en producción paso a paso](PRODUCCION_SIN_DOCKER.md)
