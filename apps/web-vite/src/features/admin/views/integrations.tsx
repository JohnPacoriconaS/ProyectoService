"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { adminApi, type PageResult } from "@/lib/admin-api";
import {
  CreateIntegrationSchema,
  UpdateIntegrationSchema,
} from "@satisfaccion/schemas";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Integration, System } from "../types";
import {
  Badge,
  Button,
  EmptyState,
  ErrorPanel,
  Field,
  Icon,
  Modal,
  Pagination,
  SelectInput,
  Spinner,
  TextArea,
  formatDate,
  getErrorMessage,
} from "../components/admin-ui";
import { useAdminQuery } from "../hooks/use-admin-query";

export function IntegrationsView({
  onToast,
}: {
  onToast: (message: string) => void;
}) {
  const [modal, setModal] = useState(false);
  const [editingIntegration, setEditingIntegration] =
    useState<Integration | null>(null);
  const [newKey, setNewKey] = useState("");
  const [newWidgetId, setNewWidgetId] = useState("");
  const [keyPurpose, setKeyPurpose] = useState<"created" | "rotated">("created");
  const [saving, setSaving] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [query]);
  const fetchIntegrations = useCallback(async () => {
    const [integrationData, allIntegrationsFirstPage, systemData] = await Promise.all([
      adminApi<PageResult<Integration>>(
        `/integrations?${new URLSearchParams({ page: String(page), limit: "25", ...(search ? { q: search } : {}) })}`,
      ),
      adminApi<PageResult<Integration>>("/integrations?page=1&limit=100"),
      adminApi<PageResult<System>>("/systems?page=1&limit=100"),
    ]);
    const allIntegrations = [...allIntegrationsFirstPage.data];
    if (allIntegrationsFirstPage.pagination.totalPages > 1) {
      const remainingPages = await Promise.all(Array.from(
        { length: allIntegrationsFirstPage.pagination.totalPages - 1 },
        (_, index) => adminApi<PageResult<Integration>>(`/integrations?page=${index + 2}&limit=100`),
      ));
      remainingPages.forEach((result) => allIntegrations.push(...result.data));
    }
    return { integrations: integrationData, allIntegrations, systems: systemData.data };
  }, [page, search]);
  const {
    data,
    loading,
    error,
    reload: load,
  } = useAdminQuery(fetchIntegrations);
  useEffect(() => {
    const open = () => setModal(true);
    window.addEventListener("satisfaccion:create-integration", open);
    return () =>
      window.removeEventListener("satisfaccion:create-integration", open);
  }, []);
  const integrations = data?.integrations;
  const systems = data?.systems ?? [];
  const allIntegrations = data?.allIntegrations ?? [];
  const rows = integrations?.data ?? [];

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const allowedOrigins = String(form.get("allowedOrigins") || "")
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
    const parsedOrigins = (
      editingIntegration ? UpdateIntegrationSchema : CreateIntegrationSchema
    ).safeParse({ allowedOrigins });
    if (!parsedOrigins.success) {
      onToast(
        parsedOrigins.error.issues[0]?.message ??
          "Revisa los orígenes permitidos",
      );
      return;
    }
    setSaving(true);
    try {
      if (editingIntegration) {
        await adminApi(`/integrations/${editingIntegration.id}`, {
          method: "PATCH",
          body: JSON.stringify(parsedOrigins.data),
        });
        setModal(false);
        setEditingIntegration(null);
        onToast("Orígenes actualizados");
        await load();
      } else {
        const systemId = String(form.get("systemId"));
        const response = await adminApi<{ apiKey: string; integration: { id: string } }>(
          `/integrations/${systemId}`,
          { method: "POST", body: JSON.stringify(parsedOrigins.data) },
        );
        setNewKey(response.apiKey);
        setNewWidgetId(response.integration.id);
        setKeyPurpose("created");
        onToast("Integración creada");
        await load();
      }
    } catch (caught) {
      onToast(getErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  async function runAction(
    id: string,
    action: "activate" | "deactivate" | "rotate-key",
  ) {
    if (action === "deactivate" && !window.confirm("¿Desactivar esta integración? Los sitios que usan su API key dejarán de conectarse.")) return;
    if (action === "rotate-key" && !window.confirm("¿Rotar la API key? La clave anterior dejará de funcionar.")) return;
    setActingId(id);
    try {
      const result = await adminApi<{ apiKey?: string }>(
        `/integrations/${id}/${action}`,
        { method: "PATCH" },
      );
      if (action === "rotate-key" && result.apiKey) {
        setNewWidgetId(id);
        setNewKey(result.apiKey);
        setKeyPurpose("rotated");
      }
      else
        onToast(
          action === "activate"
            ? "Integración activada"
            : "Integración desactivada",
        );
      await load();
    } catch (caught) {
      onToast(getErrorMessage(caught));
    } finally {
      setActingId(null);
    }
  }

  if (loading) return <Spinner />;
  if (error) return <ErrorPanel message={error} retry={() => void load()} />;
  const availableSystems = systems.filter(
    (system) => !allIntegrations.some((item) => item.systemId === system.id),
  );
  return (
    <>
      <div className="integration-banner">
        <div className="integration-banner-icon">
          <Icon name="key" size={19} />
        </div>
        <div>
          <b>Protege tus credenciales</b>
          <p>
            Las claves se muestran una sola vez. Guárdalas en un gestor seguro y
            nunca las publiques en el navegador.
          </p>
        </div>
        <span className="integration-banner-tag">
          <Icon name="shield" size={14} /> SHA-256
        </span>
      </div>
      <div className="toolbar">
        <div className="search-box">
          <Icon name="search" size={17} />
          <input
            placeholder="Buscar integración…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>
      <section className="surface-card table-card">
        <div className="table-scroll">
          <Table className="data-table">
            <TableHeader>
              <TableRow>
                <TableHead>SERVICIO</TableHead>
                <TableHead>ID DEL WIDGET</TableHead>
                <TableHead>ORÍGENES PERMITIDOS</TableHead>
                <TableHead>FECHA DE ALTA</TableHead>
                <TableHead>ESTADO</TableHead>
                <TableHead>ACCIONES</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((integration) => (
                <TableRow key={integration.id}>
                  <TableCell>
                    <div className="system-cell">
                      <span className="system-avatar system-avatar-indigo">
                        {integration.system.name.slice(0, 1)}
                      </span>
                      <span>
                        <b>{integration.system.name}</b>
                        <small>{integration.system.code}</small>
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="origin-list">
                      <code>{integration.id}</code>
                      <button className="icon-button" title="Copiar ID del widget" aria-label="Copiar ID del widget" onClick={() => {
                        void navigator.clipboard.writeText(integration.id);
                        onToast("ID del widget copiado");
                      }}><Icon name="copy" size={14} /></button>
                    </div>
                  </TableCell>
                  <TableCell>
                    {integration.allowedOrigins.length ? (
                      <div className="origin-list">
                        {integration.allowedOrigins
                          .slice(0, 2)
                          .map((origin) => (
                            <code key={origin}>{origin}</code>
                          ))}
                        {integration.allowedOrigins.length > 2 && (
                          <span>+{integration.allowedOrigins.length - 2}</span>
                        )}
                      </div>
                    ) : (
                      <span className="muted-dash">
                        Sin restricción de origen
                      </span>
                    )}
                  </TableCell>
                  <TableCell>{formatDate(integration.createdAt)}</TableCell>
                  <TableCell>
                    <Badge tone={integration.active ? "green" : "rose"}>
                      {integration.active ? "Activa" : "Inactiva"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="row-actions">
                      <button
                        className="icon-button"
                        title="Editar orígenes"
                        aria-label="Editar orígenes"
                        onClick={() => {
                          setEditingIntegration(integration);
                          setNewKey("");
                          setNewWidgetId("");
                          setModal(true);
                        }}
                      >
                        <Icon name="edit" size={15} />
                      </button>
                      <button
                        className="icon-button"
                        title="Rotar API Key"
                        aria-label="Rotar API Key"
                        onClick={() =>
                          void runAction(integration.id, "rotate-key")
                        }
                        disabled={!integration.active || actingId === integration.id}
                      >
                        <Icon name="key" size={16} />
                      </button>
                      {integration.active ? (
                        <button
                          className="icon-button icon-danger"
                          title="Desactivar"
                          aria-label="Desactivar"
                          onClick={() =>
                            void runAction(integration.id, "deactivate")
                          }
                          disabled={actingId === integration.id}
                        >
                          <Icon name="close" size={16} />
                        </button>
                      ) : (
                        <button
                          className="icon-button icon-success"
                          title="Activar"
                          aria-label="Activar"
                          onClick={() =>
                            void runAction(integration.id, "activate")
                          }
                          disabled={actingId === integration.id}
                        >
                          <Icon name="check" size={16} />
                        </button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {!rows.length && (
          <EmptyState
            title={
              query
                ? "No encontramos coincidencias"
                : "Todavía no hay integraciones"
            }
            message={
              query
                ? "Prueba con otro nombre de servicio."
                : "Crea una integración para generar la primera API Key."
            }
          />
        )}
      </section>
      {integrations && integrations.pagination.totalPages > 1 && (
        <Pagination
          page={page}
          totalPages={integrations.pagination.totalPages}
          onChange={setPage}
        />
      )}
      {modal && !newKey && (
        <Modal
          title={
            editingIntegration ? "Editar integración" : "Conectar un sistema"
          }
          description={
            editingIntegration
              ? `Actualiza los orígenes de ${editingIntegration.system.name}.`
              : "Generaremos una API Key única para esta integración."
          }
          onClose={() => {
            setModal(false);
            setEditingIntegration(null);
          }}
        >
          <form className="form-stack modal-form" onSubmit={create}>
            {editingIntegration ? (
              <div className="integration-edit-name">
                <span className="system-avatar system-avatar-indigo">
                  {editingIntegration.system.name.slice(0, 1)}
                </span>
                <span>
                  <b>{editingIntegration.system.name}</b>
                  <small>{editingIntegration.system.code}</small>
                </span>
              </div>
            ) : (
              <Field label="Sistema universitario">
                <SelectInput name="systemId" required defaultValue="">
                  <option value="" disabled>
                    Selecciona un sistema
                  </option>
                  {availableSystems.map((system) => (
                    <option key={system.id} value={system.id}>
                      {system.name} · {system.code}
                    </option>
                  ))}
                </SelectInput>
              </Field>
            )}
            <Field
              label="Orígenes permitidos"
              hint="Un origen por línea. Ejemplo: https://portal.universidad.edu.bo"
            >
              <TextArea
                name="allowedOrigins"
                rows={4}
                defaultValue={editingIntegration?.allowedOrigins.join("\n")}
                placeholder="https://portal.universidad.edu.bo"
              />
            </Field>
            {!editingIntegration && (
              <div className="modal-note">
                <Icon name="shield" size={16} /> Cada sistema solo puede tener
                una integración registrada.
              </div>
            )}
            <div className="modal-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setModal(false);
                  setEditingIntegration(null);
                }}
              >
                Cancelar
              </Button>
              <Button
                disabled={
                  saving || (!editingIntegration && !availableSystems.length)
                }
              >
                {saving
                  ? "Guardando…"
                  : editingIntegration
                    ? "Guardar cambios"
                    : "Crear integración"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {(newKey || newWidgetId) && (
        <Modal
          title={keyPurpose === "created" ? "Integración creada" : "API key rotada"}
          description={keyPurpose === "created" ? "Usa el ID público para configurar el widget y guarda la API key privada una sola vez." : "La API key anterior queda invalidada. Actualiza el secreto en el servidor que integra el sistema."}
          onClose={() => {
            setNewKey("");
            setNewWidgetId("");
            setModal(false);
          }}
        >
          <div className="key-reveal"><span>ID DEL WIDGET (PÚBLICO)</span><code>{newWidgetId}</code></div>
          <Button className="copy-key-button" variant="secondary" onClick={() => {
            void navigator.clipboard.writeText(newWidgetId);
            onToast("ID del widget copiado");
          }}><Icon name="copy" size={16} /> Copiar ID del widget</Button>
          <div className="key-reveal"><span>INICIALIZACIÓN SEGURA</span><code>{`SatisfaccionWidget.init({
  apiUrl: "https://TU-API",
  getUserToken: async () => {
    const response = await fetch("/api/satisfaccion/user-token", { credentials: "same-origin", cache: "no-store" });
    if (!response.ok) throw new Error("No hay una sesión institucional activa.");
    return (await response.json()).accessToken;
  },
  trigger: "LOGIN"
});`}</code></div>
          {newKey && <><div className="key-reveal"><span>API KEY PRIVADA · MOSTRADA UNA SOLA VEZ</span><code>{newKey}</code></div><Button className="copy-key-button" variant="secondary" onClick={() => {
            void navigator.clipboard.writeText(newKey).then(() => onToast("API key copiada")).catch(() => onToast("No se pudo copiar la API key"));
          }}><Icon name="copy" size={16} /> Copiar API key</Button></>}
          <div className="modal-warning">
            <Icon name="shield" size={17} />
            <span>
              Guarda la clave ahora en un gestor seguro. Al cerrar esta ventana no podrás volver a consultarla.

            </span>
          </div>
          <div className="modal-actions">
            <Button
              className="full-button"
              onClick={() => {
                setNewKey("");
                setNewWidgetId("");
                setModal(false);
              }}
            >
              Entendido, ya la guardé
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
