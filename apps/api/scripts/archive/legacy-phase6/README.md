# Scripts historicos de Fase 5/6

Los scripts de este directorio se conservaron como evidencia y referencia historica, pero no pertenecen al flujo activo de pruebas. Dependian de `upea_test`, del modelo `Student` y de un esquema anterior. No ejecutarlos contra `upea_dev` ni con una URL externa.

Las suites vigentes estan en `apps/api/test` y se ejecutan con `pnpm.cmd --filter @satisfaccion/api test` y `test:e2e`. La validacion real de navegador de Fase 7 usa `apps/api/scripts/phase-real-browser-flow.mjs`, que crea y elimina una base temporal con nombre aleatorio en PostgreSQL local y comprueba la identidad conectada antes de operar.
