# ProyectoService

Monorepo del sistema de satisfacción. La API única del proyecto está en `apps/api`.

## Aplicaciones y paquetes

- `apps/api`: API NestJS, Prisma, autenticación, integraciones y eventos en tiempo real.
- `apps/web-vite`: panel administrativo React 19 + Vite 8.
- `apps/widget`: widget de satisfacción.
- `packages`: esquemas, tipos y clientes compartidos.

## Inicio

Instala las dependencias desde esta carpeta con `pnpm install`. Configura `apps/api/.env` a partir de `apps/api/.env.example`. Inicia el panel con `pnpm --filter @satisfaccion/web-vite dev` y la API con `pnpm --filter @satisfaccion/api start:dev` en otra terminal. Vite escucha en `http://localhost:5173` y reenvía `/api` a `http://localhost:3001`; para cambiar el destino, configura `API_PROXY_TARGET` en el proceso de Vite (no uses una variable `VITE_*` para secretos).

Para producir los archivos del panel, ejecuta `pnpm --filter @satisfaccion/web-vite build`. Sirve `apps/web-vite/dist` detrás del proxy HTTPS de producción definido como ejemplo en `deploy/nginx/same-origin.example.conf`; el servicio NestJS permanece separado.

Para distribuir eventos de tiempo real entre varias instancias de la API, configura `REDIS_URL`. Sin Redis, Socket.IO funciona en una sola instancia.

## Preparar la integracion para una aplicacion externa

El instalador genera archivos para Laravel, CodeIgniter 3, CodeIgniter 4, Next.js o NestJS dentro de una carpeta nueva y aislada en el proyecto destino. No modifica archivos existentes, instala dependencias ni toca la autenticacion o la base de datos. Requiere Node.js 24.

```powershell
pnpm integration:install -- --framework laravel --target "C:\ruta\a\mi-aplicacion" --api-url https://api.ejemplo.edu --sdk-url https://cdn.ejemplo.edu/widget.js
```

Revisa el `README.md` que crea el instalador y conecta manualmente la ruta con la autenticacion actual de la aplicacion anfitriona. No pases la API key en el comando: agregala luego al gestor de secretos del servidor. La guia completa esta en [FASE7_GUIA_INTEGRACION_SISTEMAS.md](docs/FASE7_GUIA_INTEGRACION_SISTEMAS.md).

## Producción sin Docker

Guía y plantilla de variables para ejecutar el sistema en un servidor institucional: [docs/PRODUCCION_SIN_DOCKER.md](docs/PRODUCCION_SIN_DOCKER.md) y [deploy/production.env.example](deploy/production.env.example).

## Infraestructura local

Guía para instalar el sistema local y crear el primer administrador: [docs/INSTALACION_LOCAL_Y_ADMIN.md](docs/INSTALACION_LOCAL_Y_ADMIN.md).

PostgreSQL y Redis de desarrollo se levantan con `pnpm infra:up` y se detienen con `pnpm infra:down`. La configuración está en [DOCKER_INFRASTRUCTURE_UPEA.md](DOCKER_INFRASTRUCTURE_UPEA.md); los contenedores usan datos persistentes y no ejecutan migraciones.
