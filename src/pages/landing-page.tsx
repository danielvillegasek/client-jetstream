import { motion } from "motion/react";
import { Link } from "react-router-dom";

const HERO_IMG =
  "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1800&q=80";

const GALLERY = [
  {
    title: "Sofía & Daniel",
    tag: "Boda",
    img: "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Emma · XV",
    tag: "XV Años",
    img: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Baby León",
    tag: "Baby shower",
    img: "https://images.unsplash.com/photo-1519689373023-dd07c7988603?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Casa Blanca",
    tag: "Aniversario",
    img: "https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Graduación 26",
    tag: "Graduación",
    img: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Marfil",
    tag: "Clásica",
    img: "https://images.unsplash.com/photo-1529634597503-139d3726dea3?auto=format&fit=crop&w=800&q=80",
  },
] as const;

const FEATURES = [
  {
    icon: "ri-whatsapp-line",
    title: "RSVP a WhatsApp",
    body: "Tus invitados confirman en un toque y tú ves la lista en vivo.",
  },
  {
    icon: "ri-map-pin-line",
    title: "Mapa y mesas",
    body: "Ubicación GPS y plano de mesas sin listas impresas.",
  },
  {
    icon: "ri-image-line",
    title: "Álbum compartido",
    body: "QR en mesa para que suban fotos al instante, sin apps.",
  },
  {
    icon: "ri-palette-line",
    title: "Diseño a tu medida",
    body: "Plantillas elegantes; edita textos, colores y fotos en minutos.",
  },
] as const;

const STEPS = [
  {
    n: "01",
    title: "Crea tu cuenta",
    body: "Regístrate o entra con Google si está activo. En segundos abres el estudio.",
  },
  {
    n: "02",
    title: "Elige una plantilla",
    body: "Explora diseños reales para boda, XV, baby y más — sin sidebar, estilo Canva.",
  },
  {
    n: "03",
    title: "Personaliza y publica",
    body: "Ajusta nombres, fecha y detalles. Comparte un solo enlace por WhatsApp.",
  },
] as const;

const MARQUEE = [
  "Diseño personalizado",
  "RSVP automático",
  "Entrega al instante",
  "Álbum QR",
  "Mesas digitales",
  "Sin descargas",
];

/** Marketing landing inspired by invitation studios (iBoda / MTY). */
export function LandingPage() {
  return (
    <div className="min-h-dvh bg-[var(--color-ivory)] text-[var(--color-ink)]">
      <header className="sticky top-0 z-40 border-b border-[var(--color-line)] bg-[var(--color-ivory)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link to="/" className="font-display text-2xl font-semibold tracking-tight">
            Jetstream
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-[var(--color-muted)] md:flex">
            <a href="#diseños" className="hover:text-[var(--color-ink)]">
              Diseños
            </a>
            <a href="#como" className="hover:text-[var(--color-ink)]">
              Cómo funciona
            </a>
            <a href="#incluye" className="hover:text-[var(--color-ink)]">
              Incluye
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="rounded-full px-3.5 py-2 text-sm font-medium text-[var(--color-muted)] hover:text-[var(--color-ink)]"
            >
              Entrar
            </Link>
            <Link
              to="/login?mode=register"
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-4 py-2 text-sm font-semibold text-[var(--color-champagne)] transition hover:bg-[var(--color-ink-soft)]"
            >
              Crear cuenta
              <i className="ri-arrow-right-line" aria-hidden />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero — full-bleed visual plane */}
      <section className="relative isolate min-h-[min(92dvh,880px)] overflow-hidden">
        <img
          src={HERO_IMG}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          fetchPriority="high"
        />
        <div className="absolute inset-0 bg-[linear-gradient(105deg,rgba(28,25,23,0.82)_0%,rgba(28,25,23,0.55)_48%,rgba(28,25,23,0.25)_100%)]" />
        <div className="grain absolute inset-0 opacity-25 mix-blend-soft-light" />

        <div className="relative z-10 mx-auto flex min-h-[min(92dvh,880px)] max-w-6xl flex-col justify-end px-5 pb-16 pt-28 text-white sm:justify-center sm:pb-24">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 text-xs font-medium tracking-[0.22em] text-[var(--color-blush)] uppercase"
          >
            Invitaciones digitales
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="font-display max-w-3xl text-5xl leading-[1.05] font-semibold tracking-tight sm:text-6xl lg:text-7xl"
          >
            Jetstream
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="mt-4 max-w-lg text-lg text-white/78 sm:text-xl"
          >
            Tu invitación con estilo, lista hoy. Edita, publica y recibe confirmaciones — sin
            panel de administración.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="mt-8 flex flex-wrap gap-3"
          >
            <Link
              to="/login?mode=register"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--color-champagne)] px-5 py-3 text-sm font-semibold text-[var(--color-ink)] transition hover:bg-white"
            >
              Comienza gratis
              <i className="ri-sparkling-2-line" aria-hidden />
            </Link>
            <a
              href="#diseños"
              className="inline-flex items-center gap-2 rounded-full border border-white/35 px-5 py-3 text-sm font-medium text-white/90 transition hover:bg-white/10"
            >
              Ver diseños
            </a>
          </motion.div>
          <motion.ul
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.28 }}
            className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/65"
          >
            <li className="inline-flex items-center gap-1.5">
              <i className="ri-checkbox-circle-line text-[var(--color-blush)]" aria-hidden />
              Edítala desde el celular
            </li>
            <li className="inline-flex items-center gap-1.5">
              <i className="ri-checkbox-circle-line text-[var(--color-blush)]" aria-hidden />
              Tus invitados no descargan nada
            </li>
            <li className="inline-flex items-center gap-1.5">
              <i className="ri-checkbox-circle-line text-[var(--color-blush)]" aria-hidden />
              RSVP y álbum incluidos
            </li>
          </motion.ul>
        </div>
      </section>

      <div className="overflow-hidden border-y border-[var(--color-line)] bg-[var(--color-champagne)] py-3">
        <div className="animate-marquee flex w-max gap-10 whitespace-nowrap text-xs font-medium tracking-[0.18em] text-[var(--color-muted)] uppercase">
          {[...MARQUEE, ...MARQUEE].map((item, i) => (
            <span key={`${item}-${i}`} className="inline-flex items-center gap-10">
              {item}
              <span className="text-[var(--color-gold)]">✦</span>
            </span>
          ))}
        </div>
      </div>

      <section id="diseños" className="mx-auto max-w-6xl px-5 py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.2em] text-[var(--color-gold-deep)] uppercase">
            Explora diseños
          </p>
          <h2 className="font-display mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">
            Elige el tuyo y comienza a editarlo
          </h2>
          <p className="mt-3 text-[var(--color-muted)]">
            Galería real de estilos. Todos traen las mismas secciones; tú cambias colores, fotos y
            textos.
          </p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {GALLERY.map((card, i) => (
            <motion.article
              key={card.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ delay: i * 0.04 }}
              className="group overflow-hidden rounded-[1.25rem] border border-[var(--color-line)] bg-white shadow-[0_18px_50px_rgba(28,25,23,0.06)]"
            >
              <div className="relative aspect-[4/5] overflow-hidden">
                <img
                  src={card.img}
                  alt={card.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                />
                <span className="absolute top-3 left-3 rounded-full bg-black/40 px-2.5 py-1 text-[10px] font-medium tracking-wide text-white uppercase backdrop-blur">
                  {card.tag}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-3.5">
                <h3 className="font-display text-xl font-semibold">{card.title}</h3>
                <Link
                  to="/login?mode=register"
                  className="text-sm font-medium text-[var(--color-gold-deep)] hover:underline"
                >
                  Usar →
                </Link>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      <section id="incluye" className="bg-[var(--color-champagne)] py-20">
        <div className="mx-auto max-w-6xl px-5">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.2em] text-[var(--color-gold-deep)] uppercase">
              Todo lo que tu evento necesita
            </p>
            <h2 className="font-display mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">
              Una invitación completa, sin sorpresas
            </h2>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="rounded-[1.25rem] border border-[var(--color-line)] bg-[var(--color-ivory)] p-5"
              >
                <i className={`${f.icon} text-2xl text-[var(--color-gold-deep)]`} aria-hidden />
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="como" className="mx-auto max-w-6xl px-5 py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.2em] text-[var(--color-gold-deep)] uppercase">
            En 3 pasos
          </p>
          <h2 className="font-display mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">
            Tú la haces, sin complicarte
          </h2>
        </div>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((s) => (
            <li
              key={s.n}
              className="relative rounded-[1.25rem] border border-[var(--color-line)] bg-white p-6"
            >
              <span className="font-display text-4xl text-[var(--color-blush)]">{s.n}</span>
              <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="relative mx-auto max-w-6xl overflow-hidden px-5 pb-20">
        <div className="relative overflow-hidden rounded-[2rem] bg-[var(--color-ink)] px-8 py-14 text-center text-white sm:px-14">
          <div className="pointer-events-none absolute inset-0 opacity-40">
            <div className="absolute -top-20 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(232,196,184,0.45),transparent_70%)]" />
          </div>
          <p className="relative text-xs font-medium tracking-[0.2em] text-[var(--color-blush)] uppercase">
            Listo para tu fecha
          </p>
          <h2 className="font-display relative mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            Tu invitación merece estar a la altura
          </h2>
          <p className="relative mx-auto mt-3 max-w-lg text-white/70">
            Crea tu cuenta, elige un diseño y publícalo cuando esté listo.
          </p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/login?mode=register"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--color-champagne)] px-5 py-3 text-sm font-semibold text-[var(--color-ink)]"
            >
              Crear cuenta gratis
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-3 text-sm font-medium"
            >
              Ya tengo cuenta
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--color-line)] px-5 py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-display text-xl font-semibold">Jetstream</p>
          <p className="text-sm text-[var(--color-muted)]">
            Cliente abierto · Invitaciones digitales para tu evento
          </p>
        </div>
      </footer>
    </div>
  );
}
