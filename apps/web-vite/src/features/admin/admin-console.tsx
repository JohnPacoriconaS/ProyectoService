"use client";

import {
  useCallback,
  useEffect,
  lazy,
  Suspense,
  useState,
  type FormEvent,
} from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import type { Admin, View } from "./types";
import { Button, Icon, type IconName } from "./components/admin-ui";
import { LoginScreen } from "./components/login-screen";
import { adminApi } from "@/lib/admin-api";
import { UpdateAdminProfileSchema } from "@satisfaccion/schemas";
import {
  loadAdminSession,
  logoutAdmin,
  normalizeAdministrator,
} from "@/features/auth/session-client";
import { Field, Modal, TextInput } from "./components/admin-ui";

const OverviewView = lazy(() => import("./views/overview").then((module) => ({ default: module.OverviewView })));
const SystemsView = lazy(() => import("./views/systems").then((module) => ({ default: module.SystemsView })));
const WidgetView = lazy(() => import("./views/widget").then((module) => ({ default: module.WidgetView })));
const EvaluationsView = lazy(() => import("./views/evaluations").then((module) => ({ default: module.EvaluationsView })));
const ReportsView = lazy(() => import("./views/reports").then((module) => ({ default: module.ReportsView })));
const AuditView = lazy(() => import("./views/audit").then((module) => ({ default: module.AuditView })));

const routeByView: Record<View, string> = {
  overview: "resumen",
  systems: "sistemas",
  widget: "widget",
  evaluations: "evaluaciones",
  reports: "reportes",
  audit: "auditoria",
};
const viewByRoute = Object.fromEntries(
  Object.entries(routeByView).map(([view, route]) => [route, view]),
) as Record<string, View>;

export default function AdminConsole() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const route = pathname.split("/")[2] ?? "resumen";
  const view = viewByRoute[route] ?? "overview";
  const [visitedViews, setVisitedViews] = useState<Set<View>>(
    () => new Set([view]),
  );
  const [isSystemDetail, setIsSystemDetail] = useState(false);
  const setView = useCallback(
    (nextView: View) => {
      if (nextView !== "systems") setIsSystemDetail(false);
      setVisitedViews((visited) => new Set(visited).add(nextView));
      navigate(`/admin/${routeByView[nextView]}`, { preventScrollReset: true });
    },
    [navigate],
  );
  const [toast, setToast] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  
  // SOLUCIÓN 1: Inicializar el tema leyendo el localStorage aquí mismo
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("satisfaccion-theme-pulso");
      if (saved === "dark" || saved === "light") return saved;
    }
    return "light";
  });

  const [profileOpen, setProfileOpen] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    loadAdminSession()
      .then(setAdmin)
      .catch(() => setAdmin(null))
      .finally(() => setCheckingSession(false));
  }, []);



  // SOLUCIÓN 2: Se eliminó el useEffect que leía el localStorage y hacía setTheme

  // Este useEffect se queda porque actualiza el DOM externo, no el estado de React
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("satisfaccion-theme-pulso", theme);
  }, [theme]);

  // SOLUCIÓN 3: Se eliminó el useEffect de visitedViews

  useEffect(() => {
    const handleExpired = () => {
      setAdmin(null);
      setToast("Tu sesión expiró. Inicia sesión nuevamente.");
    };
    window.addEventListener("satisfaccion:session-expired", handleExpired);
    return () =>
      window.removeEventListener("satisfaccion:session-expired", handleExpired);
  }, []);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3600);
  }, []);

  async function logout() {
    try {
      await logoutAdmin();
      setAdmin(null);
      navigate("/admin/resumen", { replace: true });
    } catch (error) {
      notify(error instanceof Error ? error.message : "No se pudo cerrar la sesión.");
    }
  }
  function openProfile() {
    if (!admin) return;
    setProfileName(admin.fullName);
    setProfileEmail(admin.email);
    setCurrentPassword("");
    setNewPassword("");
    setProfileError("");
    setProfileOpen(true);
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = UpdateAdminProfileSchema.safeParse({
      fullName: profileName,
      email: profileEmail,
      ...(newPassword ? { currentPassword, newPassword } : {}),
    });
    if (!parsed.success) {
      setProfileError(parsed.error.issues[0]?.message ?? "Revisa los datos del perfil.");
      return;
    }
    setProfileSaving(true);
    setProfileError("");
    try {
      const result = await adminApi<{ administrator: unknown }>(
        "admin-auth/profile",
        {
          method: "PATCH",
          body: JSON.stringify(parsed.data),
        },
      );
      setAdmin(normalizeAdministrator(result.administrator));
      setProfileOpen(false);
      notify("Perfil actualizado.");
    } catch (error) {
      setProfileError(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el perfil.",
      );
    } finally {
      setProfileSaving(false);
    }
  }

  if (checkingSession)
    return (
      <div className="boot-screen">
        <span className="spinner" />
        <span>Preparando tu espacio de trabajo</span>
      </div>
    );
  if (!admin) return <LoginScreen onLogin={setAdmin} theme={theme} />;

  const nav: { id: View; label: string; icon: IconName; group: string }[] = [
    { id: "overview", label: "Resumen", icon: "overview", group: "GENERAL" },
    { id: "systems", label: "Sistemas", icon: "systems", group: "GESTIÓN" },
    { id: "widget", label: "Widget", icon: "widget", group: "GESTIÓN" },
    {
      id: "evaluations",
      label: "Evaluaciones",
      icon: "evaluations",
      group: "ANÁLISIS",
    },
    { id: "reports", label: "Reportes", icon: "reports", group: "ANÁLISIS" },
    { id: "audit", label: "Auditoría", icon: "audit", group: "SISTEMA" },
  ];
  const pageTitles: Record<View, { title: string; description: string }> = {
    overview: {
      title: "Resumen general",
      description: "Así se siente hoy la experiencia en tus servicios.",
    },
    systems: {
      title: "Sistemas universitarios",
      description: "Administra los servicios conectados a la plataforma.",
    },
    widget: {
      title: "Configuración del widget",
      description: "Define cuándo y con qué frecuencia se invita a evaluar.",
    },
    evaluations: {
      title: "Evaluaciones",
      description: "Consulta las respuestas registradas por usuarios.",
    },
    reports: {
      title: "Reportes",
      description: "Explora resultados y tendencias de satisfacción.",
    },
    audit: {
      title: "Registro de auditoría",
      description: "Revisa las acciones administrativas de la plataforma.",
    },
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <Link
          className="sidebar-brand justify-center"
          to="/admin/resumen"
          aria-label="Inicio del sistema de satisfacción UPEA"
          onClick={(event) => {
            event.preventDefault();
            setView("overview");
          }}
        >
          <img
            src={theme === "dark" ? "/sistsat_b.png" : "/sistsat.png"}
            alt="Logo de la plataforma de satisfacción universitaria"
            width={1536}
            height={1024}
            className="sidebar-logo w-[150px] max-[1100px]:w-[120px] object-contain"
          />
        </Link>
        <nav className="side-nav" aria-label="Navegación principal">
          {["GENERAL", "GESTIÓN", "ANÁLISIS", "SISTEMA"].map((group) => (
            <div className="nav-group" key={group}>
              <span className="nav-group-label">{group}</span>
              {nav
                .filter((item) => item.group === group)
                .map((item) => (
                  <button
                    key={item.id}
                    className={`nav-link ${view === item.id ? "nav-link-active" : ""}`}
                    onClick={() => {
                      setView(item.id);
                      setMobileNav(false);
                    }}
                  >
                    <Icon name={item.icon} size={18} />
                    <span>{item.label}</span>
                    {item.id === "audit" && (
                      <span className="nav-link-trailing">
                        <Icon name="chevron" size={14} />
                      </span>
                    )}
                  </button>
                ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile-actions">
            <button
              className="profile-card"
              onClick={openProfile}
              aria-label="Editar perfil"
            >
              <span className="avatar">
                {admin.fullName.slice(0, 1).toUpperCase()}
              </span>
              <span className="profile-meta">
                <b>{admin.fullName}</b>
                <small>{admin.role.name}</small>
              </span>
              <Icon className="profile-logout" name="edit" size={16} />
            </button>
            <button
              className="profile-signout"
              onClick={() => void logout()}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <Icon name="logout" size={16} />
            </button>
          </div>
        </div>
      </aside>
      {mobileNav && (
        <button
          className="mobile-scrim"
          aria-label="Cerrar menú"
          onClick={() => setMobileNav(false)}
        />
      )}
      <main className="main-shell">
        <header className="topbar">
          <button
            className="mobile-menu icon-button"
            onClick={() => setMobileNav(true)}
            aria-label="Abrir menú"
          >
            <Icon name="menu" />
          </button>
          <div className="breadcrumbs">
            <span>Inicio</span>
            <Icon name="chevron" size={13} />
            <b>{pageTitles[view].title}</b>
          </div>
          <div className="topbar-actions">
            <span className="today-label">
              {new Intl.DateTimeFormat("es-BO", {
                weekday: "long",
                day: "numeric",
                month: "long",
              }).format(new Date())}
            </span>
            <span className="topbar-divider" />
            <button
              className="icon-button theme-toggle"
              aria-label={
                theme === "dark" ? "Activar modo claro" : "Activar modo oscuro"
              }
              title={theme === "dark" ? "Modo claro" : "Modo oscuro"}
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} />
            </button>
            <button
              className="icon-button search-trigger"
              aria-label="Buscar sistemas"
              onClick={() => setView("systems")}
            >
              <Icon name="search" />
            </button>
            <button
              className="icon-button"
              aria-label="Ver auditoría"
              title="Ver actividad administrativa"
              onClick={() => setView("audit")}
            >
              <Icon name="bell" />
            </button>
            <button
              className="topbar-avatar topbar-profile"
              onClick={openProfile}
              aria-label="Editar perfil"
            >
              {admin.fullName.slice(0, 1).toUpperCase()}
            </button>
          </div>
        </header>
        <div className="page-content">
          <div className={`page-heading ${view === "systems" && isSystemDetail ? "system-detail-open" : ""}`}>
            <div>
              <span className="eyebrow">PLATAFORMA DE SATISFACCIÓN</span>
              <h1>{pageTitles[view].title}</h1>
              <p>{pageTitles[view].description}</p>
            </div>
            {view === "systems" && (
              <Button
                onClick={() =>
                  window.dispatchEvent(new Event("satisfaccion:create-system"))
                }
              >
                <Icon name="plus" size={17} /> Nuevo sistema
              </Button>
            )}

          </div>
          <div className="view-content">
            <Suspense fallback={<section className="admin-view"><div className="boot-screen"><span className="spinner" /><span>Cargando sección…</span></div></section>}>
            {(view === "overview" || visitedViews.has("overview")) && (
              <section className="admin-view" hidden={view !== "overview"}>
                <OverviewView setView={setView} />
              </section>
            )}
            {(view === "systems" || visitedViews.has("systems")) && (
              <section className="admin-view" hidden={view !== "systems"}>
                <SystemsView onToast={notify} active={view === "systems"} onDetailChange={setIsSystemDetail} />
              </section>
            )}
            {(view === "widget" || visitedViews.has("widget")) && (
              <section className="admin-view" hidden={view !== "widget"}>
                <WidgetView onToast={notify} />
              </section>
            )}
            {(view === "evaluations" || visitedViews.has("evaluations")) && (
              <section className="admin-view" hidden={view !== "evaluations"}>
                <EvaluationsView />
              </section>
            )}
            {(view === "reports" || visitedViews.has("reports")) && (
              <section className="admin-view" hidden={view !== "reports"}>
                <ReportsView theme={theme} />
              </section>
            )}
            {(view === "audit" || visitedViews.has("audit")) && (
              <section className="admin-view" hidden={view !== "audit"}>
                <AuditView />
              </section>
            )}
            </Suspense>
          </div>
          <footer className="page-footer">
            <span>
              © {new Date().getFullYear()} Plataforma de satisfacción
              universitaria
            </span>
            <span>
              <i className="status-live" /> Sesión administrativa protegida
            </span>
          </footer>
        </div>
      </main>
      {toast && (
        <div className="toast-message" role="status">
          <span className="toast-check">
            <Icon name="check" size={15} />
          </span>
          {toast}
        </div>
      )}
      {profileOpen && (
        <Modal
          title="Editar perfil"
          description="Actualiza tu nombre, correo o contraseña de acceso."
          onClose={() => setProfileOpen(false)}
        >
          <form className="form-stack" onSubmit={saveProfile}>
            <Field label="Nombre completo">
              <TextInput
                autoComplete="name"
                value={profileName}
                onChange={(event) => setProfileName(event.target.value)}
                required
                minLength={2}
                maxLength={120}
              />
            </Field>
            <Field label="Correo electrónico">
              <TextInput
                type="email"
                autoComplete="email"
                value={profileEmail}
                onChange={(event) => setProfileEmail(event.target.value)}
                required
              />
            </Field>
            <div className="profile-password-divider">
              Cambiar contraseña <span>Opcional</span>
            </div>
            <Field label="Contraseña actual">
              <TextInput
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                required={Boolean(newPassword)}
              />
            </Field>
            <Field
              label="Nueva contraseña"
              hint="Debe tener al menos 8 caracteres."
            >
              <TextInput
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                minLength={8}
              />
            </Field>
            {profileError && (
              <p className="form-error" role="alert">
                {profileError}
              </p>
            )}
            <div className="modal-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setProfileOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={profileSaving}>
                {profileSaving ? "Guardando…" : "Guardar cambios"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
