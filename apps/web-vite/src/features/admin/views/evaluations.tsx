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
import type { HistoryEntry, System, SystemReport } from "../types";
import {
  EmptyState,
  ErrorPanel,
  Field,
  Icon,
  Pagination,
  Spinner,
  TextInput,
  formatDate,
} from "../components/admin-ui";
import { useAdminQuery } from "../hooks/use-admin-query";

export function EvaluationsView() {
  const [systemSearch, setSystemSearch] = useState("");
  const [activeSystemId, setActiveSystemId] = useState("");
  const fetchDashboard = useCallback(async () => {
    const [systemResult, reports] = await Promise.all([
      adminApi<PageResult<System>>("/systems?page=1&limit=100"),
      adminApi<SystemReport[]>("/reports/systems"),
    ]);
    return { systemResult, reports };
  }, []);
  const { data, loading, error, reload } = useAdminQuery(fetchDashboard);
  const systems = data?.systemResult.data ?? [];
  const reports = data?.reports ?? [];
  const rankedSystems = [...systems].sort((a, b) => {
    const reportA = reports.find((row) => row.system.id === a.id);
    const reportB = reports.find((row) => row.system.id === b.id);
    return (
      (reportB?.averageRating ?? 0) - (reportA?.averageRating ?? 0) ||
      (reportB?.totalEvaluations ?? 0) - (reportA?.totalEvaluations ?? 0) ||
      a.name.localeCompare(b.name, "es")
    );
  });
  const selectedSystemId = rankedSystems.some((system) => system.id === activeSystemId)
    ? activeSystemId
    : rankedSystems[0]?.id ?? "";
  const normalizedSearch = normalizeSearch(systemSearch);
  const filteredSystems = rankedSystems.filter((system) => {
    const searchableText = normalizeSearch(`${system.name} ${system.code}`);
    return searchableText.includes(normalizedSearch);
  });
  const totalResponses = reports.reduce((sum, row) => sum + row.totalEvaluations, 0);
  const averageRating = totalResponses
    ? reports.reduce((sum, row) => sum + row.averageRating * row.totalEvaluations, 0) / totalResponses
    : 0;
  const selectedSystem = filteredSystems.find((system) => system.id === selectedSystemId);
  const selectedReport = reports.find((row) => row.system.id === selectedSystemId);

  function searchForSystem(value: string) {
    setSystemSearch(value);
    const query = normalizeSearch(value);
    const match = rankedSystems.find((system) => {
      const searchableText = normalizeSearch(`${system.name} ${system.code}`);
      return searchableText.includes(query);
    });
    if (match) setActiveSystemId(match.id);
  }

  if (loading && !data) return <Spinner />;
  if (error && !data)
    return <ErrorPanel message={error} retry={() => void reload()} />;

  return (
    <>
      <section className="mb-4 grid gap-5 rounded-xl border border-[var(--admin-line)] bg-[var(--admin-surface)] p-5 shadow-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="flex items-start gap-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--admin-green-soft)] text-[var(--admin-green)]"><Icon name="evaluations" size={19} /></span>
          <div className="min-w-0">
            <span className="font-mono text-[11px] font-bold tracking-[0.16em] text-[var(--admin-green)]">VOZ DE LA COMUNIDAD</span>
            <h2 className="mt-1 font-display text-xl font-medium">La experiencia, sistema por sistema</h2>
            <p>Explora cada respuesta y descubre dónde una mejora puede marcar la diferencia.</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 border-t border-[var(--admin-line)] pt-4 sm:min-w-[390px] sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0 [&>div]:grid [&>div]:gap-1 [&_b]:font-display [&_b]:text-xl [&_span]:text-xs [&_span]:text-[var(--admin-muted)]">
          <div><b>{totalResponses.toLocaleString("es-BO")}</b><span>respuestas</span></div>
          <div><b>{averageRating.toFixed(1)}<small> / 5</small></b><span>satisfacción promedio</span></div>
          <div><b>{systems.length}</b><span>sistemas activos</span></div>
        </div>
      </section>
      <section className="mb-4 rounded-xl border border-[var(--admin-line)] bg-[var(--admin-surface)] p-4 shadow-sm">
        <Field label="Buscar sistema">
          <TextInput
            value={systemSearch}
            onChange={(event) => searchForSystem(event.target.value)}
            placeholder="Escribe el nombre o código del sistema"
            aria-label="Buscar sistema por nombre o código"
          />
        </Field>
        <p className="mt-2 text-xs text-[var(--admin-muted)]">Los sistemas se filtran mientras escribes.</p>
      </section>
      {!systems.length ? (
        <EmptyState
          title="No hay sistemas creados"
          message="Crea un sistema para comenzar a recibir evaluaciones."
        />
      ) : (
        <>
          <section className="mb-4 rounded-xl border border-[var(--admin-line)] bg-[var(--admin-surface)] p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="font-mono text-[11px] font-bold tracking-[0.16em] text-[var(--admin-green)]">COMPARATIVA</span>
                <h2 className="mt-1 font-display text-xl font-medium">Resultados por sistema</h2>
                <p className="mt-1 text-sm text-[var(--admin-muted)]">Selecciona un sistema para consultar sus respuestas.</p>
              </div>

            </div>
            <div className="grid gap-2">
              {filteredSystems.map((system, index) => {
                const report = reports.find((row) => row.system.id === system.id);
                const selected = selectedSystemId === system.id;
                return (
                  <button
                    type="button"
                    key={system.id}
                    className={`grid w-full grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3 rounded-lg border px-3 py-3 text-left transition hover:border-[var(--admin-green)] hover:bg-[var(--admin-green-soft)] sm:grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] ${selected ? "border-[var(--admin-green)] bg-[var(--admin-green-soft)]" : "border-[var(--admin-line)] bg-[var(--admin-surface)]"}`}
                    aria-pressed={selected}
                    onClick={() => setActiveSystemId(system.id)}
                  >
                    <span className="font-mono text-xs text-[var(--admin-green)]">{String(index + 1).padStart(2, "0")}</span>
                    <span className="grid min-w-0 gap-0.5"><b className="truncate text-sm">{system.name}</b><small className="truncate text-xs text-[var(--admin-muted)]">{system.code}</small></span>
                    <span className="grid justify-items-end text-sm font-semibold"><span className="inline-flex items-center gap-1"><Icon name="star" size={13} /> {report?.averageRating.toFixed(1) ?? "0.0"}</span><small className="text-[11px] font-normal text-[var(--admin-muted)]">promedio</small></span>
                    <span className="hidden justify-items-end text-sm font-semibold sm:grid">{(report?.totalEvaluations ?? 0).toLocaleString("es-BO")}<small className="text-[11px] font-normal text-[var(--admin-muted)]">respuestas</small></span>
                    <Icon name="chevron" size={17} className="evaluation-rank-chevron" />
                  </button>
                );
              })}
              {!filteredSystems.length && (
                <p className="rounded-lg border border-dashed border-[var(--admin-line)] px-4 py-5 text-center text-sm text-[var(--admin-muted)]">
                  No hay sistemas que coincidan con: {systemSearch}
                </p>
              )}
            </div>
          </section>
          {selectedSystem && (
            <div className="mt-4">
              <SystemEvaluationPanel
                key={selectedSystem.id}
                system={selectedSystem}
                report={selectedReport}
              />
            </div>
          )}
        </>
      )}
    </>
  );
}

function normalizeSearch(value: string) {
  return value.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");
}

function SystemEvaluationPanel({
  system,
  report,
}: {
  system: System;
  report?: SystemReport;
}) {
  const [page, setPage] = useState(1);
  const [externalUserIdQuery, setExternalUserIdQuery] = useState("");
  const [externalUserId, setExternalUserId] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setExternalUserId(externalUserIdQuery.trim());
      setPage(1);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [externalUserIdQuery]);
  const fetchEvaluations = useCallback(() => {
    const params = new URLSearchParams({
      page: String(page),
      limit: "12",
      systemId: system.id,
    });
    if (externalUserId) params.set("externalUserId", externalUserId);
    return adminApi<PageResult<HistoryEntry>>(
      `/evaluations/admin-history?${params}`,
    );
  }, [page, externalUserId, system.id]);
  const { data: rows, loading, error, reload } = useAdminQuery(fetchEvaluations);

  return (
    <section className="overflow-hidden rounded-xl border border-[var(--admin-line)] bg-[var(--admin-surface)] shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--admin-line)] p-4">
        <div className="system-cell">
          <span className="evaluation-system-mark">
            <Icon name="systems" size={17} />
          </span>
          <span>
            <b>{system.name}</b>
            <small>{system.code}</small>
          </span>
        </div>
        <div className="evaluation-panel-total">
          <b>{rows?.pagination.total.toLocaleString("es-BO") ?? "â€”"}</b>
          <small>respuestas</small>
        </div>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--admin-surface-soft)] px-4 py-2 text-xs text-[var(--admin-muted)]">
        <span>{report?.totalEvaluations.toLocaleString("es-BO") ?? "0"} respuestas en total</span>
        <span className="evaluation-panel-rating"><Icon name="star" size={13} /> {report?.averageRating.toFixed(1) ?? "0.0"} promedio</span>
      </div>
      <div className="border-b border-[var(--admin-line)] p-4">
        <Field label="Filtrar por identificador externo">
          <TextInput
            value={externalUserIdQuery}
            onChange={(event) => setExternalUserIdQuery(event.target.value)}
            maxLength={200}
            placeholder="Identificador externo"
          />
        </Field>
      </div>
      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorPanel message={error} retry={() => void reload()} />
      ) : (
        <>
          <div className="table-scroll">
            <Table className="data-table">
              <TableHeader>
                <TableRow>
                  <TableHead>FECHA</TableHead>
                  <TableHead>USUARIO</TableHead>
                  <TableHead>CALIFICACIÓN</TableHead>
                  <TableHead>COMENTARIO</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows?.data.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{formatDate(item.answeredAt, true)}</TableCell>
                    <TableCell>
                      <span className="system-cell">
                        <b>{item.evaluation.user.fullName || "Nombre no registrado"}</b>
                        <small className="user-code">
                          Código: {item.evaluation.user.externalUserId}
                        </small>
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="table-rating">
                        <Icon name="star" size={14} /> {item.rating}.0
                      </span>
                    </TableCell>
                    <TableCell className="comment-cell">
                      {item.comment || (
                        <span className="muted-dash">Sin comentario</span>
                      )}
                    </TableCell>

                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {!rows?.data.length && (
            <EmptyState
              title="No hay respuestas para mostrar"
              message="Este sistema todavía no tiene evaluaciones con esos filtros."
            />
          )}
          {rows && rows.pagination.totalPages > 1 && (
            <Pagination
              page={page}
              totalPages={rows.pagination.totalPages}
              onChange={setPage}
            />
          )}
        </>
      )}
    </section>
  );
}
