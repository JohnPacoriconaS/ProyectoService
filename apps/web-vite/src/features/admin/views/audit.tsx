"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, type PageResult } from "@/lib/admin-api";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AuditEntry } from "../types";
import {
  Badge,
  Button,
  EmptyState,
  ErrorPanel,
  Icon,
  Modal,
  Pagination,
  Spinner,
  formatDate,
} from "../components/admin-ui";
import { useAdminQuery } from "../hooks/use-admin-query";

export function AuditView() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const [entity, setEntity] = useState("");
  const [entityQuery, setEntityQuery] = useState("");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AuditEntry | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setEntity(entityQuery.trim());
      setPage(1);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [entityQuery]);
  const query = useCallback(async () => {
    const params = new URLSearchParams({ page: String(page), limit: "15" });
    if (action) params.set("action", action);
    if (entity) params.set("entity", entity);
    return adminApi<PageResult<AuditEntry>>(`/audit?${params}`);
  }, [page, action, entity]);
  const { data: result, loading, error, reload: load } = useAdminQuery(query);

  async function loadDetail(id: string) {
    setDetailId(id);
    setDetail(null);
    setDetailLoading(true);
    setDetailError("");
    try {
      setDetail(await adminApi<AuditEntry>(`/audit/${id}`));
    } catch (caught) {
      setDetailError(caught instanceof Error ? caught.message : "No se pudo consultar el evento.");
    } finally {
      setDetailLoading(false);
    }
  }

  function closeDetail() {
    setDetailId(null);
    setDetail(null);
    setDetailError("");
  }
  return (
    <>
      <section className="audit-summary surface-card">
        <div className="audit-summary-icon">
          <Icon name="shield" size={21} />
        </div>
        <div>
          <b>Actividad administrativa</b>
          <p>
            Los cambios de configuración y gestión quedan registrados con fecha
            y responsable.
          </p>
        </div>
        <span className="audit-total">
          <b>{result?.pagination.total.toLocaleString("es-BO") ?? "—"}</b>
          <small>eventos</small>
        </span>
      </section>
      <div className="toolbar audit-toolbar">
        <div className="search-box">
          <Icon name="filter" size={17} />
          <select
            aria-label="Filtrar por acción"
            value={action}
            onChange={(event) => {
              setAction(event.target.value);
              setPage(1);
            }}
          >
            <option value="">Todas las acciones</option>
            <option value="CREATE">Creación</option>
            <option value="UPDATE">Actualización</option>
            <option value="DELETE">Desactivación</option>
          </select>
        </div>
        <div className="search-box">
          <Icon name="search" size={17} />
          <input
            placeholder="Filtrar por entidad…"
            value={entityQuery}
            onChange={(event) => {
              setEntityQuery(event.target.value);
            }}
          />
        </div>
        <Button variant="secondary" onClick={() => void load()}>
          <Icon name="refresh" size={15} /> Actualizar
        </Button>
      </div>
      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorPanel message={error} retry={() => void load()} />
      ) : (
        <section className="surface-card table-card">
          <div className="table-scroll">
            <Table className="data-table">
              <TableHeader>
                <TableRow>
                  <TableHead>FECHA Y HORA</TableHead>
                  <TableHead>ADMINISTRADOR</TableHead>
                  <TableHead>ACCIÓN</TableHead>
                  <TableHead>ENTIDAD</TableHead>
                  <TableHead>DETALLE</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result?.data.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>{formatDate(entry.createdAt, true)}</TableCell>
                    <TableCell>
                      {entry.admin ? (
                        <div className="admin-cell">
                          <span className="mini-avatar">
                            {entry.admin.fullName.slice(0, 1)}
                          </span>
                          <span>
                            <b>{entry.admin.fullName}</b>
                            <small>{entry.admin.email}</small>
                          </span>
                        </div>
                      ) : (
                        <span className="muted-dash">
                          Administrador eliminado
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        tone={
                          entry.action === "CREATE"
                            ? "green"
                            : entry.action === "DELETE"
                              ? "rose"
                              : "blue"
                        }
                      >
                        {entry.action === "CREATE"
                          ? "Creación"
                          : entry.action === "DELETE"
                            ? "Desactivación"
                            : "Actualización"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <code className="code-chip">{entry.entity}</code>
                    </TableCell>
                    <TableCell className="comment-cell">
                      <button className="text-link" onClick={() => void loadDetail(entry.id)}>
                        Ver detalle
                      </button>
                      {entry.description || (
                        <span className="muted-dash">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {!result?.data.length && (
            <EmptyState
              title="Todavía no hay actividad"
              message="Las acciones administrativas aparecerán aquí."
            />
          )}
        </section>
      )}
      {result && result.pagination.totalPages > 1 && (
        <Pagination
          page={page}
          totalPages={result.pagination.totalPages}
          onChange={setPage}
        />
      )}
      {detailId && (
        <Modal title="Detalle del evento" description="Informacion registrada en la auditoria administrativa." onClose={closeDetail}>
          {detailLoading ? (
            <Spinner />
          ) : detailError ? (
            <ErrorPanel message={detailError} retry={() => void loadDetail(detailId)} />
          ) : detail ? (
            <dl className="grid gap-3 text-sm">
              <div><dt className="text-[var(--admin-muted)]">Fecha</dt><dd>{formatDate(detail.createdAt, true)}</dd></div>
              <div><dt className="text-[var(--admin-muted)]">Administrador</dt><dd>{detail.admin?.fullName ?? "Administrador eliminado"}{detail.admin?.email ? ` · ${detail.admin.email}` : ""}</dd></div>
              <div><dt className="text-[var(--admin-muted)]">Accion</dt><dd>{detail.action}</dd></div>
              <div><dt className="text-[var(--admin-muted)]">Entidad</dt><dd>{detail.entity}</dd></div>
              <div><dt className="text-[var(--admin-muted)]">Identificador</dt><dd className="break-all font-mono text-xs">{detail.entityId ?? "No disponible"}</dd></div>
              <div><dt className="text-[var(--admin-muted)]">Descripcion</dt><dd className="break-words">{detail.description ?? "Sin descripcion"}</dd></div>
            </dl>
          ) : null}
        </Modal>
      )}
    </>
  );
}
