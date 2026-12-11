"use client";

import { useCallback } from "react";
import { adminApi, type PageResult } from "@/lib/admin-api";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AuditEntry, HistoryEntry, Integration, Overview, RatingReport, SystemReport, View } from "../types";
import {
  Badge,
  EmptyState,
  ErrorPanel,
  Icon,
  Spinner,
  StatCard,
  formatDate,
} from "../components/admin-ui";
import { useAdminQuery } from "../hooks/use-admin-query";

export function OverviewView({ setView }: { setView: (view: View) => void }) {
  const query = useCallback(async () => {
    const [overview, systems, ratings, integrationPage, evaluationPage, activity] = await Promise.all([
      adminApi<Overview>("/reports/overview"),
      adminApi<SystemReport[]>("/reports/systems"),
      adminApi<RatingReport[]>("/reports/ratings"),
      adminApi<PageResult<Integration>>("/integrations?page=1&limit=1"),
      adminApi<PageResult<HistoryEntry>>("/evaluations/admin-history?page=1&limit=5"),
      adminApi<{ data: AuditEntry[] }>("/audit?page=1&limit=5"),
    ]);
    return {
      overview,
      systems,
      ratings,
      integrationCount: integrationPage.pagination.total,
      recentEvaluations: evaluationPage.data,
      activity: activity.data,
    };
  }, []);
  const { data, loading, error, reload: load } = useAdminQuery(query);
  const overview = data?.overview;
  const systems = data?.systems ?? [];
  const ratings = data?.ratings ?? [];
  const activity = data?.activity ?? [];
  const recentEvaluations = data?.recentEvaluations ?? [];
  const topSystems = [...systems].sort((left, right) =>
    right.totalEvaluations - left.totalEvaluations || right.averageRating - left.averageRating,
  );
  const maxRating = Math.max(1, ...ratings.map((item) => item.total));
  const totalRatings = ratings.reduce((sum, item) => sum + item.total, 0);
  const attentionSystems = systems.filter((item) => item.totalEvaluations >= 3 && item.averageRating < 3);
  if (loading) return <Spinner />;
  if (error) return <ErrorPanel message={error} retry={() => void load()} />;
  if (!overview) return null;

  return (
    <>
      {attentionSystems.length > 0 && (
        <section className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950" role="status">
          <h2 className="font-semibold">Servicios que requieren atención</h2>
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {attentionSystems.map((item) => (
              <li key={item.system.id}>{item.system.name}: {item.averageRating.toFixed(1)}/5 ({item.totalEvaluations} respuestas)</li>
            ))}
          </ul>
        </section>
      )}
      <section className="stats-grid">
        <StatCard
          label="Evaluaciones recibidas"
          value={overview.evaluations.toLocaleString("es-BO")}
          detail="Respuestas históricas"
          icon="evaluations"
          tint="lavender"
          change="Actualizado ahora"
        />
        <StatCard
          label="Satisfacción promedio"
          value={overview.averageRating.toFixed(1)}
          detail="Sobre 5.0 puntos"
          icon="star"
          tint="peach"
          change="Todos los servicios"
        />
        <StatCard
          label="Sistemas activos"
          value={String(overview.systems).padStart(2, "0")}
          detail="Servicios conectados"
          icon="systems"
          tint="mint"
          change="En operación"
        />
        <StatCard
          label="Integraciones"
          value={(data.integrationCount ?? 0).toLocaleString("es-BO")}
          detail="Conexiones registradas"
          icon="integrations"
          tint="sky"
          change="Por sistema"
        />
        <StatCard
          label="Usuarios"
          value={overview.users.toLocaleString("es-BO")}
          detail="Cuentas habilitadas"
          icon="users"
          tint="sky"
          change="Base registrada"
        />
      </section>
      <section className="dashboard-grid">
        <article className="surface-card distribution-card">
          <div className="card-heading">
            <div>
              <span className="section-kicker">PANORAMA DE RESPUESTAS</span>
              <h2>¿Cómo nos están evaluando?</h2>
              <p>Distribución de calificaciones recibidas</p>
            </div>
            <span className="period-chip">
              Histórico <Icon name="chevron" size={13} />
            </span>
          </div>
          <div
            className="rating-chart"
            role="img"
            aria-label={`Distribución de ${totalRatings} respuestas`}
          >
            {ratings.map((item) => (
              <div className="rating-column" key={item.rating}>
                <span className="rating-count">{item.total}</span>
                <div className="rating-bar-wrap">
                  <div
                    className={`rating-bar rating-bar-${item.rating}`}
                    style={{
                      height: `${Math.max(4, (item.total / maxRating) * 100)}%`,
                    }}
                  />
                </div>
                <span className="rating-label">
                  {item.rating}
                  <Icon name="star" size={12} />
                </span>
              </div>
            ))}
          </div>
          <div className="chart-legend">
            <span>
              <i className="legend-dot legend-positive" />
              Calificaciones positivas (4–5)
            </span>
            <span className="legend-total">
              {totalRatings.toLocaleString("es-BO")} respuestas
            </span>
          </div>
        </article>
        <article className="surface-card satisfaction-card">
          <div className="card-heading">
            <div>
              <span className="section-kicker">ÍNDICE GENERAL</span>
              <h2>Satisfacción general</h2>
            </div>
            <span className="satisfaction-icon">
              <Icon name="spark" />
            </span>
          </div>
          <div className="score-display">
            <strong>{overview.averageRating.toFixed(1)}</strong>
            <span>/ 5.0</span>
          </div>
          <div
            className="score-stars"
            aria-label={`${overview.averageRating} de cinco estrellas`}
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <Icon
                key={star}
                name="star"
                size={20}
                className={
                  star <= Math.round(overview.averageRating)
                    ? "star-filled"
                    : ""
                }
              />
            ))}
          </div>
          <p className="score-caption">
            Promedio general de los servicios universitarios evaluados.
          </p>
          <div className="score-note">
            <span className="score-note-mark">
              <Icon name="arrow" size={13} />
            </span>
            <span>
              Las respuestas ayudan a priorizar mejoras con impacto real.
            </span>
          </div>
        </article>
      </section>
      <section className="surface-card systems-summary">
        <div className="card-heading">
          <div>
            <span className="section-kicker">SERVICIOS UNIVERSITARIOS</span>
            <h2>Desempeño por sistema</h2>
            <p>Calificación promedio y volumen de respuestas</p>
          </div>
          <button className="text-link" onClick={() => setView("reports")}>
            Ver reportes <Icon name="arrow" size={14} />
          </button>
        </div>
        {!systems.length ? (
          <EmptyState
            title="Todavía no hay respuestas"
            message="Cuando lleguen las primeras evaluaciones verás aquí el desempeño por servicio."
          />
        ) : (
          <div className="table-scroll">
            <Table className="data-table">
              <TableHeader>
                <TableRow>
                  <TableHead>SERVICIO</TableHead>
                  <TableHead>CALIFICACIÓN</TableHead>
                  <TableHead>RESPUESTAS</TableHead>
                  <TableHead>ESTADO</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topSystems.slice(0, 5).map((row) => (
                  <TableRow key={row.system.id}>
                    <TableCell>
                      <div className="system-cell">
                        <span className="system-avatar">
                          {row.system.code.slice(0, 1)}
                        </span>
                        <span>
                          <b>{row.system.name}</b>
                          <small>{row.system.code}</small>
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="table-rating">
                        <Icon name="star" size={14} />
                        {row.averageRating.toFixed(1)}
                      </span>
                    </TableCell>
                    <TableCell>
                      {row.totalEvaluations.toLocaleString("es-BO")}
                    </TableCell>
                    <TableCell>
                      <Badge
                        tone={
                          row.averageRating >= 4
                            ? "green"
                            : row.averageRating >= 3
                              ? "amber"
                              : "rose"
                        }
                      >
                        {row.averageRating >= 4
                          ? "Muy bien"
                          : row.averageRating >= 3
                            ? "En seguimiento"
                            : "Atención"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
      <section className="surface-card systems-summary">
        <div className="card-heading">
          <div>
            <span className="section-kicker">VOZ DE LA COMUNIDAD</span>
            <h2>Evaluaciones recientes</h2>
            <p>Respuestas mas recientes registradas por los sistemas activos</p>
          </div>
          <button className="text-link" onClick={() => setView("evaluations")}>
            Ver evaluaciones <Icon name="arrow" size={14} />
          </button>
        </div>
        {!recentEvaluations.length ? (
          <EmptyState
            title="Todavia no hay evaluaciones"
            message="Las respuestas nuevas apareceran aqui cuando se registren."
          />
        ) : (
          <div className="table-scroll">
            <Table className="data-table">
              <TableHeader>
                <TableRow>
                  <TableHead>FECHA</TableHead>
                  <TableHead>SISTEMA</TableHead>
                  <TableHead>USUARIO / CÓDIGO</TableHead>
                  <TableHead>CALIFICACION</TableHead>
                  <TableHead>COMENTARIO</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentEvaluations.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>{formatDate(entry.answeredAt, true)}</TableCell>
                    <TableCell>
                      <span className="system-cell">
                        <b>{entry.evaluation.system.name}</b>
                        <small>{entry.evaluation.system.code}</small>
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="system-cell">
                        <b>{entry.evaluation.user.fullName || "Nombre no registrado"}</b>
                        <small className="user-code">
                          Código: {entry.evaluation.user.externalUserId || "Anónimo"}
                        </small>
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="table-rating"><Icon name="star" size={14} /> {entry.rating}.0</span>
                    </TableCell>
                    <TableCell className="comment-cell">{entry.comment || "Sin comentario"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
      <section className="surface-card systems-summary">
        <div className="card-heading">
          <div>
            <span className="section-kicker">TRAZABILIDAD</span>
            <h2>Actividad reciente</h2>
            <p>Últimos cambios administrativos registrados</p>
          </div>
          <button className="text-link" onClick={() => setView("audit")}>
            Ver auditoría <Icon name="arrow" size={14} />
          </button>
        </div>
        {!activity.length ? (
          <EmptyState
            title="Todavía no hay actividad"
            message="Los cambios administrativos aparecerán aquí."
          />
        ) : (
          <div className="table-scroll">
            <Table className="data-table">
              <TableHeader>
                <TableRow>
                  <TableHead>FECHA</TableHead>
                  <TableHead>RESPONSABLE</TableHead>
                  <TableHead>ACCIÓN</TableHead>
                  <TableHead>DETALLE</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activity.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>{formatDate(entry.createdAt, true)}</TableCell>
                    <TableCell>{entry.admin?.fullName ?? "Administrador eliminado"}</TableCell>
                    <TableCell>
                      <Badge tone={entry.action === "CREATE" ? "green" : entry.action === "DELETE" ? "rose" : "blue"}>
                        {entry.action === "CREATE" ? "Creación" : entry.action === "DELETE" ? "Desactivación" : "Actualización"}
                      </Badge>
                    </TableCell>
                    <TableCell>{entry.description || entry.entity}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
      <section className="quick-actions">
        <div className="quick-intro">
          <span className="section-kicker">SIGUIENTE PASO</span>
          <h2>¿Qué te gustaría hacer?</h2>
          <p>Accede rápidamente a las tareas más habituales.</p>
        </div>
        <button className="quick-action" onClick={() => setView("systems")}>
          <span className="quick-icon quick-violet">
            <Icon name="plus" />
          </span>
          <span>
            <b>Registrar un sistema</b>
            <small>Conecta un nuevo servicio</small>
          </span>
          <Icon name="arrow" size={16} />
        </button>
        <button className="quick-action" onClick={() => setView("widget")}>
          <span className="quick-icon quick-teal">
            <Icon name="settings" />
          </span>
          <span>
            <b>Ajustar el widget</b>
            <small>Actualiza frecuencia y reglas</small>
          </span>
          <Icon name="arrow" size={16} />
        </button>
        <button className="quick-action" onClick={() => setView("evaluations")}>
          <span className="quick-icon quick-orange">
            <Icon name="evaluations" />
          </span>
          <span>
            <b>Ver evaluaciones</b>
            <small>Explora las respuestas recibidas</small>
          </span>
          <Icon name="arrow" size={16} />
        </button>
      </section>
    </>
  );
}
