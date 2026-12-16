import { motion } from "motion/react";
import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

/** Public marketing surface — brand-first, open (not admin). */
export function LandingPage() {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-[var(--color-ink)] text-white">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-[-10%] h-[70vh] w-[70vh] rounded-full bg-[radial-gradient(circle,rgba(200,245,66,0.28),transparent_65%)] blur-2xl" />
        <div className="absolute bottom-[-20%] right-[-10%] h-[80vh] w-[80vh] rounded-full bg-[radial-gradient(circle,rgba(110,200,255,0.22),transparent_60%)] blur-2xl" />
        <div className="grain absolute inset-0 opacity-[0.18] mix-blend-soft-light" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <Link to="/" className="font-display text-2xl font-extrabold tracking-tight">
          Jetstream
        </Link>
        <Link
          to="/login"
          className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium backdrop-blur transition hover:bg-white/16"
        >
          Entrar
          <ArrowRight className="size-4" />
        </Link>
      </header>

      <main className="relative z-10 mx-auto grid min-h-[calc(100dvh-5.5rem)] w-full max-w-6xl items-end gap-10 px-6 pb-16 pt-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div className="max-w-xl">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs tracking-[0.18em] text-[var(--color-lime)] uppercase"
          >
            <Sparkles className="size-3.5" />
            Cliente abierto
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.05 }}
            className="font-display text-5xl leading-[0.95] font-extrabold tracking-tight sm:text-6xl lg:text-7xl"
          >
            Jetstream
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.12 }}
            className="mt-5 max-w-md text-lg text-white/72"
          >
            Diseña y publica experiencias digitales para tus eventos — sin el panel de administración.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.2 }}
            className="mt-8 flex flex-wrap gap-3"
          >
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--color-lime)] px-5 py-3 text-sm font-semibold text-[var(--color-ink)] transition hover:bg-[var(--color-lime-deep)] hover:text-white"
            >
              Acceder al estudio
              <ArrowRight className="size-4" />
            </Link>
            <a
              href="#como"
              className="inline-flex items-center rounded-full border border-white/20 px-5 py-3 text-sm text-white/85 transition hover:bg-white/8"
            >
              Cómo funciona
            </a>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.15 }}
          className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(160deg,#1a2438_0%,#0b1220_55%,#152033_100%)] shadow-[0_40px_120px_rgba(0,0,0,0.45)]"
          aria-hidden
        >
          <div className="absolute inset-0 canvas-dots opacity-60" />
          <div className="absolute inset-6 rounded-[1.4rem] border border-white/10 bg-white/[0.03] p-5 backdrop-blur-sm">
            <div className="mb-4 flex items-center justify-between text-xs text-white/50">
              <span>Estudio</span>
              <span>Eventos · Plantillas</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {["Boda", "XV", "Corp", "Baby"].map((label, i) => (
                <div
                  key={label}
                  className="aspect-[3/4] rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 to-transparent p-3"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <div className="h-2 w-10 rounded-full bg-[var(--color-lime)]/80" />
                  <p className="mt-auto pt-16 text-sm font-medium text-white/80">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </main>

      <section id="como" className="relative z-10 border-t border-white/10 bg-black/20 px-6 py-14 backdrop-blur-sm">
        <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-3">
          {[
            {
              title: "Entra",
              body: "Usa tu cuenta Jetstream para abrir el estudio del cliente.",
            },
            {
              title: "Elige",
              body: "Recorre plantillas y eventos en un lienzo amplio, al estilo Canva.",
            },
            {
              title: "Publica",
              body: "Comparte la invitación pública sin pasar por el admin.",
            },
          ].map((item) => (
            <div key={item.title}>
              <h2 className="font-display text-xl font-bold">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-white/65">{item.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
