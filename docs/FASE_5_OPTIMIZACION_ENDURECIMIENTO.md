# ProyectoService — Fase 5: optimización y endurecimiento

> **Nota de vigencia:** documento historico. El flujo local fue sustituido por la Fase 7; scripts que dependian de `upea_test` o del modelo `Student` quedaron archivados y no deben ejecutarse. Consulta `FASE_7_REESTRUCTURACION_FINAL.md` y la guia vigente de integracion para el estado actual.


**Fecha:** 7 de diciembre de 2026  
**Estado:** verificaciones técnicas completadas con línea base actual; migración de índices pendiente por falta de migraciones históricas auténticas.

## 1. Estado inicial y alcance

La inspección encontró listados con paginación por desplazamiento, consultas que recuperaban columnas innecesarias, recarga de la allowlist CORS mediante transferencia de arrays completos a Node, rate limiting con identidad principalmente por IP, y un SDK/API que podía traducir conflictos de serialización de Prisma 7 en errores 500. Los reportes ya usaban agregaciones de PostgreSQL; no se reemplazó esa lógica por lecturas masivas.

El panel ya cargaba sus vistas administrativas de forma diferida. La vista de reportes importaba jsPDF de manera estática, por lo que el generador PDF viajaba con la vista aunque el usuario no exportara. El SDK ya aislaba el widget con Shadow DOM, mantenía JWT en memoria, aceptaba proveedor asíncrono y tenía destrucción y reintento único ante 401; no se duplicó ni reemplazó esa funcionalidad.

Todos los ensayos con persistencia utilizaron PostgreSQL local `upea_test` con el rol `upea_test`, y Redis local autenticado. No se conectó a `upea_dev` ni a PostgreSQL administrado. Las migraciones no fueron ejecutadas.

## 2. Implementación

### Consultas y paginación

- Los esquemas compartidos limitan cada página a 100 elementos, limitan el número máximo de página y aceptan cursor UUID validado.
- Sistemas, integraciones, auditoría e historiales admiten cursor con orden estable por fecha e identificador, consulta de look-ahead y campos de respuesta aditivos `nextCursor` / `hasMore`. Se conserva la metadata y el modo offset anterior para clientes existentes.
- Las consultas de sistemas, integración, auditoría, configuración y elegibilidad seleccionan solo los campos necesarios. Los conteos paralelos mantienen la metadata compatible; el cursor evita offsets crecientes, pero no elimina el coste del `count`.
- La validación de API key de integración evita recuperar el hash almacenado y selecciona únicamente la identidad y el estado necesarios.
- Las comprobaciones de elegibilidad de widget ejecutan lecturas independientes en paralelo.
- El guard de JWT de estudiante verifica estudiante, integración y sistema mediante una consulta relacional en vez de consultas separadas.
- La allowlist CORS se obtiene con `SELECT DISTINCT` y `unnest` del lado PostgreSQL, manteniendo caché de 30 segundos sin transferir todas las listas de orígenes a Node.
- `ReportsService` ya usaba `aggregate`, `groupBy` y SQL agregado. Se conservó el resultado funcional y se midió esa ruta de servicio.

### Índices

Se añadieron al esquema y a `apps/api/prisma/migrations/20261207150000_query_performance_indexes/migration.sql`:

| Índice | Justificación |
|---|---|
| `EvaluationHistory(answeredAt, id)` | Orden estable y ventanas temporales de historial/reportes. |
| `WidgetInteraction(systemId, action, occurredAt)` | Conteo/consulta de interacciones por sistema, tipo y período. |
| `AuditLog(createdAt, id)` | Paginación y orden estable del log de auditoría. |

El índice simple anterior `AuditLog(createdAt)` se sustituye porque el nuevo índice empieza por la misma columna y cubre el orden estable. `prisma migrate diff` de solo lectura entre `upea_test` y el esquema produjo exactamente esas tres creaciones y el reemplazo del índice simple. `prisma validate` pasó y `migrate status` de la configuración aislada indicó que su línea base está al día. **La migración nueva no se aplicó**: la configuración usada apunta intencionalmente a `prisma/baseline-migrations`, y el árbol normal contiene huecos históricos documentados anteriormente. Para aplicar en un entorno futuro, primero se deben recuperar/verificar las migraciones históricas originales y luego ejecutar la migración por el flujo normal. No se usó `db push`, `migrate reset` ni `migrate resolve`.

### Concurrencia y manejo de errores

- Se añadió `isTransactionWriteConflict()` para reconocer tanto `P2034` como la forma `DriverAdapterError` / `TransactionWriteConflict` emitida por el adaptador PostgreSQL de Prisma 7.
- Evaluaciones, interacciones y registro de estudiantes convierten conflictos serializables en HTTP 409, sin presentar un fallo de concurrencia como error interno 500.
- El registro serializable de estudiantes comunica el conflicto como resultado reintentable por el cliente.
- Middleware asigna un `X-Request-Id` generado por el servidor. El filtro conserva respuestas HTTP esperadas y responde a fallos 5xx con mensaje genérico; los logs identifican tipo de error y request ID, sin texto de excepción, stack de aplicación, tokens, cookies ni credenciales.

### Redis y throttling

- El guard global usa identidad de estudiante/admin verificada y de integración cuando puede comprobarla; las rutas anónimas de widget se limitan por integración. Solicitudes inválidas quedan bajo la limitación de IP y luego se rechazan por sus guards existentes.
- El guard de API key reutiliza la integración ya validada en la solicitud para evitar una segunda consulta.
- El login administrativo conserva límite específico. Emisión de token y widget tienen límites por principal para evitar que una IP compartida bloquee a toda una institución.
- El throttler ahora falla cerrado con 503 si Redis no está configurado, en lugar de usar almacenamiento local por proceso. Redis tiene timeouts de conexión/comando, cola offline desactivada y reintentos limitados con jitter.
- Redis se probó autenticado en el Compose local; Nest y el adaptador Socket.IO iniciaron correctamente. No se modificaron eventos ni contratos de Socket.IO. El evento de evaluación continúa emitiéndose después de confirmar la transacción.

### Frontend y SDK

- jsPDF se carga con `import()` solo al solicitar la exportación. La separación funcional del PDF permanece detrás del route split existente.
- Build Vite antes de este cambio: chunk `reports` 420,24 kB / 136,50 kB gzip.
- Build Vite después: chunk `reports` 21,65 kB / 7,19 kB gzip; chunk independiente `jspdf` 398,93 kB / 129,61 kB gzip, descargado solo al exportar. **Esto reduce la carga de la vista de reportes; no reduce el coste total de generar un PDF.**
- No se modificó el contrato del SDK porque las pruebas existentes ya comprueban triggers, proveedor de token asíncrono, Shadow DOM, ausencia de Web Storage y manejo de fallos. La suite de SDK, su typecheck y build pasaron.

## 3. Archivos modificados o añadidos

- `packages/schemas/src/index.ts`
- `apps/api/src/systems/systems.service.ts`
- `apps/api/src/integrations/integrations.service.ts`
- `apps/api/src/integrations/integrations.controller.ts`
- `apps/api/src/integrations/guards/integration-api-key.guard.ts`
- `apps/api/src/evaluations/evaluations.service.ts`
- `apps/api/src/audit/audit.service.ts`
- `apps/api/src/auth/guards/student-jwt.guard.ts`
- `apps/api/src/main.ts`
- `apps/api/src/app.module.ts`
- `apps/api/src/admin-auth/admin-auth.controller.ts`
- `apps/api/src/redis/redis.service.ts`
- `apps/api/src/redis/principal-throttler.guard.ts` (nuevo)
- `apps/api/src/redis/unavailable-throttler.storage.ts` (nuevo)
- `apps/api/src/http/request-id.middleware.ts` (nuevo)
- `apps/api/src/http/request-id-exception.filter.ts` (nuevo)
- `apps/api/src/prisma/prisma-errors.ts` (nuevo)
- `apps/api/src/prisma/prisma.service.ts`
- `apps/api/prisma/schema.prisma`
- `apps/api/prisma/migrations/20261207150000_query_performance_indexes/migration.sql` (nuevo, pendiente de aplicar)
- `apps/api/package.json`
- `apps/api/.env.example`
- `apps/api/scripts/benchmark-local.mjs` (nuevo)
- `apps/api/scripts/run-benchmark-local.ps1` (nuevo)
- `apps/api/test/performance-hardening.spec.ts` (nuevo)
- `apps/api/test/principal-throttler.guard.spec.ts` (nuevo)
- `apps/api/test/request-id-http.spec.ts` (nuevo)
- `apps/api/test/redis-throttler.storage.spec.ts`
- `apps/api/test/student-jwt-guard.spec.ts`
- `apps/api/test/integrations.service.spec.ts`
- `apps/api/test/evaluations.service.spec.ts`
- `apps/api/test/auth-guard-compatibility.spec.ts`
- `apps/api/test/helpers/admin-http-test-app.ts`
- `apps/web-vite/test/forms-pdf.test.tsx`
- `apps/web-vite/src/features/admin/views/reports.tsx`

No se añadieron dependencias.

## 4. Historial de migraciones

Se inspeccionaron `prisma/schema.prisma`, `prisma/migrations`, `prisma/baseline-migrations`, `prisma-baseline.config.ts`, los respaldos del proyecto, despliegues, referencias locales e historial Git disponible.

Faltan los cuatro archivos SQL originales:

| Migración requerida | Checksum de referencia | Archivo SQL auténtico |
|---|---|---|
| `20261126120000_person_identity_per_system` | `625ffea93c6580db1825532756a32d0bfcb9177350b51829b3e73132737c24f9` | No encontrado |
| `20261126130000_rename_student_to_person` | `d282010a0e8df6207af8041414e16903c5be55bb0889d93dee86b33077eff8b4` | No encontrado |
| `20261126140000_one_integration_per_system` | `6330e778815c21b3856d165754cec1e07a9cb33c87b24d36eceff573b1620d54` | No encontrado |
| `20261126150000_encrypt_integration_api_key` | `289f33e4e003c3df7b0ad9deb563e9023549ff36f7c9c73d48c5cba084a629a9` | No encontrado |

No hay coincidencias de esos nombres en los directorios de migraciones, respaldos SQL/archivos ni artefactos revisados. Los checksums aparecen en informes previos, no en archivos SQL fuente. `git log` de esas rutas no devolvió commits ni ramas locales con los archivos. `baseline-migrations` contiene solo `20261207120000_baseline_current_schema`; representa el esquema actual, no los pasos históricos. En `upea_test`, `_prisma_migrations` contiene solo esa línea base (`780e30708535b0f50f6818a0db69cd8a6d668eca5e4b73dd8a50ec515114630f`); no aparecen las cuatro migraciones faltantes.

La migración nueva `20261207150000_query_performance_indexes/migration.sql` se conserva sin modificaciones y **sigue pendiente**. Prisma validate pasó; el estado de la configuración restringida a `127.0.0.1:55432`, base y rol `upea_test`, confirma únicamente que su línea base está al día. El diff de solo lectura entre base y schema da exactamente: crear `EvaluationHistory(answeredAt,id)` y `WidgetInteraction(systemId,action,occurredAt)`, y sustituir `AuditLog(createdAt)` por `AuditLog(createdAt,id)`. No se aplicó SQL.

Para desbloquear la aplicación, el responsable del entorno debe proporcionar los cuatro `migration.sql` originales desde el respaldo de control de versiones/despliegue y sus metadatos de historia. Después se deben validar los checksums byte a byte, revisar el orden, probar la historia completa en una base desechable nueva y aplicar la migración por el procedimiento Prisma normal en staging. Si el SQL no se recupera, detenerse: no fabricar migraciones ni editar el historial para aparentar que está limpio.

## 5. Línea base backend reproducible

No se encontró una revisión anterior verificable que pueda ejecutarse con el mismo esquema, datos y condiciones. Las mediciones iniciales de esta fase no sirven como comparación A/B: reutilizaban identidades entre escrituras, no separaban los conflictos funcionales y no medían los recursos de los servicios. No se presenta un porcentaje antes/después. Los datos siguientes son una **línea base del estado actual**, con `apps/api/scripts/benchmark-local.mjs` y `run-benchmark-local.ps1`.

El wrapper se limita a `.env.test.local`, comprueba localhost/puerto 55432/base `upea_test`/rol `upea_test`, crea secretos efímeros solo en memoria para iniciar Nest y configura `DATABASE_POOL_MAX=20`. El benchmark vuelve a comprobar `current_database()` y `current_user` antes de escribir. Genera un sistema e integración QA y 411 estudiantes con códigos únicos, obtiene JWT por HTTP y limpia solo los registros generados. La ejecución final confirmó 411 estudiantes retirados, cero códigos propios restantes y el sistema QA eliminado.

La tabla muestra la última ejecución íntegra. p50/p95/p99 y RPS corresponden a las solicitudes del lote. p99 se omite con menos de 100 muestras. Cada lote de escrituras independientes usa estudiantes distintos; la repetición de una misma identidad se mide aparte.

| Operación | Concurrencia/muestras | p50 ms | p95 ms | p99 ms | RPS | HTTP |
|---|---:|---:|---:|---:|---:|---|
| Emisión de token, preparación secuencial | 411 | 23,07 | 32,57 | 43,88 | 40,34 | 411 × 201 |
| GET configuración | 10 | 146,57 | 156,84 | — | 63,25 | 10 × 200 |
| GET elegibilidad | 10 | 110,97 | 119,29 | — | 83,51 | 10 × 200 |
| GET configuración | 50 | 227,69 | 239,52 | — | 200,16 | 50 × 200 |
| GET elegibilidad | 50 | 231,48 | 249,70 | — | 193,20 | 50 × 200 |
| GET configuración | 100 | 557,31 | 604,35 | 604,71 | 161,22 | 100 × 200 |
| GET elegibilidad | 100 | 437,94 | 478,74 | 483,75 | 204,94 | 100 × 200 |
| GET configuración | 250 | 842,60 | 923,42 | 924,24 | 263,47 | 250 × 200 |
| GET elegibilidad | 250 | 1.083,18 | 1.153,74 | 1.155,03 | 214,17 | 250 × 200 |
| POST evaluación, identidades elegibles distintas | 10 | 109,68 | 113,65 | — | 86,94 | 10 × 201 |
| POST evaluación, identidades elegibles distintas | 50 | 360,75 | 438,31 | — | 112,92 | 50 × 201 |
| POST evaluación, identidades elegibles distintas | 100 | 1.000,80 | 1.479,72 | 1.488,89 | 66,83 | 100 × 201 |
| POST evaluación, identidades elegibles distintas | 250 | 1.929,48 | 2.713,38 | 2.778,08 | 89,33 | 250 × 201 |
| POST misma identidad y sesión | 10 | 114,87 | 162,88 | — | 60,92 | 1 × 201, 9 × 409 |

La prueba compartida confirma la regla de frecuencia: una evaluación persiste y las nueve solicitudes repetidas reciben 409 `Todavía no puedes realizar otra evaluación`.

Los listados administrativos y agregados no se midieron como HTTP autenticado porque no había una cuenta administrativa de prueba. Se midieron directamente en las clases de servicio con Prisma, 20 muestras por operación y página de 20 elementos: Systems p50 9,73 ms/p95 17,03 ms; Integrations 10,35/24,20 ms; Audit 10,48/24,45 ms. Reportes directos, 20 muestras: overview 4,51/8,84 ms; reporte por sistema 4,88/7,95 ms; distribución 4,29/7,99 ms; personalizado 8,04/22,22 ms. Esos tiempos no incluyen guard ni red HTTP.

### Recursos de los servicios

Muestreo aproximado de un segundo durante la carga; los contenedores se identificaron por el nombre del Compose ProyectoService.

| Proceso/servicio | CPU medida | Memoria medida |
|---|---:|---:|
| NestJS | 9,297 segundos CPU acumulados en la ventana | RSS inicial 184,86 MB; máximo/final 298,88 MB |
| PostgreSQL | promedio 40,24%; máximo observado 78,54% | máximo observado 102 MB |
| Redis | promedio 6,80%; máximo observado 24,99% | máximo observado 10,89 MB |

CPU de PostgreSQL y Redis son snapshots instantáneos de `docker stats` muestreados aproximadamente cada segundo, no promedios de hardware ni perfiles continuos. Lecturas de listados/reportes se midieron al nivel de servicio; las rutas del widget y las escrituras sí pasaron por HTTP real con Nest, Redis y PostgreSQL locales.
## 6. Verificación ejecutada

- API unitarias: 15 archivos, 94 pruebas aprobadas, incluidos conflictos de adaptador y bloqueo transaccional por estudiante/sistema.
- API HTTP/e2e: 1 archivo, 44 pruebas aprobadas.
- API lint y build: aprobados.
- Prisma validate: aprobado.
- Prisma migrate status aislado: solo la línea base local al día; las cuatro migraciones históricas no están en la tabla local.
- Prisma migrate diff de solo lectura: coincide exactamente con la migración nueva; no aplicada.
- Web Vite typecheck, lint y build: aprobados.
- Web Vite unitarias: 17/17.
- Proxy Vite: 4/4, incluye login/sesión/CSRF/refresh/logout y ausencia de variables secretas en cliente.
- Widget: 5/5 tests, typecheck y build aprobados. Bundle actual: 180,30 kB / 128,35 kB gzip.
- Demo HTTP local de la Fase 4B: ejecutada para preparar identidades del benchmark. El SDK browser/Chrome no se volvió a ejecutar en esta fase porque el SDK no tuvo cambios.
- `node --check apps/api/scripts/benchmark-local.mjs`: aprobado.

La primera carga reveló que SERIALIZABLE causaba conflictos incluso entre estudiantes distintos; el intento inicial de consulta advisory también expuso que Prisma no acepta directamente el tipo PostgreSQL void. Se ajustó la consulta para devolver un booleano, se añadieron bloqueos advisory por clave estudiante/sistema y se limitó el pool del API a 20 conexiones por instancia (configurable entre 1 y 50). La repetición final completó todas las escrituras independientes con HTTP 201 y conservó el rechazo duplicado 1 × 201 / 9 × 409.

## 7. Limpieza e integridad

El nuevo harness crea un fixture aislado propio y en `finally` elimina solo los 411 estudiantes con códigos que generó, junto con sus evaluaciones/historial/interacciones y el sistema e integración propios. Verifica nombre de base y rol antes de borrar y confirma cero estudiantes/cero fixture al final. Las interrupciones anteriores del preparador de la demo dejaron cuatro fixtures conocidos; se limpiaron en transacciones condicionadas por sus códigos exactos, después de verificar identidad de `upea_test` y sus relaciones. No se tocó ninguna otra fila.

## 8. Límites y riesgos pendientes

- Los índices están descritos y revisados contra el diff de `upea_test`, pero aún no están en PostgreSQL; por ello no se atribuyen mejoras de consulta a esos índices.
- La migración normal requiere resolver antes las migraciones históricas faltantes señaladas en la documentación de la fase 4A. No se inventó ni se aplicó SQL histórico.
- La CPU/RSS sí se muestreó durante esta línea base, pero la muestra es corta (~1 s), local y no equivale a un perfil sostenido ni a producción.
- Los listados aún calculan `count` para conservar metadata existente; para tablas enormes puede ser útil una ruta de cursor sin conteo total en una fase compatible separada.
- Los límites por principal requieren revisar métricas y ajustar valores en staging, en especial para integraciones con ritmos muy distintos. El fallback por IP de solicitudes inválidas sigue siendo intencional.
- No se hicieron cambios a Socket.IO ni a la arquitectura del widget porque no se encontró un defecto reproducible que justificara una alteración; la prueba local confirmó el inicio del adaptador Redis.
- No hubo cuenta administrativa de prueba para someter CRUD, PDF vía navegador y cookies administrativas a una carga real. Los reportes se midieron al nivel de servicio; la ruta administrativa quedó cubierta por la suite HTTP con sus mocks.

## 9. Comandos de reproducción

Con Docker local ya disponible, sin recrear volúmenes:

```powershell
docker compose --env-file docker.env.local ps
pnpm.cmd --filter @satisfaccion/api test
pnpm.cmd --filter @satisfaccion/api test:e2e
pnpm.cmd --filter @satisfaccion/api lint
pnpm.cmd --filter @satisfaccion/api build
pnpm.cmd --filter @satisfaccion/web-vite typecheck
pnpm.cmd --filter @satisfaccion/web-vite lint
pnpm.cmd --filter @satisfaccion/web-vite test
pnpm.cmd --filter @satisfaccion/web-vite test:proxy
pnpm.cmd --filter @satisfaccion/web-vite build
pnpm.cmd --filter @satisfaccion/widget test
pnpm.cmd --filter @satisfaccion/widget typecheck
pnpm.cmd --filter @satisfaccion/widget build
```

Para repetir el benchmark de extremo a extremo, con Docker Compose PostgreSQL/Redis local arriba y sin otro proceso escuchando en 3001:

```powershell
pnpm.cmd --filter @satisfaccion/api perf:test:local
```

El wrapper inicia y detiene NestJS con secretos efímeros en memoria; usa únicamente la URL de `.env.test.local` para PostgreSQL y el `docker.env.local` para Redis. El benchmark crea y limpia sus fixtures. Si el proceso se interrumpe a la fuerza, buscar solo el código `P5QA...` y sus estudiantes `p5...` impresos al iniciar, verificar `upea_test`/`upea_test` y limpiar sus dependencias exactas en transacción. Nunca copiar variables de `.env` administrado al comando de prueba.

## 10. Recomendaciones para producción

1. Solicitar al responsable del entorno los cuatro SQL históricos auténticos y verificar sus checksums byte por byte. Hasta entonces, mantener pendiente la migración de índices y no ejecutar migraciones normales. Tras recuperarlos, validar historia completa en base descartable y staging; medir planes `EXPLAIN (ANALYZE, BUFFERS)`.
2. Repetir benchmarks con volumen representativo, varias instancias API, telemetría de servidor y mezcla real de lecturas/escrituras.
3. Ajustar rate limits con métricas de integraciones y una prueba controlada multi-instancia.
4. Vigilar tiempo de espera del pool de PostgreSQL y el throughput de escrituras; dimensionar `DATABASE_POOL_MAX` por el límite de conexiones total del servidor y número de instancias. Los bloqueos advisory serializan por estudiante/sistema.
5. Medir el coste de generación PDF y su memoria en navegadores soportados; la división de chunk difiere la carga, pero no reduce ese coste al exportar.

## 11. Resultado

La implementación y las verificaciones de la Fase 5 quedaron cerradas con una línea base reproducible del estado actual; no existe versión anterior auténtica para comparar antes/después. La carga 10/50/100/250 se realizó contra servicios locales y escrituras elegibles independientes, se midieron recursos de Nest/PostgreSQL/Redis y se confirmó el control de duplicados. La migración de índices no se aplicó porque faltan cuatro migraciones históricas y ninguna fuente auténtica apareció en el repositorio, respaldos o Git. Por eso no se afirma que esos índices estén activos ni que el historial de producción esté resuelto. Puede cerrarse la Fase 5 como trabajo de código y validación, dejando como bloqueo explícito para despliegue la recuperación de la historia SQL y la aplicación normal de la migración en staging.
