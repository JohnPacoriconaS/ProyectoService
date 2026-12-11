import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { adminApi } from "@/lib/admin-api";
import type { System } from "../types";
import { Badge, Button, Icon, SelectInput, formatDate, getErrorMessage } from "../components/admin-ui";
import { integrationFrameworks, makeHostControllerCode, makeWidgetCode, splitHostControllerCode, type IntegrationCodeFile, type IntegrationFramework } from "./integration-templates";

const triggerLabels: Record<string, string> = {
  LOGIN: "Al iniciar sesión",
  LOGOUT: "Al salir del sistema",
  MANUAL: "Antes de terminar una tarea o actividad",
};
const frequencyLabels: Record<string, string> = {
  DAY: "día(s)", WEEK: "semana(s)", MONTH: "mes(es)", YEAR: "año(s)",
};
const widgetCodePlacement: Record<IntegrationFramework, string> = {
  Laravel: "Vista Blade autenticada, por ejemplo resources/views/layouts/app.blade.php.",
  "CodeIgniter 4": "Vista PHP autenticada, por ejemplo app/Views/layouts/main.php.",
  "CodeIgniter 3": "Vista PHP autenticada del layout, por ejemplo application/views/layouts/main.php.",
  "Next.js": "Componente cliente del App Router que tenga acceso a la sesión.",
  NestJS: "Vista del frontend conectado; NestJS aloja la ruta segura del servidor, no la interfaz.",
};
function colorizeCode(source: string) {
  const tokenPattern = /(\/\/[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:const|let|var|function|return|export|import|from|async|await|class|new|if|throw|try|catch|public|private|static|use|namespace|extends|true|false|null)\b|\$[A-Za-z_][\w]*)/g;
  return source.split(tokenPattern).map((part, index) => {
    let kind = "plain";
    if (part.startsWith("//") || part.startsWith("#")) kind = "comment";
    else if (/^["']/.test(part)) kind = "string";
    else if (part.startsWith("$")) kind = "variable";
    else if (/^(const|let|var|function|return|export|import|from|async|await|class|new|if|throw|try|catch|public|private|static|use|namespace|extends|true|false|null)$/.test(part)) kind = "keyword";
    return <span className={`integration-token-${kind}`} key={index}>{part}</span>;
  });
}

type PublicWidgetConfig = { apiUrl: string; sdkUrl: string };
type Props = {
  system: System;
  onBack: () => void;
  onEdit: (system: System) => void;
  onDeactivate: (system: System) => void;
  onToast: (message: string) => void;
};

export function SystemDetailScreen({ system, onBack, onEdit, onDeactivate, onToast }: Props) {
  const [framework, setFramework] = useState<IntegrationFramework>(integrationFrameworks[0]);
  const [publicConfig, setPublicConfig] = useState<PublicWidgetConfig>({ apiUrl: "", sdkUrl: "" });
  const [newApiKey, setNewApiKey] = useState("");
  const [revealedApiKey, setRevealedApiKey] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
  const [loadingApiKey, setLoadingApiKey] = useState(false);
  const [rotating, setRotating] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/widget-config", { cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<Partial<PublicWidgetConfig>> : null)
      .then((config) => {
        if (active && config) setPublicConfig({ apiUrl: config.apiUrl ?? "", sdkUrl: config.sdkUrl ?? "" });
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setNewApiKey("");
    setRevealedApiKey("");
    setShowApiKey(false);
  }, [system.integration?.id]);

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      onToast(`${label} copiado`);
    } catch {
      onToast(`No se pudo copiar ${label.toLowerCase()}`);
    }
  }

  async function rotateApiKey() {
    const integrationId = system.integration?.id;
    if (!integrationId || !window.confirm("La clave actual dejará de funcionar. ¿Generar una nueva API key?")) return;
    setRotating(true);
    try {
      const result = await adminApi<{ apiKey: string }>(`/integrations/${integrationId}/rotate-key`, { method: "PATCH" });
      setNewApiKey(result.apiKey);
      setRevealedApiKey("");
      setShowApiKey(true);
      onToast("Nueva API key generada. Guárdala y actualiza el sistema integrado.");
    } catch (caught) {
      onToast(getErrorMessage(caught));
    } finally {
      setRotating(false);
    }
  }

  async function toggleApiKeyVisibility() {
    if (showApiKey) {
      setShowApiKey(false);
      return;
    }
    if (newApiKey || revealedApiKey) {
      setShowApiKey(true);
      return;
    }
    const integrationId = system.integration?.id;
    if (!integrationId) return;
    setLoadingApiKey(true);
    try {
      const result = await adminApi<{ apiKey: string }>(`/integrations/${integrationId}/key`);
      setRevealedApiKey(result.apiKey);
      setShowApiKey(true);
    } catch (caught) {
      onToast(getErrorMessage(caught));
    } finally {
      setLoadingApiKey(false);
    }
  }

  const configuration = system.configuration;
  const integrationCode = makeWidgetCode(framework, publicConfig.apiUrl, publicConfig.sdkUrl);
  const controllerCode = makeHostControllerCode(framework);
  const widgetPlacement = `${widgetCodePlacement[framework]} Llama afterLogin al completar el inicio de sesión. Los formularios se interceptan antes de enviarse y las salidas comunes antes de cerrar sesión. Usa data-satisfaccion-manual en botones/tareas sin formulario, data-satisfaccion-logout en salidas y data-satisfaccion-ignore para excluir controles.`;
  const serverConfigFile = framework === "CodeIgniter 3"
    ? { path: "Variables de entorno del servidor PHP", language: "ENV" as const }
    : { path: framework === "Next.js" ? ".env.local" : ".env", language: "ENV" as const };
  const codeFiles: IntegrationCodeFile[] = [
    ...splitHostControllerCode(framework, controllerCode),
    {
      ...serverConfigFile,
      code: `SATISFACCION_API_URL=${publicConfig.apiUrl || "https://TU_API"}\nSATISFACCION_INTEGRATION_ID="PEGA_AQUI_EL_ID_DE_INTEGRACION"\nSATISFACCION_API_KEY="PEGA_AQUI_LA_API_KEY_PRIVADA"`,
    },
    ...(framework === "Laravel" ? [{
      path: "resources/views/layouts/app.blade.php",
      language: "HTML" as const,
      code: '<meta name="csrf-token" content="{{ csrf_token() }}">',
    }] : []),
    ...(framework === "CodeIgniter 4" ? [{
      path: "app/Views/layouts/main.php",
      language: "HTML" as const,
      code: '<meta name="csrf-header" content="<?= csrf_header() ?>">\n<meta name="csrf-token" content="<?= csrf_hash() ?>">',
    }] : []),
    ...(framework === "CodeIgniter 3" ? [{
      path: "application/views/layouts/main.php",
      language: "HTML" as const,
      code: '<meta name="csrf-token-name" content="<?php echo $this->security->get_csrf_token_name(); ?>">\n<meta name="csrf-token" content="<?php echo $this->security->get_csrf_hash(); ?>">',
    }] : []),
    ...(framework === "NestJS" ? [{
      path: "src/app.module.ts",
      language: "TS" as const,
      code: 'import { SatisfaccionModule } from "./satisfaccion/satisfaccion.module";\n\n@Module({ imports: [SatisfaccionModule] })',
    }] : []),
  ];
  const currentApiKey = newApiKey || revealedApiKey;

  return (
    <main className="system-detail-page">
      <Button type="button" variant="ghost" onClick={onBack}><Icon name="chevron" size={15} /> Volver a sistemas</Button>
      <header className="system-detail-header">
        <div><span className="section-kicker">DETALLE DEL SISTEMA</span><h2>{system.name}</h2><p>{system.description || "Sin descripción"}</p></div>
        <div className="row-actions">
          <Button type="button" variant="secondary" onClick={() => onEdit(system)}><Icon name="edit" size={15} /> Editar</Button>
          <Button type="button" variant="danger" onClick={() => onDeactivate(system)}><Icon name="trash" size={15} /> Desactivar</Button>
        </div>
      </header>

      <section className="surface-card system-detail-section">
        <h3>Información del sistema</h3>
        <dl className="system-detail-grid">
          <div><dt>ID del sistema</dt><dd><code>{system.id}</code><button className="icon-button" aria-label="Copiar ID del sistema" onClick={() => void copy(system.id, "ID del sistema")}><Icon name="copy" size={14} /></button></dd></div>
          <div><dt>Código</dt><dd><code>{system.code}</code><button className="icon-button" aria-label="Copiar código" onClick={() => void copy(system.code, "Código")}><Icon name="copy" size={14} /></button></dd></div>
          <div><dt>URL base</dt><dd>{system.baseUrl || "Sin URL"}</dd></div>
          <div><dt>Creado</dt><dd>{formatDate(system.createdAt, true)}</dd></div>
          <div><dt>Estado</dt><dd>{system.active ? "Activo" : "Inactivo"}</dd></div>
        </dl>
      </section>

      <section className="surface-card system-detail-section">
        <div className="system-admin-section-heading"><h3>Integración del widget</h3><Badge tone={system.integration?.active ? "green" : "neutral"}>{system.integration ? system.integration.active ? "Activa" : "Inactiva" : "Sin integrar"}</Badge></div>
        {system.integration ? <>
          <dl className="system-detail-grid">
            <div><dt>ID público de integración / widget</dt><dd><code>{system.integration.id}</code><button className="icon-button" aria-label="Copiar ID de integración" onClick={() => void copy(system.integration!.id, "ID de integración")}><Icon name="copy" size={14} /></button></dd></div>
            <div><dt>Creada</dt><dd>{formatDate(system.integration.createdAt, true)}</dd></div>
            <div className="system-detail-wide"><dt>Dominios autorizados</dt><dd>{system.integration.allowedOrigins.length ? system.integration.allowedOrigins.map((origin) => <code className="system-origin-chip" key={origin}>{origin}</code>) : "Ninguno"}</dd></div>
            <div className="system-detail-wide"><dt>API key privada</dt><dd className="system-api-key-row">
              <code>{showApiKey && currentApiKey ? currentApiKey : "sat_••••••••••••••••••••••••"}</code>
              <button className="icon-button" type="button" onClick={() => void toggleApiKeyVisibility()} disabled={loadingApiKey} aria-label={showApiKey ? "Ocultar API key" : "Mostrar API key"} title={showApiKey ? "Ocultar API key" : "Mostrar API key"}>
                {showApiKey ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
              {currentApiKey && <button className="icon-button" type="button" aria-label="Copiar API key" title="Copiar API key" onClick={() => void copy(currentApiKey, "API key")}><Icon name="copy" size={14} /></button>}
            </dd></div>
          </dl>
          <Button type="button" variant="secondary" disabled={rotating || !system.integration.active} onClick={() => void rotateApiKey()}>{rotating ? "Generando…" : "Generar una nueva API key"}</Button>
          <p className="modal-note">Las claves nuevas se pueden consultar con el ícono del ojo. Si esta integración es anterior y no se puede mostrar, genera una nueva; la clave anterior dejará de funcionar.</p>
        </> : <p className="system-admin-empty">Este sistema aún no tiene una integración.</p>}
      </section>

      <section className="surface-card system-detail-section">
        <div className="system-admin-section-heading"><h3>Configuración del widget</h3><Badge tone={configuration?.active ? "green" : "neutral"}>{!configuration ? "Sin configurar" : configuration.active ? "Habilitado" : "Pausado"}</Badge></div>
        {configuration ? <dl className="system-detail-grid">
          <div><dt>ID de configuración</dt><dd><code>{configuration.id}</code></dd></div>
          <div><dt>Momentos configurados</dt><dd>{configuration.triggerMoments.map((trigger) => triggerLabels[trigger] ?? trigger).join(", ") || "Ninguno"}</dd></div>
          <div><dt>Frecuencia</dt><dd>Cada {configuration.frequencyInterval} {frequencyLabels[configuration.frequencyUnit] ?? configuration.frequencyUnit}; máximo {configuration.maxEvaluations}</dd></div>
          <div><dt>Demora</dt><dd>{configuration.promptDelaySeconds > 0 ? `${configuration.promptDelaySeconds} s` : `${configuration.promptDelayMinutes} min`}</dd></div>
          <div><dt>Permitir omitir</dt><dd>{configuration.allowSkip ? "Sí" : "No"}</dd></div>
          <div><dt>Permitir comentarios</dt><dd>{configuration.allowComments ? "Sí" : "No"}</dd></div>
          <div><dt>Creada</dt><dd>{formatDate(configuration.createdAt, true)}</dd></div>
          <div><dt>Actualizada</dt><dd>{formatDate(configuration.updatedAt, true)}</dd></div>
        </dl> : <p className="system-admin-empty">Este sistema aún no tiene una configuración guardada.</p>}
      </section>

      <section className="surface-card system-detail-section">
        <h3>Controlador y ruta del sistema anfitrión</h3>
        <p className="modal-note">El controlador lee la cuenta desde la sesión autenticada del sistema donde se instala el servicio. Protege la ruta con el guard de sesión que ya usa esa aplicación; no recibas el ID de usuario desde el navegador.</p>
        <label className="system-framework-field" htmlFor="integration-framework">Framework del sistema</label>
        <SelectInput id="integration-framework" value={framework} onChange={(event) => setFramework(event.target.value as IntegrationFramework)}>
          {integrationFrameworks.map((item) => <option key={item} value={item}>{item}</option>)}
        </SelectInput>
        {system.integration && <>
          <div className="system-code-heading"><h4>Activación automática del widget</h4><Button type="button" variant="secondary" onClick={() => void copy(integrationCode, "Código de activación")}><Icon name="copy" size={14} /> Copiar activación</Button></div>
          <p className="integration-placement-note">Intercepta los envíos de formularios y las salidas comunes antes de continuar. {widgetPlacement}</p>
          <article className="integration-code-file integration-code-file--js">
            <header className="integration-code-file-header">
              <div className="integration-code-file-path"><span>JS</span><strong>Inicialización del widget</strong></div>
              <span className="integration-language-tag">HTML + JS</span>
            </header>
            <pre className="system-integration-code"><code>{colorizeCode(integrationCode)}</code></pre>
          </article>
        </>}
        <div className="system-code-heading"><h4>Archivos del servidor</h4><Button type="button" variant="secondary" onClick={() => void copy(controllerCode, "Código del servidor")}><Icon name="copy" size={14} /> Copiar todo</Button></div>
        <p className="integration-placement-note">Cada bloque indica el archivo donde debes pegarlo. Configura la API key solo en el archivo <code>.env</code> del servidor.</p>
        <div className="integration-code-files">
          {codeFiles.map((file, index) => (
            <article className={`integration-code-file integration-code-file--${file.language.toLowerCase()}`} key={file.path}>
              <header className="integration-code-file-header">
                <div className="integration-code-file-path"><span>{String(index + 1).padStart(2, "0")}</span><strong>{file.path}</strong></div>
                <div className="integration-code-file-actions"><span className="integration-language-tag">{file.language}</span><Button type="button" variant="ghost" onClick={() => void copy(file.code, file.path)}>Copiar archivo</Button></div>
              </header>
              <pre className="system-integration-code"><code>{colorizeCode(file.code)}</code></pre>
            </article>
          ))}
        </div>
        <p className="modal-note">Configura en el servidor la URL de la API, el ID de integración mostrado arriba y la API key privada. El ejemplo firma la solicitud con HMAC y envía la identidad autenticada desde el servidor. Mantén la API key fuera del navegador.</p>
      </section>
    </main>
  );
}
