# Guía paso a paso: subir a producción sin Docker

Esta guía usa como ejemplo Linux + Nginx y PostgreSQL/Redis administrados por la universidad. Los dominios, rutas, usuarios y contraseñas son ficticios: reemplázalos por los datos que entregue el área de servidores.

Docker Compose y los scripts start:local, start-api-docker.ps1 y admin:bootstrap:local son para desarrollo local. No los uses en el servidor de producción.

## Arquitectura del ejemplo

~~~text
Navegador --HTTPS--> Nginx
                       |-- sirve el panel web compilado
                       |-- /api y WebSocket --> API NestJS en 127.0.0.1:3001
                                                |--> PostgreSQL institucional
                                                |--> Redis institucional
~~~

API y Nginx están en el mismo host en este ejemplo. Si están separados, reemplaza 127.0.0.1 por la dirección privada de la API y limita el puerto 3001 con el firewall.

## 1. Solicitar los datos al área de servidores

Antes de subir el sistema, pide:

- Sistema operativo y mecanismo para ejecutar servicios Node.js.
- DNS público del panel y certificados HTTPS.
- Host, puerto, base, usuario, contraseña y política SSL/VPN de PostgreSQL.
- URL, credenciales y política TLS de Redis. Redis es obligatorio en producción.
- IP o rango privado desde el que Nginx llegará a la API.
- Ruta de instalación, usuario de servicio y forma de almacenar secretos.
- Confirmación de si la base PostgreSQL estará vacía o ya tiene tablas/datos.

Si la universidad usará Neon como base, pide conectividad saliente desde el servidor al endpoint y usa la URL de Neon en lugar del PostgreSQL interno. La aplicación usa una sola DATABASE_URL por entorno.

## 2. Preparar el servidor

El ejemplo supone Linux, Node.js 22.12 o posterior, Corepack y Git. Consulta los requisitos actuales de [NestJS](https://docs.nestjs.com/deployment).

~~~bash
node --version
corepack --version
git --version
~~~

El área de servidores debe instalar una versión de Node compatible con NestJS y Vite, y habilitar pnpm 12.18.0 según el packageManager del repositorio.

Elige una ruta de ejemplo, por ejemplo /opt/proyectoservice, y clona allí la versión aprobada del proyecto:

~~~bash
git clone <URL_DEL_REPOSITORIO> /opt/proyectoservice
cd /opt/proyectoservice
corepack enable
corepack prepare pnpm@12.18.0 --activate
pnpm install --frozen-lockfile
~~~

No subas apps/api/.env, contraseñas ni archivos de secretos al repositorio.

## 3. Completar las variables de producción

Copia la plantilla a apps/api/.env en el servidor, o carga los mismos valores en el gestor de secretos del servicio:

~~~bash
cp deploy/production.env.example apps/api/.env
~~~

Edita ese archivo y reemplaza los ejemplos. Ejemplo ficticio para una universidad:

~~~dotenv
NODE_ENV=production
HOST=127.0.0.1
PORT=3001
TRUST_PROXY=loopback

DATABASE_URL="postgresql://satisfaccion_app:CLAVE_URL_ENCODED@postgres.interno.univ.edu:5432/satisfaccion?schema=public"
DATABASE_POOL_MAX=10
REDIS_URL="redis://:CLAVE_REDIS_URL_ENCODED@redis.interno.univ.edu:6379/0"

JWT_SECRET=PEGAR_SECRETO_ALEATORIO_1
CSRF_SECRET=PEGAR_SECRETO_ALEATORIO_DISTINTO
ADMIN_WEB_ORIGINS=https://satisfaccion.univ.edu

# Opcional; recomendado en una instalación nueva y debe mantenerse estable.
# INTEGRATION_API_KEY_ENCRYPTION_SECRET=OTRO_SECRETO_ALEATORIO
# WIDGET_API_URL=https://api.univ.edu
# WIDGET_SDK_URL=https://cdn.univ.edu/widget.js
~~~

En la URL de PostgreSQL, codifica como URL los caracteres especiales de usuario o contraseña. Usa el host y la política SSL que confirme el administrador: no añadas sslmode=require si el servidor no admite TLS. Si Redis usa TLS, la URL debe comenzar con rediss://.

Genera secretos nuevos, distintos entre sí y también distintos de los de desarrollo. Este comando genera uno; ejecútalo por separado para JWT_SECRET y CSRF_SECRET:

~~~bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
~~~

CSRF_SECRET debe ser Base64URL y representar al menos 32 bytes. Protege el archivo y permite leerlo al usuario del servicio:

~~~bash
chmod 600 apps/api/.env
~~~

El archivo debe pertenecer al usuario del servicio del paso 6, para que ese usuario pueda leerlo.

No copies el ejemplo ficticio literalmente: la API rechazará secretos vacíos o inválidos.

## 4. Compilar la API y el panel

Desde /opt/proyectoservice:

~~~bash
pnpm --filter @satisfaccion/api build
pnpm --filter @satisfaccion/web-vite build
~~~

La API de producción queda en apps/api/dist-release; el panel estático queda en apps/web-vite/dist.

## 5. Aplicar las migraciones a la base elegida

Primero comprueba el destino y el estado:

~~~bash
pnpm --filter @satisfaccion/api exec prisma migrate status
~~~

Confirma que esa conexión apunta a la base de producción correcta. Después aplica las migraciones:

~~~bash
pnpm --filter @satisfaccion/api exec prisma migrate deploy
~~~

Este comando aplica migraciones pendientes; no borra la base. La migración inicial crea las tablas del proyecto, así que úsalo directamente solo si la base está vacía o su historial Prisma ya corresponde a estas migraciones. Si la base ya tiene tablas o datos sin historial Prisma, detente: el área técnica debe revisar y preparar un baseline antes de continuar.

La base Neon que se preparó durante desarrollo es independiente. Estas migraciones deben ejecutarse de nuevo contra el PostgreSQL que producción vaya a usar.

## 6. Instalar la API como servicio Linux

El siguiente es un ejemplo de unidad systemd. Ajusta la ruta de Node a la salida de command -v node. El usuario proyectoservice debe existir y poder leer/ejecutar el código y leer apps/api/.env.

Guarda como /etc/systemd/system/proyectoservice-api.service:

~~~ini
[Unit]
Description=ProyectoService API
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=proyectoservice
WorkingDirectory=/opt/proyectoservice/apps/api
EnvironmentFile=/opt/proyectoservice/apps/api/.env
ExecStart=/usr/bin/node /opt/proyectoservice/apps/api/dist-release/main.js
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
~~~

Activa e inicia el servicio:

~~~bash
sudo systemctl daemon-reload
sudo systemctl enable --now proyectoservice-api
sudo systemctl status proyectoservice-api
sudo journalctl -u proyectoservice-api -f
~~~

La API escucha en el puerto 3001. Con Nginx en el mismo servidor, HOST=127.0.0.1 evita exponer ese puerto directamente.

## 7. Configurar Nginx y publicar el panel

Usa deploy/nginx/same-origin.example.conf como base y cambia:

- server_name admin.example.invalid por el dominio HTTPS aprobado.
- Las rutas de certificado por las entregadas por la universidad.
- root /srv/proyectoservice/web por la ruta real donde publicarás el panel.
- El origen vacío de admin_csrf_bootstrap_origin por el mismo dominio del panel.

Publica el contenido de apps/web-vite/dist en la ruta configurada en root. Con el ejemplo incluido:

~~~bash
sudo mkdir -p /srv/proyectoservice/web
sudo cp -a apps/web-vite/dist/. /srv/proyectoservice/web/
~~~

El ejemplo apunta a una API Node local en 127.0.0.1:3001 y reenvía las conexiones WebSocket de Socket.IO.

Valida y recarga Nginx:

~~~bash
sudo nginx -t
sudo systemctl reload nginx
curl -I https://satisfaccion.univ.edu
~~~

El firewall público debe permitir solo HTTPS (y HTTP si se usa para redirigir a HTTPS). No expongas PostgreSQL, Redis ni el puerto 3001 a Internet.

## 8. Crear el primer administrador

Después de compilar la API y aplicar las migraciones, puedes ingresar los datos en la terminal o configurarlos temporalmente en variables `PRODUCTION_ADMIN_*`. En Windows, prepara el archivo local que está excluido de Git:

~~~powershell
Copy-Item apps/api/.admin-seed-production.example.ps1 apps/api/.admin-seed-production.ps1
~~~

Completa nombre, correo y contraseña en `apps/api/.admin-seed-production.ps1` y ejecútalo desde la raíz:

~~~powershell
.\apps\api\.admin-seed-production.ps1
~~~

En Linux o al usar un gestor de secretos, define estas cuatro variables en la sesión o entorno que ejecuta el comando: `PRODUCTION_ADMIN_FULL_NAME`, `PRODUCTION_ADMIN_EMAIL`, `PRODUCTION_ADMIN_PASSWORD` y `PRODUCTION_ADMIN_PASSWORD_CONFIRMATION`. Si no defines ninguna, el comando pregunta los datos de forma interactiva. No guardes estas variables en el `.env` permanente de la aplicación; elimina el archivo temporal cuando termine.

El comando se ejecuta desde la raíz del repositorio:

~~~bash
pnpm admin:bootstrap:production
~~~

El inicializador exige NODE_ENV=production, comprueba que DATABASE_URL corresponde a una base PostgreSQL, que existen las tablas y que aún no hay administradores. Muestra la base y el host detectados; para continuar debes escribir exactamente CREAR ADMIN NOMBRE_BASE@HOST. Solo permite crear el administrador inicial y no cambia cuentas existentes. Las credenciales no se muestran en pantalla.

No ejecutes este comando desde CI sin terminal interactiva. El comando admin:bootstrap:local sigue siendo exclusivamente para la base local upea_dev.

## 9. Verificar antes de anunciar el sistema

- proyectoservice-api aparece activo y se inicia automáticamente después de reiniciar el servidor.
- Los logs no muestran errores de PostgreSQL ni Redis.
- El panel abre por HTTPS y sus solicitudes /api llegan a la API.
- Las sesiones y WebSockets funcionan detrás del proxy.
- La URL de administrador corresponde al valor configurado en ADMIN_WEB_ORIGINS.
- Existe respaldo de PostgreSQL y un procedimiento de restauración aprobado.

Si el servidor usa Windows Server/IIS en lugar de Linux/Nginx, conserva las mismas variables y pasos de compilación/migración; cambia la unidad systemd y el proxy por los mecanismos institucionales de Windows.
