# Widget SDK: demo local de integracion

Esta demo es una aplicacion HTML independiente que simula un sistema institucional. Usa el SDK real, llama al backend local y conserva la API key solo en el proceso Node de la demo. No incorpora el login institucional real.

## Iniciar backend y panel

1. En una terminal, inicia PostgreSQL, Redis, NestJS y Vite:

   ```powershell
   pnpm.cmd start:local
   ```

2. Si `upea_dev` aun no tiene administrador, abre otra terminal y ejecuta `pnpm.cmd admin:bootstrap:local`. La contrasena se introduce de forma interactiva y no se muestra.

3. Abre `http://localhost:5173`, inicia sesion, crea un sistema y registra su integracion. Copia la API key una sola vez y conserva el `integrationId` mostrado por la respuesta de creacion. No pongas esa clave en el frontend.

## Construir y ejecutar la demo

En otra terminal, compila el SDK y define las credenciales unicamente en el entorno del servidor local:

```powershell
pnpm.cmd --filter @satisfaccion/widget build
$env:DEMO_API_URL = 'http://127.0.0.1:3001'
$env:DEMO_PORT = '4174'
$env:DEMO_INTEGRATION_KEYS = '{"LOGIN":{"apiKey":"<API_KEY_LOCAL>","integrationId":"<INTEGRATION_UUID>"}}'
pnpm.cmd --filter @satisfaccion/widget demo
```

Abre `http://127.0.0.1:4174/?scenario=LOGIN`. La API key es un secreto del servidor; nunca debe usar un prefijo `VITE_`, entrar en el bundle, enviarse al navegador ni guardarse en el repositorio.

La demo tiene escenarios `LOGIN`, `LOGOUT`, `DURING` y `MANUAL`. Cada escenario debe apuntar a una integracion y una configuracion apropiadas. Como el modelo permite una integracion por sistema, registra sistemas e integraciones separados para escenarios diferentes. Pasa sus valores al proceso `DEMO_INTEGRATION_KEYS` en memoria, por ejemplo como un objeto con las cuatro propiedades `LOGIN`, `LOGOUT`, `DURING` y `MANUAL`.

## Flujo probado

- El formulario representa una identidad externa de prueba y se comunica solo con el servidor demo.
- El servidor crea la firma HMAC-SHA256 y solicita el token temporal a `POST /integrations/token`.
- La firma usa `POST`, el path exacto, timestamp Unix en segundos, nonce aleatorio y SHA-256 del cuerpo HTTP sin transformar; cada campo se separa por un salto de linea y se firma el texto canonico con HMAC-SHA256 usando la API key.
- La API key no se envia al navegador. El token de widget se mantiene en memoria y vence segun el TTL configurado.
- Al cerrar sesion, el servidor demo firma `POST /integrations/session/revoke`; NestJS revoca las sesiones del usuario dentro de esa integracion y, cuando esta configurado, deja una obligacion persistente.
- El SDK consulta configuracion y elegibilidad, carga su interfaz solo cuando se puede mostrar y registra interacciones y respuestas por los endpoints de evaluaciones.

La identidad que escribe el formulario es solo un dato simulado de QA. En un sistema UPEA real, el backend debe obtener `externalUserId` de la sesion institucional ya autenticada y firmar la solicitud desde el servidor. Nunca se debe confiar en un identificador enviado directamente por el navegador.

Esta demo esta enlazada a loopback para desarrollo. No la expongas a Internet. No uses una API key de produccion en este proceso, y no incluyas tokens, cookies ni claves en logs.
