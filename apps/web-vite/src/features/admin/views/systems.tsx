"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { adminApi, type PageResult } from "@/lib/admin-api";
import { CreateIntegrationSchema, CreateSystemSchema, UpdateSystemSchema } from "@satisfaccion/schemas";
import type { System } from "../types";
import { SystemDetailScreen } from "./system-detail-screen";
import {
  Badge,
  Button,
  EmptyState,
  ErrorPanel,
  Field,
  Icon,
  Modal,
  Pagination,
  Spinner,
  TextArea,
  TextInput,
  formatDate,
  getErrorMessage,
} from "../components/admin-ui";
import { useAdminQuery } from "../hooks/use-admin-query";


export function SystemsView({
  onToast,
  active = true,
  onDetailChange,
}: {
  onToast: (message: string) => void;
  active?: boolean;
  onDetailChange?: (open: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<System | null>(null);
  const [selectedSystem, setSelectedSystem] = useState<System | null>(null);
  const [createdCredentials, setCreatedCredentials] = useState<{ widgetId: string; apiKey: string } | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [query]);
  const fetchSystems = useCallback(() => {
    const params = new URLSearchParams({ page: String(page), limit: "25" });
    if (search) params.set("q", search);
    return adminApi<PageResult<System>>(`/systems?${params}`);
  }, [page, search]);
  const {
    data: result,
    loading,
    error,
    reload: load,
  } = useAdminQuery(fetchSystems);
  useEffect(() => {
    const open = () => {
      setEditing(null);
      setModal(true);
    };
    window.addEventListener("satisfaccion:create-system", open);
    return () => window.removeEventListener("satisfaccion:create-system", open);
  }, []);
  const systems = result?.data ?? [];
  useEffect(() => {
    if (!active || !selectedSystem) return;
    let current = true;
    adminApi<System>(`/systems/${selectedSystem.id}`)
      .then((fresh) => { if (current) setSelectedSystem(fresh); })
      .catch((caught) => { if (current) onToast(getErrorMessage(caught)); });
    return () => { current = false; };
  }, [active, onToast, selectedSystem?.id]);
  useEffect(() => {
    if (active || !selectedSystem) return;
    setSelectedSystem(null);
    onDetailChange?.(false);
  }, [active, onDetailChange, selectedSystem]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = {
      name: String(form.get("name")),
      code: String(form.get("code")),
      description: String(form.get("description") || "") || undefined,
      baseUrl: String(form.get("baseUrl") || "") || undefined,
    };
    const allowedOrigins = String(form.get("allowedOrigins") || "")
      .split(/\r?\n|,/)
      .map((origin) => origin.trim())
      .filter(Boolean);
    if (!editing && !allowedOrigins.length) {
      onToast("Agrega al menos un dominio para iniciar la integración");
      return;
    }
    let integrationOrigins: string[] = [];
    if (!editing) {
      const parsedOrigins = CreateIntegrationSchema.safeParse({ allowedOrigins });
      if (!parsedOrigins.success) {
        onToast(parsedOrigins.error.issues[0]?.message ?? "Revisa el dominio permitido");
        return;
      }
      integrationOrigins = parsedOrigins.data.allowedOrigins;
    }
    const parsed = (
      editing ? UpdateSystemSchema : CreateSystemSchema
    ).safeParse(body);
    if (!parsed.success) {
      onToast(
        parsed.error.issues[0]?.message ?? "Revisa los datos del sistema",
      );
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await adminApi(`/systems/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(parsed.data),
        });
        setModal(false);
        onToast("Sistema actualizado");
      } else {
        const system = await adminApi<System>("/systems", {
          method: "POST",
          body: JSON.stringify(parsed.data),
        });
        try {
          const integration = await adminApi<{ integration: { id: string }; apiKey: string }>(
            `/integrations/${system.id}`,
            { method: "POST", body: JSON.stringify({ allowedOrigins: integrationOrigins }) },
          );
          setCreatedCredentials({ widgetId: integration.integration.id, apiKey: integration.apiKey });
          onToast("Sistema e integración creados");
        } catch (caught) {
          setModal(false);
          onToast(`Sistema creado, pero no se pudo iniciar la integración: ${getErrorMessage(caught)}`);
        }
      }
      await load();
    } catch (caught) {
      onToast(getErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  async function deactivate(system: System) {
    if (!window.confirm(`¿Desactivar el sistema ${system.name}?`)) return;
    try {
      await adminApi(`/systems/${system.id}`, { method: "DELETE" });
      if (selectedSystem?.id === system.id) {
        setSelectedSystem(null);
        onDetailChange?.(false);
      }
      onToast("Sistema desactivado");
      await load();
    } catch (caught) {
      onToast(getErrorMessage(caught));
    }
  }

  if (loading) return <Spinner />;
  if (error) return <ErrorPanel message={error} retry={() => void load()} />;
  if (selectedSystem) return <SystemDetailScreen
    system={selectedSystem}
    onBack={() => { setSelectedSystem(null); onDetailChange?.(false); }}
    onEdit={(system) => { setSelectedSystem(null); onDetailChange?.(false); setEditing(system); setModal(true); }}
    onDeactivate={(system) => void deactivate(system)}
    onToast={onToast}
  />;
  return (
    <>
      <div className="toolbar">
        <div className="search-box">
          <Icon name="search" size={17} />
          <input
            placeholder="Buscar sistema por nombre"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>
      <section className="systems-grid" aria-label="Sistemas registrados">
        {systems.map((system) => (
          <button type="button" className="surface-card system-summary-card" key={system.id} aria-label={`Ver detalles de ${system.name}`} onClick={() => { setSelectedSystem(system); onDetailChange?.(true); }}>
            <span className="system-card-symbol" aria-hidden="true">{system.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span>
            <span className="system-summary-copy">
              <span className="system-card-eyebrow">Sistema universitario</span>
              <b>{system.name}</b>
              <span className="system-card-meta"><code>{system.code}</code><small>Creado {formatDate(system.createdAt)}</small></span>
            </span>
            <span className="system-card-trailing">
              <Badge tone={system.active ? "green" : "neutral"}>{system.active ? "Activo" : "Inactivo"}</Badge>
              <span className="system-card-open" aria-hidden="true"><Icon name="chevron" size={16} /></span>
            </span>
          </button>
        ))}
        {!systems.length && (
          <EmptyState
            title={search ? "No encontramos coincidencias" : "Aún no hay sistemas"}
            message={search ? "Prueba con otro nombre." : "Crea el primer sistema universitario para empezar a integrar servicios."}
            action={!search && <Button onClick={() => setModal(true)}><Icon name="plus" size={15} /> Crear sistema</Button>}
          />
        )}
      </section>
      {result && result.pagination.totalPages > 1 && (
        <Pagination
          page={page}
          totalPages={result.pagination.totalPages}
          onChange={setPage}
        />
      )}
      <p className="table-footnote">
        <Icon name="shield" size={14} /> Los sistemas desactivados dejan de
        emitir invitaciones, pero conservan su historial.
      </p>
      {modal && (
        <Modal
          title={createdCredentials ? "Sistema e integración listos" : editing ? "Editar sistema" : "Nuevo sistema"}
          description={createdCredentials ? "Guarda la API key privada ahora; solo se muestra una vez." : editing ? "Actualiza los datos del servicio." : "Registra el servicio y deja lista su integración en este mismo paso."}
          onClose={() => { setModal(false); setCreatedCredentials(null); }}
        >
          {createdCredentials ? (
            <div className="form-stack modal-form">
              <div className="key-reveal"><span>ID DEL WIDGET (PÚBLICO)</span><code>{createdCredentials.widgetId}</code></div>
              <Button type="button" variant="secondary" onClick={() => void navigator.clipboard.writeText(createdCredentials.widgetId).then(() => onToast("ID del widget copiado"))}><Icon name="copy" size={16} /> Copiar ID del widget</Button>
              <div className="key-reveal"><span>API KEY PRIVADA · MOSTRADA UNA SOLA VEZ</span><code>{createdCredentials.apiKey}</code></div>
              <Button type="button" variant="secondary" onClick={() => void navigator.clipboard.writeText(createdCredentials.apiKey).then(() => onToast("API key copiada")).catch(() => onToast("No se pudo copiar la API key"))}><Icon name="copy" size={16} /> Copiar API key</Button>
              <div className="modal-warning"><Icon name="shield" size={17} /><span>Guarda la API key en el servidor del sistema. No la pongas en el navegador.</span></div>
              <div className="modal-actions"><Button type="button" onClick={() => { setModal(false); setCreatedCredentials(null); }}>Listo</Button></div>
            </div>
          ) : (
          <form className="form-stack modal-form" onSubmit={save}>
            <Field label="Nombre del servicio">
              <TextInput
                name="name"
                defaultValue={editing?.name}
                placeholder="Ej. Biblioteca Central"
                minLength={3}
                maxLength={100}
                required
              />
            </Field>
            <Field label="Código único">
              <TextInput
                name="code"
                defaultValue={editing?.code}
                placeholder="BIBLIOTECA"
                minLength={2}
                maxLength={30}
                required
              />
            </Field>
            <Field
              label="URL base"
              hint="Opcional. Se usa como referencia para la integración."
            >
              <TextInput
                name="baseUrl"
                defaultValue={editing?.baseUrl ?? ""}
                type="url"
                placeholder="https://servicio.universidad.edu.bo"
              />
            </Field>
            <Field label="Descripción">
              <TextArea
                name="description"
                defaultValue={editing?.description ?? ""}
                placeholder="Describe brevemente este servicio…"
                rows={3}
              />
            </Field>
            {!editing && (
              <Field label="Dominio permitido para el widget" hint="Origen exacto, por ejemplo https://portal.universidad.edu.bo. Puedes agregar varios, uno por línea.">
                <TextArea name="allowedOrigins" placeholder="https://portal.universidad.edu.bo" rows={2} required />
              </Field>
            )}
            <div className="modal-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setModal(false)}
              >
                Cancelar
              </Button>
              <Button disabled={saving}>
                {saving
                  ? "Guardando…"
                  : editing
                    ? "Guardar cambios"
                    : "Crear sistema"}
              </Button>
            </div>
          </form>
          )}
        </Modal>
      )}
    </>
  );
}
