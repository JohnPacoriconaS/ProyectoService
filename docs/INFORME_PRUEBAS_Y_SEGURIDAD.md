# Informe de pruebas y seguridad

**Fecha:** 10 de diciembre de 2026  
**Proyecto:** ProyectoService  
**Alcance:** API NestJS, panel React/Vite, SDK del widget, dependencias y configuración local.

## Estado

La batería automatizada disponible pasa y las auditorías de dependencias de producción y desarrollo no reportan vulnerabilidades conocidas. La prueba real del widget queda pendiente porque requiere un entorno demo configurado con `WIDGET_DEMO_URL`. Esto no sustituye una prueba de penetración ni una validación del despliegue público.

| Área | Resultado |
|---|---|
| API, pruebas unitarias | 107 aprobadas en 18 archivos |
| API, HTTP/e2e | 44 aprobadas; usa proveedores simulados y no ejercita PostgreSQL real |
| Panel, pruebas unitarias | 17 aprobadas en 7 archivos |
| Panel, navegador | 1 auditoría visual y funcional aprobada con API simulada |
| SDK del widget | 6 pruebas aprobadas |
| Proxy y sesión | 4 pruebas aprobadas |
| Compilaciones y tipos | API, panel y widget correctos |
| Lint | API y panel correctos |
| `pnpm audit` / `pnpm audit --prod` | Sin vulnerabilidades conocidas |
| `pnpm peers check` | Sin incompatibilidades |
| Pruebas del widget contra API real | 5 omitidas: falta `WIDGET_DEMO_URL` |

## Correcciones aplicadas

- Se actualizaron las dependencias transitivas vulnerables y se verificó el lockfile. También se actualizó `@nestjs/event-emitter` a una versión compatible con NestJS 12; `pnpm peers check` ya no reporta incompatibilidades.
- El build de producción de Nest ahora escribe en `apps/api/dist-release`; `nest start --watch` conserva su salida de desarrollo en `dist`. El watcher y el build dejan de borrar o pisar la misma carpeta, causa del error `Cannot find module ... dist/main`.
- En desarrollo, el limitador HTTP usa un almacenamiento local acotado cuando Redis no está configurado. En producción `REDIS_URL` es obligatorio y la API comprueba configuración y conexión Redis antes de escuchar solicitudes.
- Los fallos de acceso administrativo se comparten por Redis cuando está configurado; las claves guardadas en Redis contienen hashes de la IP y del correo, no sus valores directos. El fallback en memoria queda limitado al modo sin Redis.
- Playwright reutiliza un servidor Vite que ya esté activo, evitando que la auditoría de navegador falle por el puerto 5173 ocupado.

## Verificación del error de Nest

Tras compilar la API en la salida aislada, el proceso local activo respondió `200` tanto en `http://127.0.0.1:3001/widget-config` como en `http://localhost:5173`. La separación de carpetas elimina la condición que provocaba el intento de cargar `dist/main` durante el build. No se hizo una prueba de carga concurrente del watcher y compilador en esta ejecución.

También se verificó que `NODE_ENV=production` sin `REDIS_URL` detiene el arranque durante la validación, antes de abrir el puerto.

## Requisitos que QA debe validar en su entorno

- Configurar `NODE_ENV=production`, `REDIS_URL`, TLS HTTPS y `TRUST_PROXY` con los proxies reales de confianza. Redis ausente o inaccesible debe impedir el arranque de producción, en vez de dejar una API parcialmente disponible.
- Mantener `JWT_SECRET` y `CSRF_SECRET` aleatorios, distintos y fuera del repositorio. Para una instalación nueva, definir `INTEGRATION_API_KEY_ENCRYPTION_SECRET` independiente y estable. En una instalación existente, no cambiar el valor efectivo de cifrado hasta migrar las API keys almacenadas; hoy el sistema no ofrece re-cifrado automático.
- Ejecutar los flujos del widget con `WIDGET_DEMO_URL` y una base aislada: inicio de sesión, cierre, fin de tarea/formulario, frecuencia, repetición, omisión y expiración del token.
- Probar migraciones, restauración de backups, carga y DAST antes del despliegue público. Estas verificaciones no se ejecutaron aquí.

## Límites de esta revisión

Las pruebas HTTP y unitarias usan mocks; no se escribieron datos de negocio en PostgreSQL durante esta revisión. No se ejecutaron escaneo DAST, fuzzing, carga ni pruebas contra un dominio público. “Sin vulnerabilidades conocidas” describe el resultado actual de `pnpm audit`; no garantiza ausencia de fallos desconocidos ni reemplaza una auditoría externa.
