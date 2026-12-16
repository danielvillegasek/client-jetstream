/** Parametric invite blocks: markup + CSS for Grapes / runtime (Nairi look). */

export type DeDateStyle = "lined" | "stacked" | "compact";

const FG = "#E8C872";
const BG = "#1A3328";

export const INVITE_BLOCK_KIT_CSS = `
.de-kit {
  --de-kit-bg: ${BG};
  --de-kit-fg: ${FG};
  --de-kit-accent: ${FG};
  --de-kit-muted: color-mix(in srgb, var(--de-kit-fg) 70%, transparent);
  color: var(--de-kit-fg);
  font-family: system-ui, sans-serif;
  box-sizing: border-box;
}
.de-kit *, .de-kit *::before, .de-kit *::after { box-sizing: border-box; }

/* ---- People list ---- */
.de-people {
  list-style: none;
  margin: 0 auto;
  padding: 1.25rem 1rem;
  max-width: 22rem;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.55rem 1.1rem;
  border: 1px dashed color-mix(in srgb, var(--de-kit-accent) 55%, transparent);
  border-radius: 4px;
  background: color-mix(in srgb, var(--de-kit-bg) 92%, black);
}
.de-people li {
  margin: 0;
  font-size: 0.82rem;
  letter-spacing: 0.04em;
  color: var(--de-kit-fg);
  position: relative;
}
.de-people li:not(:last-child)::after {
  content: "·";
  position: absolute;
  right: -0.7rem;
  opacity: 0.45;
  color: var(--de-kit-accent);
}

/* ---- Countdown units ---- */
.de-countdown {
  text-align: center;
  padding: 1rem 0.75rem 1.25rem;
  background: var(--de-kit-bg);
}
.de-countdown-title {
  margin: 0 0 1rem;
  font-size: 0.72rem;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  font-weight: 700;
  color: var(--de-kit-fg);
}
.de-countdown-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.5rem;
  max-width: 22rem;
  margin: 0 auto;
}
.de-countdown-cell { display: flex; flex-direction: column; align-items: center; gap: 0.35rem; }
.de-countdown-cell strong {
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(1.75rem, 7vw, 2.35rem);
  font-weight: 400;
  line-height: 1;
  color: var(--de-kit-fg);
}
.de-countdown-cell span {
  font-size: 0.58rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--de-kit-muted);
}

/* ---- Gallery stack ---- */
.de-gallery {
  text-align: center;
  padding: 1.25rem 1rem 1.75rem;
  background: var(--de-kit-bg);
}
.de-gallery-title {
  margin: 0;
  font-family: Georgia, serif;
  font-size: 1.35rem;
  letter-spacing: 0.28em;
  font-weight: 400;
  color: var(--de-kit-accent);
}
.de-gallery-rule {
  width: 3.5rem;
  height: 1px;
  margin: 0.65rem auto 0.55rem;
  background: color-mix(in srgb, var(--de-kit-accent) 70%, transparent);
}
.de-gallery-hint {
  margin: 0 0 1.1rem;
  font-size: 0.72rem;
  letter-spacing: 0.04em;
  color: var(--de-kit-muted);
}
.de-gallery-stack {
  position: relative;
  width: min(72vw, 16rem);
  aspect-ratio: 3 / 4;
  margin: 0 auto;
}
.de-gallery-card {
  position: absolute;
  inset: 0;
  border-radius: 1.35rem;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--de-kit-accent) 35%, transparent);
  background: #0f1c16;
  box-shadow: 0 14px 32px rgba(0,0,0,.35);
}
.de-gallery-card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.de-gallery-card:nth-child(1) { z-index: 3; }
.de-gallery-card:nth-child(2) {
  z-index: 2;
  transform: translate(14%, 4%) rotate(4deg) scale(.96);
  opacity: .92;
}
.de-gallery-card:nth-child(3) {
  z-index: 1;
  transform: translate(26%, 8%) rotate(8deg) scale(.92);
  opacity: .78;
}

/* ---- Framed hero ---- */
.de-hero-frame {
  position: relative;
  margin: 0 auto;
  padding: 1.5rem 1.25rem;
  max-width: 22rem;
  background: var(--de-kit-bg);
}
.de-hero-frame .de-hero-photo {
  position: relative;
  z-index: 1;
  display: block;
  width: 100%;
  aspect-ratio: 3 / 4;
  object-fit: cover;
  border-radius: 1.1rem;
  border: 1px solid color-mix(in srgb, var(--de-kit-accent) 45%, transparent);
  box-shadow: 0 12px 28px rgba(0,0,0,.3);
}
.de-hero-frame .de-hero-leaf {
  position: absolute;
  width: 38%;
  pointer-events: none;
  z-index: 2;
  opacity: .9;
}
.de-hero-frame .de-hero-leaf.tr { top: 0.35rem; right: 0.15rem; }
.de-hero-frame .de-hero-leaf.bl { bottom: 0.35rem; left: 0.15rem; transform: scaleX(-1); }

/* ---- Location ---- */
.de-location {
  text-align: center;
  padding: 0.75rem;
  background: transparent;
}
.de-location a,
a.de-location-btn {
  display: inline-block;
  padding: 0.7rem 1.6rem;
  border-radius: 999px;
  border: 1px solid var(--de-kit-accent);
  color: var(--de-kit-bg);
  background: linear-gradient(145deg, var(--de-kit-accent), color-mix(in srgb, var(--de-kit-accent) 75%, #8a6a20));
  text-decoration: none;
  font-size: 0.72rem;
  letter-spacing: 0.16em;
  font-weight: 700;
  text-transform: uppercase;
}

/* ---- Event date styles ---- */
.de-date {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.85rem;
  padding: 1rem 0.75rem;
  background: var(--de-kit-bg);
  color: var(--de-kit-fg);
}
.de-date-side {
  flex: 1;
  max-width: 7.5rem;
  text-align: center;
  font-size: 0.68rem;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  position: relative;
  padding: 0.35rem 0;
}
.de-date[data-de-date-style="lined"] .de-date-side::before,
.de-date[data-de-date-style="lined"] .de-date-side::after {
  content: "";
  display: block;
  height: 1px;
  background: color-mix(in srgb, var(--de-kit-accent) 55%, transparent);
  margin: 0.28rem 0;
}
.de-date-day {
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(2.4rem, 10vw, 3.2rem);
  font-weight: 400;
  line-height: 1;
  color: var(--de-kit-fg);
}
.de-date[data-de-date-style="stacked"] {
  flex-direction: column;
  gap: 0.35rem;
}
.de-date[data-de-date-style="stacked"] .de-date-side {
  max-width: none;
  letter-spacing: 0.28em;
}
.de-date[data-de-date-style="stacked"] .de-date-side::before,
.de-date[data-de-date-style="stacked"] .de-date-side::after { display: none; }
.de-date[data-de-date-style="compact"] {
  gap: 0.45rem;
  font-variant-numeric: tabular-nums;
}
.de-date[data-de-date-style="compact"] .de-date-side {
  max-width: none;
  padding: 0;
  letter-spacing: 0.12em;
  font-size: 0.75rem;
}
.de-date[data-de-date-style="compact"] .de-date-side::before,
.de-date[data-de-date-style="compact"] .de-date-side::after { display: none; }
.de-date[data-de-date-style="compact"] .de-date-day {
  font-size: 1.5rem;
  font-family: system-ui, sans-serif;
  font-weight: 600;
}
`.trim();

function esc(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function kitStyle(extra?: string): string {
  const base = `--de-kit-bg:${BG};--de-kit-fg:${FG};--de-kit-accent:${FG}`;
  return extra ? `${base};${extra}` : base;
}

/** Lista de personas (padrinos / brindis). */
export function peopleListMarkup(names: string[] = ["Nombre Uno", "Nombre Dos", "Nombre Tres"]): string {
  const items = names.map((n) => `<li>${esc(n)}</li>`).join("");
  return `<ul class="de-kit de-people" data-de-block="padrinos" id="padrinosList" style="${kitStyle()}">${items}</ul>`;
}

/** Contador a 4 unidades (días/horas/min/seg). */
export function countdownUnitsMarkup(opts?: {
  targetIso?: string;
  title?: string;
}): string {
  const target = opts?.targetIso ?? "";
  const title = opts?.title ?? "¡FALTA PARA EL GRAN DÍA!";
  return `<div class="de-kit de-countdown" data-de-block="countdown" data-de-variant="units" data-de-target="${esc(target)}" data-de-label="${esc(title)}" style="${kitStyle()}">
  <p class="de-countdown-title" data-bind="ui.countdownLabel">${esc(title)}</p>
  <div class="de-countdown-grid">
    <div class="de-countdown-cell"><strong data-de-unit="days">0</strong><span data-bind="ui.days">DÍAS</span></div>
    <div class="de-countdown-cell"><strong data-de-unit="hours">0</strong><span data-bind="ui.hours">HORAS</span></div>
    <div class="de-countdown-cell"><strong data-de-unit="minutes">0</strong><span data-bind="ui.minutes">MINUTOS</span></div>
    <div class="de-countdown-cell"><strong data-de-unit="seconds">0</strong><span data-bind="ui.seconds">SEGUNDOS</span></div>
  </div>
</div>`;
}

/** Galería tipo stack / abanico. */
export function galleryStackMarkup(images: string[] = ["", "", ""]): string {
  const cards = [0, 1, 2]
    .map((i) => {
      const src = images[i] || images[0] || "";
      return `<div class="de-gallery-card"><img src="${esc(src)}" alt="" loading="lazy" /></div>`;
    })
    .join("");
  return `<section class="de-kit de-gallery" data-de-block="gallery" style="${kitStyle()}">
  <h2 class="de-gallery-title" data-bind="ui.galleryTitle">GALERÍA</h2>
  <div class="de-gallery-rule" aria-hidden="true"></div>
  <p class="de-gallery-hint" data-bind="ui.galleryHint">Desliza las fotos · toca para ver en grande</p>
  <div class="de-gallery-stack gallery-wrap">${cards}</div>
</section>`;
}

/** Imagen hero con marco + hojas decorativas (SVG inline). */
export function framedHeroMarkup(src = ""): string {
  const leaf = `<svg class="de-hero-leaf" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M20 90C28 50 55 28 95 18C88 48 70 72 40 95C34 98 24 96 20 90Z" stroke="${FG}" stroke-width="1.2" fill="color-mix(in srgb, ${BG} 40%, transparent)"/>
  <path d="M40 85C48 60 70 42 98 34" stroke="${FG}" stroke-width="0.8" opacity=".7"/>
  <circle cx="72" cy="48" r="1.5" fill="${FG}" opacity=".55"/>
  <circle cx="58" cy="62" r="1.2" fill="${FG}" opacity=".4"/>
</svg>`;
  return `<figure class="de-kit de-hero-frame" data-de-block="hero" style="${kitStyle()}">
  ${leaf.replace('class="de-hero-leaf"', 'class="de-hero-leaf tr"')}
  <img class="de-hero-photo" src="${esc(src)}" alt="" data-de-hero-src />
  ${leaf.replace('class="de-hero-leaf"', 'class="de-hero-leaf bl"')}
</figure>`;
}

/** Botón ubicación. */
export function locationMarkup(label = "VER UBICACIÓN", href = "#"): string {
  return `<div class="de-kit de-location" data-de-block="location" style="${kitStyle()}">
  <a class="de-location-btn" id="mapsBtn" href="${esc(href)}" target="_blank" rel="noopener noreferrer" data-bind="ui.location">${esc(label)}</a>
</div>`;
}

/** Fecha del evento — estilos: lined | stacked | compact. */
export function eventDateMarkup(
  style: DeDateStyle = "lined",
  parts: { weekday?: string; day?: string; month?: string } = {},
): string {
  const weekday = parts.weekday ?? "DOMINGO";
  const day = parts.day ?? "06";
  const month = parts.month ?? "DICIEMBRE";
  return `<div class="de-kit de-date" data-de-block="date" data-de-date-style="${style}" style="${kitStyle()}">
  <span class="de-date-side" data-bind="dateLabel.weekday">${esc(weekday)}</span>
  <span class="de-date-day" data-bind="dateLabel.day">${esc(day)}</span>
  <span class="de-date-side" data-bind="dateLabel.month">${esc(month)}</span>
</div>`;
}
