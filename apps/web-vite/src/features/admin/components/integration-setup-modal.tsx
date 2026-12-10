"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, Field, Icon, SelectInput } from "./admin-ui";

const frameworks = ["HTML / JavaScript", "React", "Next.js", "Vue", "Angular", "PHP / Laravel", "Python / Django", "Python / Flask", "Java / Spring Boot", "Node.js / Neon"];
const eventOptions = [
  { value: "LOGIN", label: "Al iniciar sesión" },
  { value: "MANUAL", label: "Al terminar el formulario/tarea" },
  { value: "DURING", label: "Durante el uso del sistema" },
  { value: "LOGOUT", label: "Al cerrar sesión" },
];

const frameworkLocations: Record<string, { env: string; config: string; layout: string; form: string; search: string; hint: string }> = {
  "HTML / JavaScript": { env: "Sin .env (HTML estatico)", config: "src/satisfaccion-config.js", layout: "index.html", form: "El archivo JS del formulario", search: "<form> o submit", hint: "Usa la configuracion en la pagina." },
  React: { env: ".env.local (Vite) o .env (Create React App)", config: "Crea src/config/satisfaccion.js", layout: "index.html (Vite) o public/index.html (Create React App)", form: "El componente que contiene <form>, normalmente src/App.jsx o src/App.tsx", search: "onSubmit o handleSubmit", hint: "Vite requiere el prefijo VITE_ para variables públicas. Busca el formulario que ya guarda los datos." },
  "Next.js": { env: ".env.local", config: "Crea src/lib/satisfaccion.ts", layout: "app/layout.tsx (App Router) o pages/_app.tsx (Pages Router)", form: "La página dentro de app/ o pages/ que contiene el <form>", search: "<form> o onSubmit", hint: "Usa NEXT_PUBLIC_ solo para estos valores públicos. Carga el SDK una sola vez con next/script." },
  Vue: { env: ".env.local (Vite)", config: "Crea src/config/satisfaccion.js", layout: "index.html", form: "El componente .vue que contiene el formulario, por ejemplo src/App.vue", search: "@submit o @submit.prevent", hint: "Vite requiere el prefijo VITE_ para variables públicas. Busca el formulario existente." },
  Angular: { env: "src/environments/environment.ts", config: "src/environments/environment.ts", layout: "src/index.html", form: "Componente del formulario en src/app/", search: "ngSubmit o onSubmit", hint: "Los valores se publican con la app." },
  "PHP / Laravel": { env: ".env", config: "config/satisfaccion.php", layout: "resources/views/layouts/app.blade.php (demo: layouts/demo.blade.php)", form: "app/Http/Controllers/ (demo: DemoAuthController.php y DemoTaskController.php)", search: "Auth::attempt, DemoTask::create o <form>", hint: "El demo Laravel de prueba usa esos mismos archivos y guarda tareas en SQLite local." },
  "Python / Django": { env: "Variables del entorno del servidor (o .env si ya usas python-dotenv)", config: "settings.py", layout: "templates/base.html", form: "views.py y la plantilla dentro de templates/", search: "<form>, fetch o el botón de guardar", hint: "El código del widget va en la plantilla/navegador, no en la vista Python del servidor." },
  "Python / Flask": { env: "Variables del entorno del servidor (o .env si ya usas python-dotenv)", config: "config.py", layout: "templates/base.html (o la plantilla común del proyecto)", form: "La ruta Flask y la plantilla HTML dentro de templates/", search: "<form>, fetch o el botón de guardar", hint: "Si no existe base.html, usa la plantilla que contiene </body>." },
  "Java / Spring Boot": { env: "src/main/resources/application.properties", config: "application.properties", layout: "templates/layout.html (Thymeleaf)", form: "Controlador y plantilla del formulario", search: "<form> o guardar", hint: "Pasa a la plantilla solo estos valores." },
  "Node.js / Neon": { env: ".env del servidor Node.js", config: "Crea config/satisfaccion.js y pasa solo valores públicos a la vista", layout: "El layout EJS/HTML del frontend (no el servidor Node.js)", form: "La ruta Express y el archivo del frontend que contiene <form>", search: "onSubmit, <form> o fetch", hint: "Neon es la base de datos. El widget se ejecuta en el navegador después de que tu API Node confirme el guardado." },
};

function makeSdkLoader(framework: string, sdkUrl: string) {
  const src = sdkUrl.trim() || "https://TU-CDN/widget.js";
  if (framework === "Next.js") return `// En app/layout.tsx, dentro del <body>:
<script type="module" src="${src}" />`;
  if (framework === "PHP / Laravel") return `{{-- resources/views/layouts/demo.blade.php, antes de </body> --}}
{{-- Usa config/satisfaccion.php para que el ID no quede repetido en las vistas. --}}
<script>
window.satisfaccionDemo = {
  apiUrl: @json(config('satisfaccion.api_url')),
  integrationId: @json(config('satisfaccion.integration_id'))
};
</script>
@if (config('satisfaccion.sdk_url'))
<script type="module" src="{{ config('satisfaccion.sdk_url') }}"></script>
@endif`;
  return `<!-- En el layout compartido, antes de </body>. -->
<script type="module" src="${src}"></script>`;
}

function ReadinessTag({ complete }: { complete: boolean }) {
  return <span className={`integration-readiness-tag ${complete ? "is-complete" : "is-incomplete"}`}>{complete ? "Completo" : "Incompleto"}</span>;
}

function envValue(value: string, fallback: string) {
  return JSON.stringify(value.trim().replace(/[\r\n]/g, "") || fallback);
}

function makeEnvironmentExample(framework: string, integrationId: string, apiUrl: string, sdkUrl: string) {
  const api = envValue(apiUrl, "https://TU-API");
  const sdk = envValue(sdkUrl, "https://TU-CDN/widget.js");
  const id = envValue(integrationId, "TU-ID-PUBLICO");
  if (framework === "Next.js") return `# .env.local
NEXT_PUBLIC_SATISFACCION_API_URL=${api}
NEXT_PUBLIC_SATISFACCION_WIDGET_ID=${id}
NEXT_PUBLIC_SATISFACCION_WIDGET_SDK_URL=${sdk}`;
  if (framework === "React") return `# Vite: .env.local
VITE_SATISFACCION_API_URL=${api}
VITE_SATISFACCION_WIDGET_ID=${id}
VITE_SATISFACCION_WIDGET_SDK_URL=${sdk}

# Create React App: usa .env y reemplaza VITE_ por REACT_APP_`;
  if (framework === "Vue") return `# .env.local (Vite)
VITE_SATISFACCION_API_URL=${api}
VITE_SATISFACCION_WIDGET_ID=${id}
VITE_SATISFACCION_WIDGET_SDK_URL=${sdk}`;
  if (framework === "Angular") return `// src/environments/environment.ts
export const environment = {
  satisfaccion: { apiUrl: ${api}, integrationId: ${id}, sdkUrl: ${sdk} }
};`;
  if (framework === "Java / Spring Boot") return `# src/main/resources/application.properties
satisfaccion.api-url=${api.slice(1, -1)}
satisfaccion.widget-id=${id.slice(1, -1)}
satisfaccion.widget-sdk-url=${sdk.slice(1, -1)}`;
  if (framework === "HTML / JavaScript") return `// src/satisfaccion-config.js (archivo nuevo)
window.satisfaccionConfig = { apiUrl: ${api}, integrationId: ${id}, sdkUrl: ${sdk} };`;
  return `# ${framework === "PHP / Laravel" ? ".env" : framework === "Python / Django" || framework === "Python / Flask" ? "variables del entorno" : ".env del servidor Node.js"}
SATISFACCION_API_URL=${api.slice(1, -1)}
SATISFACCION_WIDGET_ID=${id.slice(1, -1)}
SATISFACCION_WIDGET_SDK_URL=${sdk.slice(1, -1)}`;
}

function makeAppConfigExample(framework: string) {
  if (framework === "PHP / Laravel") return `<?php
// config/satisfaccion.php
return [
  'api_url' => rtrim(env('SATISFACCION_API_URL', ''), '/'),
  'integration_id' => env('SATISFACCION_WIDGET_ID', ''),
  'sdk_url' => env('SATISFACCION_WIDGET_SDK_URL', ''),
];`;
  if (framework === "Python / Django") return `# settings.py
import os
SATISFACCION_API_URL = os.environ['SATISFACCION_API_URL']
SATISFACCION_WIDGET_ID = os.environ['SATISFACCION_WIDGET_ID']
SATISFACCION_WIDGET_SDK_URL = os.environ['SATISFACCION_WIDGET_SDK_URL']`;
  if (framework === "Python / Flask") return `# config.py
import os
class Config:
    SATISFACCION_API_URL = os.environ['SATISFACCION_API_URL']
    SATISFACCION_WIDGET_ID = os.environ['SATISFACCION_WIDGET_ID']
    SATISFACCION_WIDGET_SDK_URL = os.environ['SATISFACCION_WIDGET_SDK_URL']`;
  if (framework === "Java / Spring Boot") return `// En un controlador, pasa estos valores a la plantilla:
@Value("\${satisfaccion.api-url}") String apiUrl;
@Value("\${satisfaccion.widget-id}") String integrationId;
@Value("\${satisfaccion.widget-sdk-url}") String sdkUrl;`;
  if (framework === "Node.js / Neon") return `// config/satisfaccion.js
export const satisfaccion = {
  apiUrl: process.env.SATISFACCION_API_URL,
  integrationId: process.env.SATISFACCION_WIDGET_ID,
  sdkUrl: process.env.SATISFACCION_WIDGET_SDK_URL,
};
// Pasa estos valores públicos a tu plantilla HTML.`;
  if (framework === "HTML / JavaScript") return `<!-- En index.html, antes del SDK: -->
<script src="/src/satisfaccion-config.js"></script>`;
  if (framework === "Angular") return `// Usa environment.satisfaccion.apiUrl,
// environment.satisfaccion.integrationId y environment.satisfaccion.sdkUrl.`;
  if (framework === "React") return `// Vite: src/config/satisfaccion.js
export const satisfaccion = {
  apiUrl: import.meta.env.VITE_SATISFACCION_API_URL,
  integrationId: import.meta.env.VITE_SATISFACCION_WIDGET_ID,
  sdkUrl: import.meta.env.VITE_SATISFACCION_WIDGET_SDK_URL,
};
// Create React App usa process.env.REACT_APP_SATISFACCION_* en lugar de import.meta.env.`;
  if (framework === "Next.js") return `// src/lib/satisfaccion.ts
export const satisfaccion = {
  apiUrl: process.env.NEXT_PUBLIC_SATISFACCION_API_URL!,
  integrationId: process.env.NEXT_PUBLIC_SATISFACCION_WIDGET_ID!,
  sdkUrl: process.env.NEXT_PUBLIC_SATISFACCION_WIDGET_SDK_URL!,
};`;
  return `// src/${framework === "Next.js" ? "lib" : "config"}/satisfaccion.${framework === "Next.js" ? "ts" : "js"}
export const satisfaccion = {
  apiUrl: import.meta.env.VITE_SATISFACCION_API_URL,
  integrationId: import.meta.env.VITE_SATISFACCION_WIDGET_ID,
  sdkUrl: import.meta.env.VITE_SATISFACCION_WIDGET_SDK_URL,
};`;
}

function makeEventExample(framework: string, _integrationId: string, apiUrl: string, event: string) {
  const context = `{
  apiUrl: ${envValue(apiUrl.trim().replace(/\/+$/, ""), "https://TU-API")},
  getUserToken: async () => {
    const response = await fetch("/api/satisfaccion/user-token", { credentials: "same-origin", cache: "no-store" });
    if (!response.ok) throw new Error("No hay una sesión institucional activa.");
    return (await response.json()).accessToken;
  }
}`;
  if (event === "LOGIN") return `// Llama esto solo después de que tu servidor confirme el acceso del usuario.
window.SatisfaccionWidget.onLogin(${context});`;
  if (event === "LOGOUT") return `// Antes de invalidar la sesión del usuario; espera para completar el cierre.
window.SatisfaccionWidget.onLogout(${context}, () => {
  document.querySelector('#logout-form').submit();
});`;
  if (event === "DURING") return `// Cuando tu sistema decida mostrar la encuesta durante una sesión activa.
window.SatisfaccionWidget.onDuring(${context});`;
  return `// Dentro del envío del formulario, después de que el servidor confirme el guardado.
const response = await guardarFormulario();
if (!response.ok) return;
window.SatisfaccionWidget.onManual(${context});`;
}
type IntegrationGuideProps = {
  integrationId: string;
  systemName: string;
  systemBaseUrl?: string | null;
  allowedOrigins?: string[];
  onClose: () => void;
};

export function IntegrationSetupModal({ integrationId, systemName, systemBaseUrl, allowedOrigins, onClose }: IntegrationGuideProps) {
  const [framework, setFramework] = useState(frameworks[0]);
  const [eventMoment, setEventMoment] = useState("MANUAL");
  const [widgetApiUrl, setWidgetApiUrl] = useState("");
  const [widgetSdkUrl, setWidgetSdkUrl] = useState("");
  const [copied, setCopied] = useState("");
  const apiComplete = Boolean(widgetApiUrl.trim());
  const sdkComplete = Boolean(widgetSdkUrl.trim());
  const siteComplete = Boolean(systemBaseUrl?.trim());
  const originsComplete = Boolean(allowedOrigins?.length);

  useEffect(() => {
    let mounted = true;
    fetch("/api/widget-config", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("No se pudo leer la configuracion publica.");
        return response.json() as Promise<{ apiUrl?: string; sdkUrl?: string }>;
      })
      .then((config) => {
        if (!mounted) return;
        setWidgetApiUrl(config.apiUrl?.trim() ?? "");
        setWidgetSdkUrl(config.sdkUrl?.trim() ?? "");
      })
      .catch(() => {
        if (!mounted) return;
        setWidgetApiUrl("");
        setWidgetSdkUrl("");
      });
    return () => { mounted = false; };
  }, []);
  const environmentExample = useMemo(() => makeEnvironmentExample(framework, integrationId, widgetApiUrl, widgetSdkUrl), [framework, integrationId, widgetApiUrl, widgetSdkUrl]);
  const appConfigExample = useMemo(() => makeAppConfigExample(framework), [framework]);
  const eventExample = useMemo(() => makeEventExample(framework, integrationId, widgetApiUrl, eventMoment), [framework, integrationId, widgetApiUrl, eventMoment]);
  const loaderExample = useMemo(() => makeSdkLoader(framework, widgetSdkUrl), [framework, widgetSdkUrl]);
  const location = frameworkLocations[framework] ?? frameworkLocations[frameworks[0]];

  async function copy(value: string, label: string) {
    await navigator.clipboard.writeText(value);
    setCopied(label);
    window.setTimeout(() => setCopied(""), 1800);
  }

  return (
    <section className="integration-guide-page surface-card">
      <header className="integration-guide-page-heading"><div><span className="section-kicker">MANUAL RAPIDO - 5 PASOS</span><h2>Conecta {systemName}</h2><p>Sigue los pasos en orden. Copia cada bloque en el archivo indicado.</p></div><Button type="button" variant="secondary" onClick={onClose}>Cerrar guia</Button></header>
      <p className="modal-note"><b>Antes de empezar:</b> autoriza el dominio exacto en Sistemas. En Widget, activa el mismo momento que conectaras aqui.</p>
      <div className="integration-saved-details">
        <div><small><span>ID publico</span><ReadinessTag complete={Boolean(integrationId)} /></small><code>{integrationId || "Falta generar un ID"}</code></div>
        <div><small><span>Tu sitio</span><ReadinessTag complete={siteComplete} /></small><b>{systemBaseUrl || "Falta registrar la URL"}</b></div>
        <div><small><span>Dominios permitidos</span><ReadinessTag complete={originsComplete} /></small><b>{allowedOrigins?.length ? allowedOrigins.join(", ") : "Falta autorizar el dominio"}</b></div>
      </div>
      <Field label="¿Qué tecnología usa tu página?"><SelectInput value={framework} onChange={(event) => setFramework(event.target.value)}>{frameworks.map((item) => <option key={item}>{item}</option>)}</SelectInput></Field>
      <section className="integration-guide-step integration-step-data">
        <div><h3>Datos listos</h3><p>El ID y el dominio vienen del sistema. API y CDN se cargan del entorno del servidor.</p></div>
        <div className="integration-public-settings">
          <div className="integration-setting"><div className="integration-setting-status"><b>API de satisfaccion</b><ReadinessTag complete={apiComplete} /></div><code className="integration-env-value">{widgetApiUrl || "Configura WIDGET_API_URL en el entorno de apps/api"}</code></div>
          <div className="integration-setting"><div className="integration-setting-status"><b>CDN del widget</b><ReadinessTag complete={sdkComplete} /></div><code className="integration-env-value">{widgetSdkUrl || "Configura WIDGET_SDK_URL en el entorno de apps/api"}</code></div>
        </div>
        <small>Estos valores se leen automaticamente del servidor. No hace falta volver a escribirlos en el manual.</small>
      </section>
      <section className="integration-guide-step">
        <p className="modal-note"><Icon name="shield" size={16} /> La API key debe permanecer en el servidor del sistema integrado. Implementa <code>/api/satisfaccion/user-token</code> como ruta de servidor autenticada: toma el identificador externo desde la sesión institucional verificada y llama a <code>POST /integrations/token</code> con <code>x-api-key</code> guardada en una variable privada. Nunca incluyas esa clave en JavaScript del navegador.</p>
        <div><span className="integration-step-badge step-amber">1</span><h3>Abre estos archivos</h3><p>Usa estas rutas para {framework}.</p></div>
        <div className="integration-file-paths">
          <div><small>Variables / .env</small><code>{location.env}</code></div>
          <div><small>Configuración de la app</small><code>{location.config}</code></div>
          <div><small>Layout común (SDK una sola vez)</small><code>{location.layout}</code></div>
          <div><small>Login/formulario/logout</small><code>{location.form}</code></div>
        </div>
        <p><b>Busca:</b> <code>{location.search}</code>. {location.hint}</p>
      </section>
      <section className="integration-guide-step">
        <div><span className="integration-step-badge step-green">2</span><h3>Pega la configuracion</h3><p>Copia las variables y luego la configuracion.</p></div>
        <div className="integration-code-block"><pre><code>{environmentExample}</code></pre><Button type="button" variant="secondary" onClick={() => void copy(environmentExample, "environment")}>{copied === "environment" ? "Copiado" : "Copiar variables"}</Button></div>
        <p>{framework === "PHP / Laravel" ? "En Laravel crea este archivo:" : "Crea o actualiza el archivo de configuracion:"} <code>{location.config}</code></p>
        <div className="integration-code-block"><pre><code>{appConfigExample}</code></pre><Button type="button" variant="secondary" onClick={() => void copy(appConfigExample, "app-config")}>{copied === "app-config" ? "Copiado" : "Copiar configuración"}</Button></div>
      </section>
      <section className="integration-guide-step">
        <div><span className="integration-step-badge step-violet">3</span><h3>Carga el widget una vez</h3><p>Pega este bloque en <code>{location.layout}</code>.</p></div>
        <div className="integration-code-block"><pre><code>{loaderExample}</code></pre><Button type="button" variant="secondary" onClick={() => void copy(loaderExample, "loader")}>{copied === "loader" ? "Copiado" : "Copiar carga"}</Button></div>
      </section>
      <section className="integration-guide-step">
        <div><span className="integration-step-badge step-blue">4</span><h3>Conecta el momento</h3><p>Elige el mismo evento que activaste en Widget.</p></div>
        <Field label="Evento a integrar"><SelectInput value={eventMoment} onChange={(event) => setEventMoment(event.target.value)}>{eventOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</SelectInput></Field>
        <p>{eventMoment === "LOGIN" ? "Activalo despues de iniciar sesion correctamente." : eventMoment === "LOGOUT" ? "Activalo antes de invalidar la sesion." : eventMoment === "DURING" ? "Llamalo cuando el usuario ya tenga una sesion activa." : "Llamalo despues de que el servidor confirme el guardado."}</p>
        <div className="integration-code-block"><pre><code>{eventExample}</code></pre><Button type="button" variant="secondary" onClick={() => void copy(eventExample, "event")}>{copied === "event" ? "Copiado" : "Copiar evento"}</Button></div>
      </section>
      <section className="integration-guide-step">
        <p>{eventMoment === "LOGIN" ? "Activalo despues de iniciar sesion correctamente." : eventMoment === "LOGOUT" ? "Activalo antes de invalidar la sesion." : eventMoment === "DURING" ? "Llamalo cuando el usuario ya tenga una sesion activa." : "Llamalo despues de que el servidor confirme el guardado."}</p>
      </section>
    </section>
  );
}

