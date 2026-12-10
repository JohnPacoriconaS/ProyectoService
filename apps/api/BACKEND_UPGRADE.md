# API: integración y operación

La API está integrada en el monorepo en `apps/api`; sus dependencias se administran desde la raíz con pnpm. Esta versión conserva el modelo de varias integraciones por sistema que ya usa el monorepo.

## Cambios integrados

- El registro de estudiantes asocia cada cuenta a la integración que la autenticó. Un código institucional ya vinculado a otra integración no se puede reclamar desde otra credencial.
- El token de estudiante se valida contra su `integrationId` exacto.
- Helmet añade cabeceras HTTP de seguridad y Nest limita solicitudes a 120 por minuto por proceso, con límites de 20 por minuto para emitir tokens de estudiante y 10 por minuto para tokens anónimos del widget.
- Socket.IO expone el namespace `/admin-live`. Requiere un JWT administrativo válido y un administrador activo. Tras guardar una evaluación, publica `evaluation.submitted`.
- `REDIS_URL` es opcional. Con Redis, tanto los eventos Socket.IO como los contadores de throttling se comparten entre instancias. Sin Redis, ambos operan localmente a una instancia.
- El throttling Redis actualiza ventanas deslizantes con un script Lua atómico. Si Redis está configurado pero falla, las solicitudes limitadas responden `503`; no se degrada silenciosamente a contadores locales.
- `TRUST_PROXY` es opcional y debe configurarse solo con la dirección o el rango de los proxies confiables. Por defecto Express no confía en `X-Forwarded-For`.
- La búsqueda de sistemas admite el parámetro `q` y utiliza el esquema compartido del monorepo.

## Configuración

Copia `apps/api/.env.example` a `apps/api/.env` y completa los valores de PostgreSQL y JWT. No compartas `.env` ni guardes credenciales reales en `.env.example`.

Para ejecutar varias instancias, configura Redis y el mismo `REDIS_URL` en todas. Cada instancia comparte tanto eventos Socket.IO como límites de solicitudes.

Desde la raíz del monorepo:

```bash
pnpm install
pnpm --filter @satisfaccion/api dev
```

## Cliente administrativo

Conecta al namespace `/admin-live` del host de la API y envía el JWT administrativo en `auth.token` durante el handshake. Escucha `evaluation.submitted` y vuelve a consultar los datos mediante REST al reconectar; PostgreSQL sigue siendo la fuente de verdad.

```ts
import { io } from 'socket.io-client';

const socket = io(`${API_URL}/admin-live`, {
  auth: { token: adminAccessToken },
  transports: ['websocket'],
});

socket.on('evaluation.submitted', (event) => {
  // Actualiza el panel y vuelve a consultar sus métricas por REST.
});
```

## Datos existentes

El esquema del monorepo permite varias integraciones por sistema; se conserva ese esquema y sus migraciones. Si hay estudiantes históricos con `integrationId` vacío, se vinculan a la integración al registrarse nuevamente con su código institucional. Antes de producción, aplica migraciones en staging y realiza una copia de seguridad de la base de datos.
