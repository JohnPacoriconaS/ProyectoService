export const integrationFrameworks = ["Laravel", "CodeIgniter 4", "CodeIgniter 3", "Next.js", "NestJS"] as const;
export type IntegrationFramework = (typeof integrationFrameworks)[number];
export type IntegrationCodeFile = { path: string; language: "PHP" | "TS" | "ENV" | "HTML"; code: string };

const phpSigning = `    $path = '/integrations/token';
    $timestamp = (string) time();
    $nonce = bin2hex(random_bytes(16));
    $body = json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    $bodyHash = hash('sha256', $body);
    $canonical = implode("\\n", ['POST', $path, $timestamp, $nonce, $bodyHash]);
    $signature = hash_hmac('sha256', $canonical, $apiKey);
    $response = Http::withHeaders([
        'x-api-key' => $apiKey,
        'x-request-timestamp' => $timestamp,
        'x-request-nonce' => $nonce,
        'x-request-signature' => $signature,
    ])->withBody($body, 'application/json')->post(rtrim($apiUrl, '/') . $path);
    abort_unless($response->successful(), 502, 'No se pudo crear el token del widget.');
    return response()->json($response->json());`;

const codeIgniterSigning = `        $path = '/integrations/token';
        $timestamp = (string) time();
        $nonce = bin2hex(random_bytes(16));
        $body = json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        $bodyHash = hash('sha256', $body);
        $canonical = implode("\\n", ['POST', $path, $timestamp, $nonce, $bodyHash]);
        $signature = hash_hmac('sha256', $canonical, $apiKey);
        $response = service('curlrequest')->post(rtrim($apiUrl, '/') . $path, [
            'http_errors' => false,
            'headers' => [
                'Content-Type' => 'application/json',
                'x-api-key' => $apiKey,
                'x-request-timestamp' => $timestamp,
                'x-request-nonce' => $nonce,
                'x-request-signature' => $signature,
            ],
            'body' => $body,
        ]);
        if ($response->getStatusCode() < 200 || $response->getStatusCode() >= 300) {
            return $this->response->setStatusCode(502)->setJSON(['message' => 'No se pudo crear el token del widget.']);
        }
        return $this->response->setJSON(array_merge(json_decode($response->getBody(), true), ['csrfToken' => csrf_hash()]));`;

const jsSigning = `    const apiUrl = process.env.SATISFACCION_API_URL!;
    const apiKey = process.env.SATISFACCION_API_KEY!;
    const path = "/integrations/token";
    const body = JSON.stringify(payload);
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonce = randomBytes(16).toString("hex");
    const bodyHash = createHash("sha256").update(body).digest("hex");
    const canonical = ["POST", path, timestamp, nonce, bodyHash].join("\\n");
    const signature = createHmac("sha256", apiKey).update(canonical).digest("hex");
    const response = await fetch(apiUrl.replace(/\\/+$/, "") + path, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": apiKey, "x-request-timestamp": timestamp, "x-request-nonce": nonce, "x-request-signature": signature },
      body,
    });
    if (!response.ok) throw new Error("No se pudo crear el token del widget.");
    `;

export function makeHostControllerCode(framework: IntegrationFramework): string {
  if (framework === "Laravel") return `// routes/web.php — conserva el middleware auth y el CSRF de Laravel.
use App\\Http\\Controllers\\SatisfaccionController;
use Illuminate\\Support\\Facades\\Route;

Route::post('/api/satisfaccion/user-token', [SatisfaccionController::class, 'userToken'])
    ->middleware('auth');

// app/Http/Controllers/SatisfaccionController.php
namespace App\\Http\\Controllers;

use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Http;

class SatisfaccionController extends Controller
{
    public function userToken(Request $request)
    {
        $account = $request->user(); // Cuenta autenticada por Laravel.
        abort_unless($account, 401);
        $apiUrl = config('services.satisfaccion.api_url');
        $apiKey = config('services.satisfaccion.api_key');
        $payload = array_filter([
            'integrationId' => config('services.satisfaccion.integration_id'),
            'externalUserId' => (string) $account->getAuthIdentifier(),
            'fullName' => $account->name ?? null,
            'email' => $account->email ?? null,
        ], static fn ($value) => $value !== null && $value !== '');
${phpSigning}
    }
}

// config/services.php — agrega esta entrada; guarda los secretos en .env.
'satisfaccion' => [
    'api_url' => env('SATISFACCION_API_URL'),
    'integration_id' => env('SATISFACCION_INTEGRATION_ID'),
    'api_key' => env('SATISFACCION_API_KEY'),
],

// .env: SATISFACCION_API_URL, SATISFACCION_INTEGRATION_ID, SATISFACCION_API_KEY
// Renderiza <meta name="csrf-token" content="{{ csrf_token() }}"> en el layout.`;

  if (framework === "CodeIgniter 4") return `// app/Config/Routes.php — aplica aquí el filtro de autenticación de tu sistema.
$routes->post('api/satisfaccion/user-token', 'SatisfaccionController::userToken', ['filter' => 'session']);

// app/Controllers/SatisfaccionController.php
namespace App\\Controllers;

use CodeIgniter\\RESTful\\ResourceController;

class SatisfaccionController extends ResourceController
{
    public function userToken()
    {
        $account = auth()->user(); // Cuenta autenticada por Shield.
        if (! $account) return $this->failUnauthorized();
        $payload = array_filter([
            'integrationId' => env('SATISFACCION_INTEGRATION_ID'),
            'externalUserId' => (string) $account->id,
            'fullName' => $account->username ?? null,
            'email' => $account->email ?? null,
        ], static fn ($value) => $value !== null && $value !== '');
        $apiUrl = rtrim((string) env('SATISFACCION_API_URL'), '/');
        $apiKey = (string) env('SATISFACCION_API_KEY');
${codeIgniterSigning}
    }
}

// .env: SATISFACCION_API_URL, SATISFACCION_INTEGRATION_ID, SATISFACCION_API_KEY
// En el layout/vista agrega estos meta para el filtro CSRF:
// <meta name="csrf-header" content="<?= csrf_header() ?>">
// <meta name="csrf-token" content="<?= csrf_hash() ?>">`;

  if (framework === "CodeIgniter 3") return `// application/config/routes.php
$route['api/satisfaccion/user-token'] = 'satisfaccionwidget/token';

// application/controllers/SatisfaccionWidget.php
defined('BASEPATH') or exit('No direct script access allowed');

class SatisfaccionWidget extends CI_Controller
{
    public function __construct()
    {
        parent::__construct();
        $this->load->library('session');
        $this->load->config('satisfaccion');
    }

    public function token()
    {
        // Cambia user_id por la clave real que guarda la sesión de tu sistema.
        $userId = $this->session->userdata('user_id');
        // Ajusta user_name_session_key a la clave que guarda el nombre en tu sesion.
        $nameKey = (string) $this->config->item('user_name_session_key');
        $fullName = $nameKey !== '' ? $this->session->userdata($nameKey) : null;
        if (empty($userId)) return $this->jsonError(401, 'Sesión no iniciada');

        $apiUrl = rtrim((string) $this->config->item('api_url'), '/');
        $apiKey = (string) $this->config->item('api_key');
        $integrationId = (string) $this->config->item('integration_id');
        if ($apiUrl === '' || $apiKey === '' || $integrationId === '') {
            return $this->jsonError(500, 'Falta configurar el servicio de satisfacción');
        }

        $payload = [
            'integrationId' => $integrationId,
            'externalUserId' => (string) $userId,
        ];
        if (is_string($fullName)) {
            $fullName = trim($fullName);
            $nameLength = function_exists('mb_strlen') ? mb_strlen($fullName, 'UTF-8') : strlen($fullName);
            if ($nameLength >= 2 && $nameLength <= 150) {
                $payload['fullName'] = $fullName;
            }
        }
        $path = '/integrations/token';
        $timestamp = (string) time();
        $nonce = bin2hex(random_bytes(16));
        $body = json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        if ($body === false) return $this->jsonError(500, 'No se pudo preparar la solicitud');
        $canonical = implode("\\n", ['POST', $path, $timestamp, $nonce, hash('sha256', $body)]);
        $signature = hash_hmac('sha256', $canonical, $apiKey);

        $ch = curl_init($apiUrl . $path);
        if ($ch === false) return $this->jsonError(502, 'No se pudo iniciar la conexión');
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => [
                'Content-Type: application/json',
                'Accept: application/json',
                'x-api-key: ' . $apiKey,
                'x-request-timestamp: ' . $timestamp,
                'x-request-nonce: ' . $nonce,
                'x-request-signature: ' . $signature,
            ],
            CURLOPT_POSTFIELDS => $body,
            CURLOPT_CONNECTTIMEOUT => 4,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
        ]);
        $responseBody = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($responseBody === false) return $this->jsonError(502, 'Servicio de satisfacción no disponible');

        $responseData = json_decode($responseBody, true);
        if ($status < 200 || $status >= 300 || !is_array($responseData) || empty($responseData['accessToken'])) {
            return $this->jsonError(502, 'No se pudo crear el token del widget');
        }

        $responseData['csrfToken'] = $this->security->get_csrf_hash();
        return $this->output
            ->set_status_header(200)
            ->set_content_type('application/json', 'utf-8')
            ->set_output(json_encode($responseData));
    }

    private function jsonError($status, $message)
    {
        return $this->output
            ->set_status_header($status)
            ->set_content_type('application/json', 'utf-8')
            ->set_output(json_encode(['message' => $message]));
    }
}

// application/config/satisfaccion.php
$config['api_url'] = getenv('SATISFACCION_API_URL') ?: '';
$config['integration_id'] = getenv('SATISFACCION_INTEGRATION_ID') ?: '';
$config['api_key'] = getenv('SATISFACCION_API_KEY') ?: '';
$config['user_name_session_key'] = getenv('SATISFACCION_USER_NAME_SESSION_KEY') ?: 'full_name';

// application/config/config.php: habilita CSRF y mantenlo activo.
// $config['csrf_protection'] = TRUE;
// Layout autenticado: imprime csrf-token-name y csrf-token con Security::get_csrf_token_name() y get_csrf_hash().`;

  if (framework === "Next.js") return `// app/api/satisfaccion/user-token/route.ts — Next.js App Router.
import { NextResponse } from "next/server";
import { auth } from "@/auth"; // Usa aquí el helper de sesión de tu sistema.
import { createHash, createHmac, randomBytes } from "node:crypto";

export const runtime = "nodejs";

export async function POST(request: Request) {
  // Evita solicitudes cross-site a esta ruta autenticada.
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return NextResponse.json({ message: "Origen no permitido" }, { status: 403 });
  }
  const session = await auth();
  const account = session?.user;
  if (!account?.id) return NextResponse.json({ message: "No autenticado" }, { status: 401 });
  const payload = {
    integrationId: process.env.SATISFACCION_INTEGRATION_ID,
    externalUserId: String(account.id),
    fullName: account.name ?? undefined,
    email: account.email ?? undefined,
  };
${jsSigning}
  return NextResponse.json(await response.json());
}

// .env.local: SATISFACCION_API_URL, SATISFACCION_INTEGRATION_ID, SATISFACCION_API_KEY
// Cambia @/auth por la integración de sesión que usa tu aplicación.`;

  if (framework === "NestJS") return `// src/satisfaccion/satisfaccion.controller.ts
import { Controller, Post, Req, UseGuards } from "@nestjs/common";
import type { Request } from "express";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { ExistingAccountSessionGuard } from "../auth/existing-account-session.guard"; // Usa el guard real del sistema.

type AccountRequest = Request & { user: { id: string; email?: string; name?: string } };

@Controller("api/satisfaccion")
@UseGuards(ExistingAccountSessionGuard)
export class SatisfaccionController {
  @Post("user-token")
  async userToken(@Req() request: AccountRequest) {
    const payload = {
      integrationId: process.env.SATISFACCION_INTEGRATION_ID,
      externalUserId: String(request.user.id),
      fullName: request.user.name,
      email: request.user.email,
    };
${jsSigning}
    return response.json();
  }
}

// src/satisfaccion/satisfaccion.module.ts
import { Module } from "@nestjs/common";
import { SatisfaccionController } from "./satisfaccion.controller";

@Module({ controllers: [SatisfaccionController] })
export class SatisfaccionModule {}
// Importa SatisfaccionModule en AppModule.
// .env: SATISFACCION_API_URL, SATISFACCION_INTEGRATION_ID, SATISFACCION_API_KEY`;

  return "";
}

export function splitHostControllerCode(framework: IntegrationFramework, source: string): IntegrationCodeFile[] {
  const files: { marker: string; path: string; language: IntegrationCodeFile["language"] }[] = framework === "Laravel"
    ? [
        { marker: "// routes/web.php", path: "routes/web.php", language: "PHP" },
        { marker: "// app/Http/Controllers/SatisfaccionController.php", path: "app/Http/Controllers/SatisfaccionController.php", language: "PHP" },
        { marker: "// config/services.php", path: "config/services.php", language: "PHP" },
      ]
    : framework === "CodeIgniter 4"
      ? [
          { marker: "// app/Config/Routes.php", path: "app/Config/Routes.php", language: "PHP" },
          { marker: "// app/Controllers/SatisfaccionController.php", path: "app/Controllers/SatisfaccionController.php", language: "PHP" },
        ]
      : framework === "CodeIgniter 3"
        ? [
            { marker: "// application/config/routes.php", path: "application/config/routes.php", language: "PHP" },
            { marker: "// application/controllers/SatisfaccionWidget.php", path: "application/controllers/SatisfaccionWidget.php", language: "PHP" },
            { marker: "// application/config/satisfaccion.php", path: "application/config/satisfaccion.php", language: "PHP" },
          ]
      : framework === "Next.js"
        ? [{ marker: "// app/api/satisfaccion/user-token/route.ts", path: "app/api/satisfaccion/user-token/route.ts", language: "TS" }]
        : [
            { marker: "// src/satisfaccion/satisfaccion.controller.ts", path: "src/satisfaccion/satisfaccion.controller.ts", language: "TS" },
            { marker: "// src/satisfaccion/satisfaccion.module.ts", path: "src/satisfaccion/satisfaccion.module.ts", language: "TS" },
          ];

  const lines = source.split("\n");
  const result: IntegrationCodeFile[] = [];
  let current: IntegrationCodeFile | undefined;
  const flush = () => {
    if (current) {
      current.code = current.code.trim();
      if (current.code) result.push(current);
    }
  };

  for (const line of lines) {
    const marker = files.find((file) => line.startsWith(file.marker));
    if (marker) {
      flush();
      current = { path: marker.path, language: marker.language, code: "" };
      continue;
    }
    if (line.startsWith("// .env:") || line.startsWith("// .env.local:") || line.startsWith("// Renderiza ") || line.startsWith("// En el layout") || line.startsWith("// Cambia @/auth") || line.startsWith("// Importa SatisfaccionModule") || line.startsWith("// application/config/config.php") || line.startsWith("// Layout autenticado:")) {
      flush();
      current = undefined;
      continue;
    }
    if (current) current.code += `${line}\n`;
  }
  flush();
  return result;
}

export function makeWidgetCode(
  framework: IntegrationFramework,
  apiUrl: string,
  sdkUrl: string,
): string {
  const api = JSON.stringify(apiUrl || "https://TU-API");
  const sdk = JSON.stringify(sdkUrl || "https://TU-CDN/widget.js");
  const csrf = framework === "Laravel"
    ? `headers: { "X-CSRF-TOKEN": document.querySelector('meta[name="csrf-token"]')?.content ?? "" },`
    : framework === "CodeIgniter 4"
      ? `headers: { [document.querySelector('meta[name="csrf-header"]')?.content ?? "X-CSRF-TOKEN"]: document.querySelector('meta[name="csrf-token"]')?.content ?? "" },`
      : "";
  const ci3Body = framework === "CodeIgniter 3"
    ? `const csrfName = document.querySelector('meta[name="csrf-token-name"]')?.content;
    const csrfHash = document.querySelector('meta[name="csrf-token"]')?.content;
    const form = new URLSearchParams();
    if (csrfName && csrfHash) form.set(csrfName, csrfHash);
    const response = await fetch("/api/satisfaccion/user-token", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      body: form,
    });`
    : `const response = await fetch("/api/satisfaccion/user-token", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      ${csrf}
    });`;
  const readToken = framework === "CodeIgniter 4" || framework === "CodeIgniter 3"
    ? `const tokenData = await response.json();
    const csrfMeta = document.querySelector('meta[name="csrf-token"]');
    if (csrfMeta && tokenData.csrfToken) csrfMeta.content = tokenData.csrfToken;
    return tokenData.accessToken;`
    : "return (await response.json()).accessToken;";
  const eventHooks = `window.SatisfaccionWidgetHooks = {
  // Llama después de iniciar sesión.
  afterLogin: () => window.SatisfaccionWidget.onLogin(context),

  // Pasa aquí la acción real que cierra la sesión.
  beforeLogout: (submitLogout) => window.SatisfaccionWidget.onLogout(context, submitLogout),

  // Continúa la tarea/formulario después de responder, omitir o si no corresponde mostrar encuesta.
  beforeFinishTask: (finishTask) => window.SatisfaccionWidget.onManual(context, (result) => {
    if (result === "submitted" || result === "skipped" || result === "not-shown" || result === "error") finishTask();
  }),
};

// bindHostActions detects LOGIN after the authenticated page can issue a user token.
// It intercepts only marked manual forms and detected logout controls; ordinary forms stay unchanged.
// Para un logout personalizado que no sea formulario o enlace, usa beforeLogout.
// For AJAX tasks, call beforeFinishTask after the save succeeds.
`;
  return `<script type="module">
await import(${sdk});
const context = {
  apiUrl: ${api},
  getUserToken: async () => {
    ${ci3Body}
    if (!response.ok) throw new Error("No hay una sesión activa.");
    ${readToken}
  }
};

// Diagnostico: informa en consola que momento quedo activo y si el usuario puede responder ahora.
try {
  const diagnosticToken = await context.getUserToken();
  const apiBase = context.apiUrl.replace(/\\/+$/, "");
  const diagnosticHeaders = new Headers({ Authorization: "Bearer " + diagnosticToken });
  if (apiBase.includes(".ngrok-free.")) diagnosticHeaders.set("ngrok-skip-browser-warning", "true");
  const configResponse = await fetch(apiBase + "/evaluations/configuration", { headers: diagnosticHeaders, cache: "no-store" });
  if (!configResponse.ok) throw new Error("Configuracion HTTP " + configResponse.status);
  const configData = await configResponse.json();
  const configuredMoments = configData.configuration?.triggerMoments || [];
  const supportedMoments = ["LOGIN", "LOGOUT", "MANUAL"];
  console.group("[Satisfaccion] Momentos configurados");
  supportedMoments.forEach((moment) => console.info(moment + ": " + (configuredMoments.includes(moment) ? "ACTIVO" : "DESCARTADO")));
  const activeMoment = configuredMoments.find((moment) => supportedMoments.includes(moment));
  if (activeMoment) {
    console.info("Momento seleccionado:", activeMoment);
    const eligibilityResponse = await fetch(apiBase + "/evaluations/eligibility?trigger=" + encodeURIComponent(activeMoment), { headers: diagnosticHeaders, cache: "no-store" });
    const eligibility = await eligibilityResponse.json();
    console.info("Elegible ahora:", eligibility.eligible ? "SÍ" : "NO", eligibility.reason || "");
    if (eligibility.period) console.info("Respondidas en el periodo:", eligibility.period.completedCount, "Máximo:", eligibility.configuration?.maxEvaluations);
  } else {
    console.warn("No hay un momento compatible activo.");
  }
  console.groupEnd();
} catch (error) {
  console.error("[Satisfaccion] No se pudo consultar el momento activo:", error);
}

// Hooks pause only marked/detected actions; ordinary forms keep their native behavior.
${eventHooks}
window.SatisfaccionWidget.bindHostActions(context);
// Para guardados AJAX: marca el formulario con data-satisfaccion-ignore y dispara este evento en el callback exitoso.
window.addEventListener("satisfaccion:tarea-finalizada", () => {
  window.setTimeout(() => void window.SatisfaccionWidget.onManual(context), 1000);
});
</script>`;
}
