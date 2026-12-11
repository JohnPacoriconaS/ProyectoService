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

`JWT_SECRET` debe tener al menos 32 caracteres. `CSRF_SECRET` debe ser Base64URL y representar al menos 32 bytes aleatorios. Genera dos valores distintos y reemplaza los marcadores correspondientes en `apps/api/.env`. Para este entorno, deja el origen del panel y las direcciones locales del widget así:

```dotenv
JWT_SECRET=REEMPLAZAR_POR_SECRETO_ALEATORIO_1
CSRF_SECRET=REEMPLAZAR_POR_SECRETO_ALEATORIO_2
ADMIN_WEB_ORIGINS=http://localhost:5173 frontend
WIDGET_API_URL=http://127.0.0.1:3001 backend
WIDGET_SDK_URL=http://127.0.0.1:4174/widget.js widget
```

Los dos secretos deben ser distintos y generados con el comando anterior. Las variables `WIDGET_API_URL` y `WIDGET_SDK_URL` se usan para la demo local del widget.

El wrapper local configura `DATABASE_URL`, `REDIS_URL`, `HOST` y `PORT` para `upea_dev`, PostgreSQL/Redis Docker, `127.0.0.1` y `3001`. No uses la URL de ejemplo de `apps/api/.env.example` para conectar el proyecto local directamente; inicia la aplicación con los comandos de esta guía.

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

## 5. Crear la cuenta de administrador con el archivo seed

Después de aplicar las migraciones, completa `apps/api/.admin-seed.ps1` con los datos del administrador. El archivo debe definir estos tres valores:

```powershell
$env:LOCAL_ADMIN_FULL_NAME = 'Nombre Apellido'
$env:LOCAL_ADMIN_EMAIL = 'admin@universidad.edu'
$env:LOCAL_ADMIN_PASSWORD = 'REEMPLAZAR_POR_TU_CONTRASENA_SEGURA'
```

Usa tu nombre, un correo válido y una contraseña propia de 16 a 128 caracteres. No copies el marcador como contraseña. Para preparar el archivo desde el ejemplo, hazlo solo si todavía no existe:

```powershell
Copy-Item apps/api/.admin-seed.ps1.example apps/api/.admin-seed.ps1
notepad apps/api/.admin-seed.ps1
```

Abre el archivo, reemplaza los tres marcadores y guarda. Si `apps/api/.admin-seed.ps1` ya existe, edítalo sin copiar encima. Luego ejecuta desde la raíz:

```powershell
pnpm.cmd admin:bootstrap:local
```

Ese comando compila la API y ejecuta la creación usando los valores del seed; no te pide el nombre, correo ni contraseña en la terminal. Al terminar debe mostrar `Administrador local creado. No se mostraron las credenciales.` El correo será el usuario para iniciar sesión. El comando valida que la conexión sea a `upea_dev` local, crea el rol `admin` si hace falta y no modifica cuentas existentes.

El seed contiene la contraseña en texto mientras exista. No lo compartas ni lo subas a Git; después de crear la cuenta, elimina el archivo o borra su contraseña. El inicializador local solo permite conectarse a `upea_dev`, con usuario `upea_dev` y puerto `55432`.

## 6. Iniciar la API y el panel

```powershell
pnpm.cmd start:local
```

Cuando ambos servicios estén listos, abre <http://localhost:5173/admin> e inicia sesión con el correo y la contraseña creados en el paso anterior. La API escucha en `http://localhost:3001` y Vite envía sus solicitudes `/api` a esa API.

En la pantalla de acceso escribe el correo completo y la contraseña que colocaste en `.admin-seed.ps1`. Si la cuenta no entra, confirma que las migraciones finalizaron y que el bootstrap mostró el mensaje de creación correcta.

## Direcciones locales de API, panel y widget

| Componente | Dirección local | Uso |
|---|---|---|
| Panel web (frontend) | `http://localhost:5173/admin` | Administrar sistemas e iniciar sesión. |
| API (backend) | `http://127.0.0.1:3001` | La API NestJS. El panel envía sus llamadas por `/api` y Vite las reenvía a esta dirección. |
| Demo del widget | `http://127.0.0.1:4174/?scenario=LOGIN` | Probar el widget local después de compilar el SDK y registrar una integración. |
| Archivo SDK en la demo | `http://127.0.0.1:4174/widget.js` | Bundle local que carga la demo. |

Para que el panel muestre las direcciones locales del widget, agrega o actualiza estas variables en `apps/api/.env`:

```dotenv
ADMIN_WEB_ORIGINS=http://localhost:5173
WIDGET_API_URL=http://127.0.0.1:3001
WIDGET_SDK_URL=http://127.0.0.1:4174/widget.js
```

El script `pnpm.cmd start:local` ya configura la API en el puerto `3001` y el proxy del frontend. No hace falta definir una variable `VITE_API_URL`.

Para iniciar la demo, primero crea un sistema y su integración desde el panel, permite el origen exacto `http://127.0.0.1:4174`, y conserva el `integrationId` y la API key local. Luego, en otra ventana de PowerShell:

```powershell
pnpm.cmd --filter @satisfaccion/widget build
$env:DEMO_API_URL = 'http://127.0.0.1:3001'
$env:DEMO_PORT = '4174'
$env:DEMO_INTEGRATION_KEYS = '{"LOGIN":{"apiKey":"<API_KEY_LOCAL>","integrationId":"<INTEGRATION_UUID>"}}'
pnpm.cmd --filter @satisfaccion/widget demo
```

Reemplaza los dos marcadores por las credenciales de desarrollo y abre la URL de la demo de la tabla. Mantén la API key solo en esa terminal local: no la pongas en `.env` del frontend, archivos versionados ni código del navegador. La demo simula el inicio de sesión; no usa el login institucional real. Consulta [la guía del widget](apps/widget/demo/README.md) para los otros escenarios.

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
