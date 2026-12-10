import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AdminConsole from '@/features/admin/admin-console';
import HomePage from '@/features/home/HomePage';

const adminSections = new Set([
  'resumen',
  'sistemas',
  'integraciones',
  'widget',
  'evaluaciones',
  'reportes',
  'auditoria',
]);

function AdminRoute() {
  const { pathname } = useLocation();
  const section = pathname.split('/')[2];
  if (!section || !adminSections.has(section)) {
    return <Navigate to="/admin/resumen" replace />;
  }
  return <AdminConsole />;
}

function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-[var(--admin-bg)] p-8 text-center text-[var(--admin-ink)]">
      <section>
        <p className="font-mono text-sm text-[var(--admin-muted)]">404</p>
        <h1 className="mt-2 text-3xl">Página no encontrada</h1>
        <a className="mt-5 inline-block underline" href="/">
          Volver al inicio
        </a>
      </section>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/admin" element={<Navigate to="/admin/resumen" replace />} />
      <Route path="/admin/*" element={<AdminRoute />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
