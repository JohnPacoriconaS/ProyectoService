# Guia de integracion de sistemas institucionales

## 1. Registrar una integracion

1. Un administrador inicia el panel React + Vite y crea un sistema en **Sistemas**.
2. En **Integraciones**, registra una integracion para ese sistema y agrega los origenes HTTPS desde los que se servira el widget.
3. El panel muestra una API key `sat_...` una sola vez. Copiala al gestor de secretos del backend externo. No la guardes en variables `VITE_*`, HTML, JavaScript publico ni repositorio.
4. Cada sistema tiene una integracion. Las identidades se separan por la clave `(integrationId, externalUserId)`; dos sistemas pueden usar el mismo identificador externo sin compartir el registro de usuario.

La API key se conserva como hash para validacion. Rotarla reemplaza la clave anterior de inmediato; actualiza el secreto del sistema externo antes de reanudar llamadas.

## 1.1 Preparar archivos sin modificar la aplicacion anfitriona

Desde la raiz de este repositorio puedes generar los archivos para el framework destino:

```powershell
pnpm integration:install -- --framework laravel --target "C:\ruta\a\la-aplicacion" --api-url https://api.ejemplo.edu --sdk-url https://cdn.ejemplo.edu/widget.js
```

Usa `codeigniter` para CodeIgniter 4, `codeigniter3` para CodeIgniter 3, o `next` y `nestjs` para los otros frameworks. El comando solo crea una carpeta nueva `satisfaccion-integration` dentro de la ruta indicada. Si esa carpeta ya existe, se detiene sin sobrescribirla. No edita rutas, archivos `.env`, dependencias, autenticacion ni base de datos. Tampoco recibe ni escribe la API key: completala en el gestor privado de secretos del servidor.

Abre el `README.md` generado y revisa los bloques antes de copiarlos. Debes conectar la ruta a la autenticacion que ya usa la aplicacion. `bindHostActions` detecta LOGIN cuando la pagina autenticada puede emitir el token, intercepta salidas reconocibles e intercepta solo formularios o botones marcados con `data-satisfaccion-manual`. Los formularios comunes conservan su comportamiento. Usa `data-satisfaccion-logout` si una salida no se detecta por ruta o texto y `data-satisfaccion-ignore` para excluir controles. Para tareas AJAX, dispara `satisfaccion:tarea-finalizada` desde el callback de guardado exitoso; un evento no sobrevive a una recarga completa. Para logout JavaScript personalizado, enlaza los hooks manualmente.

## 1.2 Publicar el archivo del widget

El directorio `apps/widget/dist/` contiene el SDK del navegador en un solo archivo: `widget.js`. La compilacion integra la interfaz para evitar 404 por chunks auxiliares con nombres versionados.

Hay dos opciones para alojar esos archivos:

1. **En el mismo sistema CodeIgniter:** copia `apps/widget/dist/widget.js` a una carpeta publica, por ejemplo `public/assets/satisfaccion/widget.js`. Usa como `--sdk-url` o URL del widget `https://sistema.ejemplo.edu/assets/satisfaccion/widget.js`.
2. **En un servidor estatico o CDN:** sube `widget.js` a la ruta del CDN. Usa la URL HTTPS del archivo, por ejemplo `https://cdn.ejemplo.edu/satisfaccion/widget.js`. Configura CORS para permitir el origen HTTPS del sistema externo, porque el navegador carga el SDK como modulo.

En ambos casos, reemplaza `widget.js` despues de cada compilacion. El `sdk-url` se usa en el bloque de inicializacion que genera el panel o el instalador.

## 1.3 Ajustes para CodeIgniter 3

En el panel, selecciona **CodeIgniter 3**. El controlador generado es para `application/controllers/SatisfaccionWidget.php`, la ruta va en `application/config/routes.php` y la configuracion de servicio en `application/config/satisfaccion.php`. Configura `SATISFACCION_API_URL`, `SATISFACCION_INTEGRATION_ID` y `SATISFACCION_API_KEY` en el entorno de PHP-FPM o Apache para que `getenv()` las lea. No pongas la API key en una vista.

El ejemplo toma el identificador desde `$this->session->userdata('user_id')`; reemplaza esa clave por la que tu login ya guarda. Habilita CSRF en `application/config/config.php`, agrega al layout autenticado las metas `csrf-token-name` y `csrf-token` que muestra el panel, y conserva el token en la solicitud al endpoint local. La ruta del widget se debe proteger con la misma sesion institucional.

Genera el paquete aislado con `--framework codeigniter3`. El archivo `widget-init.html` usa el endpoint local `/api/satisfaccion/user-token`; copia sus bloques al layout autenticado y conecta los hooks con el login, logout y cierre de tarea reales.

### Mostrar MANUAL despues de guardar una tarea por AJAX

En el formulario de tarea, agrega `data-satisfaccion-ignore` para que el SDK no pause el guardado antes de enviarlo:

```html
<form id="guardar_nuevo_informe" method="post" data-satisfaccion-ignore>
  <!-- campos del formulario -->
</form>
```

En el JavaScript que ya envia ese formulario, dispara el evento solamente dentro del callback que confirma que el guardado tuvo exito:

```javascript
success: function (respuesta) {
  // Conserva aqui el manejo actual de la respuesta y del modal.
  window.dispatchEvent(new Event("satisfaccion:tarea-finalizada"));
}
```

El listener incluido en `widget-init.html` espera un segundo y llama a `onManual(context)`. No agregues `data-satisfaccion-manual` al formulario en este flujo, porque ese atributo muestra la encuesta antes de enviar el formulario. Si el formulario hace un POST normal y recarga la pagina, no hay callback AJAX en el navegador: para saber que el servidor guardo correctamente, la respuesta debe incluir una señal de exito o el formulario debe enviarse por AJAX.

### Nombre y codigo del usuario en el panel

El panel muestra el `externalUserId` como codigo y el nombre completo si la integracion lo envia. En la plantilla CI3, configura `SATISFACCION_USER_NAME_SESSION_KEY` con la clave real donde el login guarda el nombre; por defecto usa `full_name`. El nombre se envia al emitir el token y se actualiza en el registro del usuario. Las respuestas antiguas sin nombre apareceran como "Nombre no registrado" hasta que ese usuario vuelva a autenticarse y el backend reciba su nombre.

## 2. Contrato HTTPS servidor a servidor

Los endpoints para emitir y revocar sesiones son:

- `POST /integrations/token`
- `POST /integrations/session/revoke`

Ambos requieren `x-api-key`, `x-request-timestamp`, `x-request-nonce` y `x-request-signature`. La API key identifica la integracion; el body debe llevar el mismo `integrationId`.

La firma HMAC-SHA256 usa el secreto de API key y este texto canonico, codificado UTF-8:

```text
METHOD_EN_MAYUSCULAS\n
PATH_SIN_QUERY\n
TIMESTAMP_UNIX_EN_SEGUNDOS\n
NONCE\n
SHA256_HEX_DEL_BODY_HTTP_EXACTO
```

No hay salto de linea despues del hash final. La firma se envia como 64 caracteres hexadecimales. El body debe ser exactamente la misma secuencia de bytes que se firma. El timestamp tiene tolerancia maxima de 300 segundos. El nonce debe tener entre 16 y 128 caracteres `[A-Za-z0-9._-]`; Redis impide reutilizarlo y lo conserva 600 segundos. Si Redis no esta disponible, las rutas firmadas fallan de forma cerrada con `503`.

## 3. Backend Node.js/Express

El backend institucional debe derivar `externalUserId` de la sesion que ya autentico. No lo tome de un campo arbitrario del navegador. Mantenga `PROJECT_INTEGRATION_API_KEY` e `INTEGRATION_ID` solo en configuracion privada del servidor.

```ts
import { createHash, createHmac, randomBytes } from 'node:crypto';

const apiBase = process.env.PROJECT_SERVICE_URL!; // HTTPS en entornos reales
const integrationId = process.env.PROJECT_INTEGRATION_ID!;
const apiKey = process.env.PROJECT_INTEGRATION_API_KEY!;

async function signedProjectPost(path: string, payload: unknown) {
  const body = JSON.stringify(payload);
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = randomBytes(24).toString('base64url');
  const bodyHash = createHash('sha256').update(body, 'utf8').digest('hex');
  const canonical = ['POST', path, timestamp, nonce, bodyHash].join('\n');
  const signature = createHmac('sha256', apiKey).update(canonical, 'utf8').digest('hex');
  const response = await fetch(new URL(path, apiBase), {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'x-request-timestamp': timestamp,
      'x-request-nonce': nonce,
      'x-request-signature': signature,
    },
    body,
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) throw new Error(`ProyectoService respondio HTTP ${response.status}`);
  return response.json();
}

// Usar desde middleware/controlador protegido por el login institucional:
app.post('/api/widget/token', requireAuthenticatedUser, async (req, res, next) => {
  try {
    const externalUserId = String(req.user.id); // Identidad de la sesion del servidor
    const session = await signedProjectPost('/integrations/token', {
      integrationId,
      externalUserId,
    });
    res.setHeader('Cache-Control', 'no-store');
    res.json({ accessToken: session.accessToken, expiresIn: session.expiresIn });
  } catch (error) {
    next(error);
  }
});

// La ruta debe seguir protegida por la sesion institucional:
app.post('/api/widget/logout', requireAuthenticatedUser, async (req, res, next) => {
  try {
    const externalUserId = String(req.user.id);
    const result = await signedProjectPost('/integrations/session/revoke', {
      integrationId,
      externalUserId,
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
});
```

El ejemplo anterior muestra el contrato. Adapta `requireAuthenticatedUser` y el acceso a `req.user` al mecanismo de autenticacion existente del sistema. No desactives la verificacion TLS de Node.

### NestJS

En NestJS, extrae el identificador del principal autenticado que coloca el guard actual y llama a un servicio como `signedProjectPost` desde el controlador. No agregues una segunda autenticacion de usuario en ProyectoService; la autenticacion institucional sigue siendo responsabilidad del sistema externo.

### PHP/Laravel

Lee la identidad mediante `$request->user()` despues del middleware institucional. El siguiente servicio firma los mismos bytes y conserva la validacion TLS predeterminada de Laravel:

```php
use Illuminate\Support\Facades\Http;

function postProjectService(string $path, array $payload): array
{
    $body = json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    $timestamp = (string) time();
    $nonce = rtrim(strtr(base64_encode(random_bytes(24)), '+/', '-_'), '=');
    $bodyHash = hash('sha256', $body);
    $canonical = implode("\n", ['POST', $path, $timestamp, $nonce, $bodyHash]);
    $apiKey = config('services.proyecto_service.api_key');
    $signature = hash_hmac('sha256', $canonical, $apiKey);

    $response = Http::timeout(4)
        ->withHeaders([
            'x-api-key' => $apiKey,
            'x-request-timestamp' => $timestamp,
            'x-request-nonce' => $nonce,
            'x-request-signature' => $signature,
        ])
        ->withBody($body, 'application/json')
        ->post(rtrim(config('services.proyecto_service.url'), '/') . $path);

    $response->throw();
    return $response->json();
}

// Dentro de middleware autenticado; externalUserId viene del usuario de la sesion.
$session = postProjectService('/integrations/token', [
    'integrationId' => config('services.proyecto_service.integration_id'),
    'externalUserId' => (string) $request->user()->getAuthIdentifier(),
]);
```

## 4. Respuestas y errores

`POST /integrations/token` responde con `accessToken`, `tokenType: "Bearer"`, `expiresIn` y el id interno minimo del usuario. El token contiene `sub`, `integrationId`, `systemId`, `iss`, `aud`, `iat`, `exp`, `jti` y los scopes `widget:read widget:write`. La sesion queda registrada en PostgreSQL. `UserJwtGuard` verifica el JWT y comprueba en cada llamada que usuario, sesion, integracion y sistema continuen activos y que `jti` no este revocado.

`POST /integrations/session/revoke` responde con `revokedSessions` y `obligationPending`. Repetir la solicitud es seguro: puede revocar cero sesiones y aun registrar el evento de salida.

- `400`: body no valido.
- `401`: API key, firma, timestamp, nonce o integracion no validos; tambien se usa para replay.
- `403`: reservado para bloqueos de origen en rutas de navegador, no autentica llamadas servidor a servidor.
- `429`: limite de solicitudes.
- `503`: Redis no disponible para la proteccion anti-replay.

Los intentos de seguridad se auditan sin guardar claves, firmas, tokens o identificadores de usuario. La API key nueva debe distribuirse de forma coordinada al rotar; las claves anteriores se rechazan inmediatamente.

El backend externo puede solicitar otra vez `POST /integrations/token` desde su propia ruta autenticada para obtener un JWT corto nuevo. El token del widget no tiene refresh token. No lo persistas en `localStorage` ni `sessionStorage`.

## 5. Inicializar el SDK

Publica el bundle con HTTPS y configura el origen de la app externa en la integracion. La API key nunca llega a este codigo.

```html
<script type="module">
  const widgetScript = document.createElement('script');
  widgetScript.type = 'module';
  widgetScript.src = 'https://<HOST_PUBLICO_DEL_SDK>/widget.js';
  document.head.append(widgetScript);

  let cachedToken;
  let tokenValidUntil = 0;
  async function getUserToken() {
    if (cachedToken && tokenValidUntil > Date.now() + 10000) return cachedToken;
    const response = await fetch('/api/widget/token', {
      method: 'POST', credentials: 'same-origin', cache: 'no-store',
    });
    if (!response.ok) throw new Error('No se pudo renovar la sesion del widget');
    const session = await response.json();
    cachedToken = session.accessToken;
    tokenValidUntil = Date.now() + session.expiresIn * 1000;
    return cachedToken;
  }

  await new Promise((resolve, reject) => {
    widgetScript.addEventListener('load', resolve, { once: true });
    widgetScript.addEventListener('error', reject, { once: true });
  });
  const context = {
    apiUrl: 'https://<HOST_PUBLICO_DE_PROYECTOSERVICE>',
    getUserToken,
    sessionId: '<ID_ESTABLE_DE_LA_SESION_INSTITUCIONAL>',
    apiTimeoutMs: 3500,
  };
  await window.SatisfaccionWidget?.onLogin(context);
</script>
```

Integra el evento de login despues de confirmar la sesion institucional. Para `DURING` y `MANUAL`, llama `onDuring(context)` y `onManual(context)` cuando corresponda. Para logout, llama `onLogout(context, callback)`; el backend externo debe notificar la revocacion usando su endpoint protegido de salida aunque no se muestre una encuesta. Al completar la salida, borra `cachedToken`, `tokenValidUntil` y destruye el widget.

El widget usa `requestIdleCallback` cuando esta disponible, tiene fallback, carga la interfaz despues de consultar elegibilidad, maneja los timeouts del API y no bloquea la app anfitriona por defecto. Si una obligacion queda pendiente, se recupera desde PostgreSQL en el siguiente login. `beforeunload` solo permite el aviso nativo del navegador; no puede garantizar que una encuesta se complete antes de cerrar una pestana.

## 6. Frecuencia y obligaciones

En **Configuracion del widget**, define triggers, unidad `DAY`, `WEEK`, `MONTH` o `YEAR`, `frequencyInterval`, `maxEvaluations`, demora, `allowSkip` y la obligacion de reingreso. Los periodos se calculan con calendario en `America/La_Paz`; las evaluaciones completadas se cuentan en PostgreSQL por usuario, sistema y periodo. La escritura usa transaccion y bloqueo asesor para evitar superar el maximo por concurrencia.

Al notificar logout, si `obligationEnabled` y `requireOnReentry` estan activados, la API crea o restablece una obligacion persistente. Una respuesta valida resuelve la obligacion; omitirla la resuelve solo si `allowSkip` esta activado. Si una encuesta pendiente no puede completarse porque ProyectoService esta caido, el sistema externo debe continuar funcionando; la obligacion permanece disponible para el siguiente ingreso.

## 7. Prueba local

La demo controlada esta descrita en `apps/widget/demo/README.md`. Usa una API key de desarrollo, PostgreSQL/Redis locales y datos efimeros. Para una integracion real, prueba en un entorno preproductivo con TLS valido, relojes sincronizados y una cuenta del sistema externo. Verifica tambien: firma incorrecta, timestamp fuera de tolerancia, replay, API key antigua tras rotacion, integracion desactivada, expiracion del token y revocacion al cerrar sesion.
