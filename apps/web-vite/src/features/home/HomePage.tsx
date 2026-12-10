import { Link } from "react-router-dom";

const features = [
  {
    number: "01",
    title: "Escucha a tus usuarios",
    description:
      "Reúne evaluaciones y comentarios en un solo lugar para entender cada experiencia.",
  },
  {
    number: "02",
    title: "Encuentra patrones",
    description:
      "Revisa resultados por sistema y periodo para reconocer qué funciona y qué mejorar.",
  },
  {
    number: "03",
    title: "Da seguimiento",
    description:
      "Consulta la actividad y el historial de cambios desde el panel de administración.",
  },
];

export default function Home() {
  return (
    <main className="relative isolate flex min-h-screen flex-col overflow-hidden bg-[#f4efe5] text-[#28221c]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-48 -top-64 -z-10 size-[38rem] rounded-full bg-[#f3dfc8] blur-3xl"
      />

      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-6 sm:px-10 lg:px-14">
        <Link to="/" className="flex items-center gap-3" aria-label="Satisfacción, inicio">
          <img src="/sistsat.png" alt="" aria-hidden="true" className="h-10 w-10 rounded-xl object-cover" />
          <span className="text-sm font-semibold tracking-tight">satisfacción</span>
        </Link>
        <Link
          to="/admin"
          className="rounded-full border border-[#ded2bd] bg-white/70 px-5 py-2.5 text-sm font-medium transition hover:border-[#30231e] hover:text-[#30231e]"
        >
          Acceso al panel <span aria-hidden="true">↗</span>
        </Link>
      </header>

      <section className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-16 px-6 py-16 sm:px-10 lg:grid-cols-[1.05fr_0.95fr] lg:px-14 lg:py-24">
        <div className="max-w-2xl">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#f2e2c2] bg-white/70 px-3.5 py-2 text-xs font-medium uppercase tracking-[0.16em] text-[#a34b2f]">
            <span className="size-1.5 rounded-full bg-[#2f8f5b]" />
            Servicio de satisfacción
          </p>
          <h1 className="font-display text-5xl font-light leading-[1.02] tracking-[0.01em] sm:text-6xl lg:text-7xl">
            Cada opinión puede abrir un <span className="text-[#b95336]">camino mejor.</span>
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-[#796e60]">
            Un espacio para organizar la retroalimentación, comprender la experiencia de las personas y convertir los resultados en mejoras concretas.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-5">
            <Link
              to="/admin"
              className="inline-flex items-center gap-3 rounded-full bg-[#30231e] px-6 py-3.5 text-sm font-medium text-white shadow-[0_8px_24px_rgba(48,41,27,0.14)] transition hover:bg-[#1c1512]"
            >
              Ir al panel de gestión <span aria-hidden="true">→</span>
            </Link>
            <span className="text-sm text-[#796e60]">Información clara para mejores decisiones</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-lg">
          <div className="absolute -inset-5 rounded-[2rem] border border-[#ded2bd]" />
          <div className="relative overflow-hidden rounded-[0.6rem] bg-[#30231e] p-7 text-white shadow-[0_28px_70px_rgba(48,41,27,0.18)] sm:p-9">
            <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-16 size-64 rounded-full bg-[#b95336] opacity-90" />
            <div className="relative z-10 flex items-start justify-between">
              <div>
                <p className="text-sm text-white/65">Una mirada más completa</p>
                <h2 className="mt-1 text-2xl font-medium tracking-tight">La experiencia importa</h2>
              </div>
              <span className="grid size-11 place-items-center rounded-full border border-white/20 bg-white/10 text-lg" aria-hidden="true">
                ✳
              </span>
            </div>
            <div className="relative z-10 mt-10 space-y-3">
              {["Opiniones organizadas", "Resultados fáciles de consultar", "Seguimiento en un mismo lugar"].map(
                (item, index) => (
                  <div key={item} className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.07] px-4 py-4">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#e5a85c] text-xs font-semibold text-[#30231e]">
                      0{index + 1}
                    </span>
                    <span className="text-sm text-white/90">{item}</span>
                    <span className="ml-auto text-white/50" aria-hidden="true">↗</span>
                  </div>
                ),
              )}
            </div>
            <div className="relative z-10 mt-8 flex items-center gap-3 border-t border-white/15 pt-6 text-xs text-white/75">
              <span className="size-2 rounded-full bg-[#e5a85c]" />
              Escuchar <span aria-hidden="true">·</span> Comprender <span aria-hidden="true">·</span> Mejorar
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-7xl gap-8 border-t border-[#e2e7e2] px-6 py-10 sm:grid-cols-3 sm:px-10 lg:px-14 lg:py-12">
        {features.map((feature) => (
          <article key={feature.number} className="max-w-sm">
            <p className="text-xs font-semibold tracking-[0.15em] text-[#a34b2f]">{feature.number}</p>
            <h2 className="mt-3 text-base font-semibold">{feature.title}</h2>
            <p className="mt-2 text-sm leading-6 text-[#796e60]">{feature.description}</p>
          </article>
        ))}
      </section>

      <footer className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-6 text-xs text-[#a99a87] sm:px-10 lg:px-14">
        <span>Servicio de Satisfacción</span>
        <span>Escuchar mejor, avanzar juntos.</span>
      </footer>
    </main>
  );
}
