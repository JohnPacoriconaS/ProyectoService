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

El ejemplo supone Linux, Node.js 22.12 o posterior, Corepack y Git. Usa pnpm `12.18.0`, fijado por el repositorio. Consulta los requisitos actuales de [NestJS](https://docs.nestjs.com/deployment).

~~~bash
node --version
corepack --version
git --version
~~~

El área de servidores debe instalar una versión de Node compatible con NestJS y Vite, y habilitar pnpm 12.18.0 según el packageManager del repositorio.

Clona la versión aprobada del proyecto. Cambia la URL, la rama y la ruta por las que te entregue el equipo:

~~~bash
git clone --branch main https://git.universidad.edu/sistemas/ProyectoService.git /opt/proyectoservice
cd /opt/proyectoservice
corepack enable
corepack prepare pnpm@12.18.0 --activate
pnpm install --frozen-lockfile
~~~

No subas apps/api/.env, contraseñas ni archivos de secretos al repositorio.

Si el repositorio es privado, configura primero una clave SSH de despliegue o el mecanismo aprobado por la institución. No pongas contraseñas o tokens Git directamente en la URL del comando.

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

Este proceso crea **solo el primer administrador**. Hazlo después de aplicar migraciones, con la API compilada y con `apps/api/.env` apuntando a la base de producción correcta. El script se detiene si la base es `upea_dev`/`upea_test`, faltan las tablas o ya existe un administrador.

### 8.1 Crear el administrador en Linux

Ejecuta el bootstrap desde la raíz del repositorio y con el usuario de servicio que puede leer `apps/api/.env`:

~~~bash
cd /opt/proyectoservice
sudo -u proyectoservice -H pnpm admin:bootstrap:production
~~~

Si `pnpm` no está en el `PATH` de `proyectoservice`, abre una shell como ese usuario, activa Corepack y ejecuta el comando desde `/opt/proyectoservice`:

~~~bash
sudo -u proyectoservice -H bash
cd /opt/proyectoservice
corepack pnpm admin:bootstrap:production
~~~

El asistente va paso por paso:

1. **Comprueba el destino.** Muestra el nombre de la base y el host, pero oculta la URL completa y las credenciales. Verifica que sea la base de producción esperada.
2. **Confirma el destino.** Copia exactamente la frase que imprime, con el formato `CREAR ADMIN nombre_base@host`, y escríbela en la terminal. Si no coincide, no se crea ninguna cuenta.
3. **Escribe el nombre completo** que se verá en el panel.
4. **Escribe el correo** que se usará para iniciar sesión. El sistema lo guarda en minúsculas.
5. **Escribe la contraseña dos veces.** Debe tener entre 16 y 128 caracteres; no se muestran los caracteres mientras escribes.
6. Espera `Administrador inicial de producción creado. No se mostraron las credenciales.`

Ejemplo de la secuencia (la frase de confirmación real la genera el programa según el destino conectado):

~~~text
Destino: base satisfaccion, servidor postgres.interno.univ.edu:5432
Para continuar, escribe exactamente "CREAR ADMIN satisfaccion@postgres.interno.univ.edu":
Nombre completo del administrador: Nombre Apellido
Correo del administrador: admin@universidad.edu
Nueva contraseña (16-128 caracteres): [escritura oculta]
Repita la contraseña: [escritura oculta]
Administrador inicial de producción creado. No se mostraron las credenciales.
~~~

Inicia sesión en `https://admin.univ.edu/admin` (reemplaza el dominio por el configurado en Nginx) usando ese correo y contraseña. Guarda las credenciales en el gestor institucional. No las agregues a Git, al `.env` permanente ni a comandos visibles en el historial.

Si el comando informa que ya hay administradores, no borres la cuenta ni vuelvas a ejecutar el bootstrap: está diseñado únicamente para la primera cuenta.

### 8.2 Windows Server: alternativa con PowerShell

Si producción usa Windows Server y la institución habilitó PowerShell, prepara el archivo local excluido de Git:

~~~powershell
Copy-Item apps/api/.admin-seed-production.example.ps1 apps/api/.admin-seed-production.ps1
~~~

Completa los cuatro valores en `apps/api/.admin-seed-production.ps1` y ejecútalo desde la raíz:

~~~powershell
.\apps\api\.admin-seed-production.ps1
~~~

Este archivo guarda la contraseña en texto: limita su acceso y elimínalo inmediatamente después. El script todavía exige confirmar en una terminal el destino de producción. No guardes las cuatro variables `PRODUCTION_ADMIN_*` en el `.env` permanente ni ejecutes este proceso desde CI sin terminal interactiva. El comando `admin:bootstrap:local` es exclusivamente para `upea_dev`.

## 9. Verificar antes de anunciar el sistema

- proyectoservice-api aparece activo y se inicia automáticamente después de reiniciar el servidor.
- Los logs no muestran errores de PostgreSQL ni Redis.
- El panel abre por HTTPS y sus solicitudes /api llegan a la API.
- Las sesiones y WebSockets funcionan detrás del proxy.
- La URL de administrador corresponde al valor configurado en ADMIN_WEB_ORIGINS.
- Existe respaldo de PostgreSQL y un procedimiento de restauración aprobado.

Si el servidor usa Windows Server/IIS en lugar de Linux/Nginx, conserva las mismas variables y pasos de compilación/migración; cambia la unidad systemd y el proxy por los mecanismos institucionales de Windows.

## Actualizar una versión ya desplegada

Haz el despliegue desde una versión/tag revisado. Antes de aplicar cambios de esquema, confirma que existe un respaldo reciente de PostgreSQL y que se puede restaurar. Luego, desde la carpeta del repositorio:

~~~bash
cd /opt/proyectoservice
git fetch --tags
git checkout <TAG_O_COMMIT_APROBADO>
pnpm install --frozen-lockfile
pnpm --filter @satisfaccion/api build
pnpm --filter @satisfaccion/web-vite build
pnpm --filter @satisfaccion/api exec prisma migrate status
pnpm --filter @satisfaccion/api exec prisma migrate deploy
sudo systemctl restart proyectoservice-api
sudo systemctl status proyectoservice-api
sudo journalctl -u proyectoservice-api -n 100 --no-pager
~~~

Publica los archivos nuevos de `apps/web-vite/dist` en la ruta configurada en Nginx y recarga el proxy después de validar su configuración:

~~~bash
sudo cp -a apps/web-vite/dist/. /srv/proyectoservice/web/
sudo nginx -t
sudo systemctl reload nginx
~~~

Si `migrate status` reporta una base distinta de la esperada, migraciones fallidas o un historial que no coincide, detén el despliegue y revisa la conexión antes de continuar. No uses `migrate reset` en producción.
