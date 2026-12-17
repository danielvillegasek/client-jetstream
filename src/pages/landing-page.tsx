import { useState } from "react";
import { Link } from "react-router-dom";

const HERO_IMG =
  "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1800&q=80";

const NAV = [
  { href: "#diseños", label: "Diseños" },
  { href: "#incluye", label: "Incluye" },
  { href: "#como", label: "Cómo funciona" },
] as const;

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
    body: "Plantillas elegantes. Edita textos, colores y fotos en minutos.",
  },
] as const;

const STEPS = [
  {
    n: "1",
    title: "Crea tu cuenta",
    body: "Regístrate o entra con Google si está activo. En segundos abres el estudio.",
  },
  {
    n: "2",
    title: "Elige una plantilla",
    body: "Explora diseños para boda, XV, baby shower y más.",
  },
  {
    n: "3",
    title: "Personaliza y publica",
    body: "Ajusta nombres, fecha y detalles. Comparte un solo enlace por WhatsApp.",
  },
] as const;

const BENEFITS = [
  "Edítala desde el celular",
  "Tus invitados no descargan nada",
  "RSVP y álbum incluidos",
] as const;

const sectionOffset = "scroll-mt-[calc(3.5rem+env(safe-area-inset-top)+0.75rem)]";

const textLink =
  "hig-hit items-center rounded-lg px-2 text-[17px] leading-[22px] hover:bg-[var(--hig-fill)]";

/** Logged-out marketing page. iOS type scale on the web, one accent action. */
export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <div className="hig-app min-h-dvh overflow-x-hidden bg-[var(--color-ivory)] text-[var(--color-ink)]">
      <a
        href="#contenido"
        className="hig-hit sr-only focus:not-sr-only focus:fixed focus:top-[calc(env(safe-area-inset-top)+0.75rem)] focus:left-[calc(env(safe-area-inset-left)+0.75rem)] focus:z-50 focus:inline-flex focus:items-center focus:rounded-full focus:bg-[var(--color-paper)] focus:px-4 focus:text-[17px] focus:leading-[22px]"
      >
        Saltar al contenido
      </a>

      <header className="hig-bar fixed inset-x-0 top-0 z-40 border-b border-[var(--color-line)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4">
          <Link
            to="/"
            className="hig-hit inline-flex items-center rounded-lg px-2 text-[17px] leading-[22px] font-semibold tracking-[-0.022em]"
            onClick={closeMenu}
          >
            Jetstream
          </Link>

          <nav className="ml-4 hidden items-center gap-6 lg:flex" aria-label="Secciones">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={`${textLink} inline-flex text-[var(--color-muted)] hover:text-[var(--color-ink)]`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <Link to="/login" className={`${textLink} hidden lg:inline-flex`}>
              Entrar
            </Link>
            <Link
              to="/login?mode=register"
              className={`${textLink} hidden font-semibold lg:inline-flex`}
            >
              Crear cuenta
            </Link>
            <button
              type="button"
              className="hig-icon inline-flex items-center justify-center rounded-lg hover:bg-[var(--hig-fill)] lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="landing-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <i
                className={menuOpen ? "ri-close-line text-[22px]" : "ri-menu-line text-[22px]"}
                aria-hidden
              />
              <span className="sr-only">{menuOpen ? "Cerrar menú" : "Abrir menú"}</span>
            </button>
          </div>
        </div>

        {menuOpen ? (
          <nav
            id="landing-menu"
            aria-label="Secciones"
            className="border-t border-[var(--color-line)] px-4 py-2 lg:hidden"
          >
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hig-hit flex w-full items-center rounded-lg px-2 text-[17px] leading-[22px]"
                onClick={closeMenu}
              >
                {item.label}
              </a>
            ))}
            <Link
              to="/login"
              className="hig-hit flex w-full items-center rounded-lg px-2 text-[17px] leading-[22px]"
              onClick={closeMenu}
            >
              Entrar
            </Link>
            <Link
              to="/login?mode=register"
              className="hig-hit flex w-full items-center rounded-lg px-2 text-[17px] leading-[22px] font-semibold"
              onClick={closeMenu}
            >
              Crear cuenta
            </Link>
          </nav>
        ) : null}
      </header>

      <main id="contenido">
        <section
          className="relative -mx-[env(safe-area-inset-left)] min-h-[70dvh] w-[calc(100%+env(safe-area-inset-left)+env(safe-area-inset-right))]"
          aria-label="Presentación"
        >
          <img
            src={HERO_IMG}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            fetchPriority="high"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.78)_0%,rgba(0,0,0,0.5)_46%,rgba(0,0,0,0.28)_100%)]" />

          <div className="relative z-10 mx-auto flex min-h-[70dvh] w-full max-w-6xl flex-col pr-[calc(env(safe-area-inset-right)+1rem)] pb-12 pl-[calc(env(safe-area-inset-left)+1rem)] pt-[calc(3.5rem+env(safe-area-inset-top)+1.5rem)]">
            <p className="text-[13px] leading-[18px] text-white">Invitaciones digitales</p>
            <h1 className="mt-2 max-w-xl text-[34px] leading-[41px] font-normal tracking-[-0.022em] text-balance text-white">
              Tu invitación, lista hoy
            </h1>
            <p className="mt-3 max-w-xl text-[17px] leading-[22px] text-white">
              Edita, publica y recibe confirmaciones en un solo enlace. Tus invitados lo abren sin
              descargar nada.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/login?mode=register"
                className="hig-primary inline-flex w-full items-center justify-center rounded-full px-5 text-[17px] leading-[22px] font-semibold sm:w-auto"
              >
                Crear cuenta
              </Link>
              <a
                href="#diseños"
                className="hig-bar hig-hit inline-flex w-full items-center justify-center rounded-full border border-[var(--color-line)] px-5 text-[17px] leading-[22px] font-medium text-[var(--color-ink)] sm:w-auto"
              >
                Ver diseños
              </a>
            </div>
            <ul className="mt-8 flex max-w-xl flex-col gap-3">
              {BENEFITS.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-[15px] leading-[20px] text-white"
                >
                  <i className="ri-check-line mt-0.5 text-[20px] leading-none" aria-hidden />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="diseños" className={`${sectionOffset} mx-auto max-w-6xl px-4 py-16`}>
          <div className="max-w-2xl">
            <p className="text-[13px] leading-[18px] text-[var(--color-muted)]">Explora diseños</p>
            <h2 className="mt-1 text-[28px] leading-[34px] tracking-[-0.022em] text-balance">
              Elige el tuyo y comienza a editarlo
            </h2>
            <p className="mt-3 text-[17px] leading-[22px] text-[var(--color-muted)]">
              Galería de estilos. Todos traen las mismas secciones; tú cambias colores, fotos y
              textos.
            </p>
          </div>
          <ul className="mt-8 grid list-none gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {GALLERY.map((card) => (
              <li key={card.title}>
                <Link
                  to="/login?mode=register"
                  aria-label={`Usar el diseño ${card.title}`}
                  className="block overflow-hidden rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)]"
                >
                  <div className="relative aspect-[4/5] overflow-hidden">
                    <img src={card.img} alt="" className="h-full w-full object-cover" />
                    <span className="absolute top-3 left-3 rounded-full bg-black px-2.5 py-1 text-[12px] leading-[16px] text-white">
                      {card.tag}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-4 py-3">
                    <h3 className="min-w-0 text-[20px] leading-[25px]">{card.title}</h3>
                    <span className="inline-flex min-h-11 shrink-0 items-center text-[17px] leading-[22px] font-semibold text-[var(--color-gold-deep)]">
                      Usar
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section id="incluye" className={`${sectionOffset} border-t border-[var(--color-line)] py-16`}>
          <div className="mx-auto max-w-6xl px-4">
            <div className="max-w-2xl">
              <p className="text-[13px] leading-[18px] text-[var(--color-muted)]">
                Todo lo que tu evento necesita
              </p>
              <h2 className="mt-1 text-[28px] leading-[34px] tracking-[-0.022em] text-balance">
                Una invitación completa
              </h2>
            </div>
            <ul className="mt-8 grid list-none gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feature) => (
                <li
                  key={feature.title}
                  className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)] p-5"
                >
                  <i
                    className={`${feature.icon} text-[22px] leading-none text-[var(--color-ink)]`}
                    aria-hidden
                  />
                  <h3 className="mt-3 text-[17px] leading-[22px] font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-[17px] leading-[22px] text-[var(--color-muted)]">
                    {feature.body}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="como" className={`${sectionOffset} mx-auto max-w-6xl px-4 py-16`}>
          <div className="max-w-2xl">
            <p className="text-[13px] leading-[18px] text-[var(--color-muted)]">En 3 pasos</p>
            <h2 className="mt-1 text-[28px] leading-[34px] tracking-[-0.022em] text-balance">
              Tú la haces, sin complicarte
            </h2>
          </div>
          <ol className="mt-8 grid list-none gap-4 md:grid-cols-3">
            {STEPS.map((step) => (
              <li
                key={step.n}
                className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)] p-5"
              >
                <span className="text-[22px] leading-[28px] font-semibold text-[var(--color-muted)]">
                  {step.n}
                </span>
                <h3 className="mt-3 text-[17px] leading-[22px] font-semibold">{step.title}</h3>
                <p className="mt-2 text-[17px] leading-[22px] text-[var(--color-muted)]">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16">
          <div className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-8 sm:px-8">
            <h2 className="max-w-2xl text-[28px] leading-[34px] tracking-[-0.022em] text-balance">
              Tu invitación merece estar a la altura
            </h2>
            <p className="mt-3 max-w-xl text-[17px] leading-[22px] text-[var(--color-muted)]">
              Crea tu cuenta, elige un diseño y publícalo cuando esté listo.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                to="/login?mode=register"
                className="hig-primary inline-flex w-full items-center justify-center rounded-full px-5 text-[17px] leading-[22px] font-semibold sm:w-auto"
              >
                Crear cuenta
              </Link>
              <Link
                to="/login"
                className="hig-hit inline-flex w-full items-center justify-center rounded-full px-4 text-[17px] leading-[22px] hover:bg-[var(--hig-fill)] sm:w-auto"
              >
                Ya tengo cuenta
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--color-line)] px-4 pt-8 pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[17px] leading-[22px] font-semibold">Jetstream</p>
          <p className="text-[13px] leading-[18px] text-[var(--color-muted)]">
            Invitaciones digitales para tu evento
          </p>
        </div>
      </footer>
    </div>
  );
}
