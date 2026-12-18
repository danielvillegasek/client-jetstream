/**
 * Nups wedding blocks: boarding pass, poster, motifs, stone arch,
 * wax envelope, save the date, confirmation, lodging, gift table,
 * cash fund, guest pass, split dress code, and private gate.
 */

function esc(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function readPath(values: Record<string, unknown>, path: string): unknown {
  const parts = path.split(".");
  let cur: unknown = values;
  for (const p of parts) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[p];
  }
  return cur;
}

function str(values: Record<string, unknown>, path: string, fallback = ""): string {
  const cur = readPath(values, path);
  return cur == null || cur === "" ? fallback : String(cur);
}

export type NupsRenderCtx = {
  idAttr: string;
  styleAttr: string;
  act: string;
  bind: string;
  values: Record<string, unknown>;
  props: Record<string, unknown>;
  blockBind?: string;
};

function prop(ctx: NupsRenderCtx, key: string, path: string, fallback = ""): string {
  const raw = ctx.props[key];
  if (raw != null && raw !== "") return String(raw);
  if (path) {
    const fromValues = str(ctx.values, path, "");
    if (fromValues) return fromValues;
  }
  return fallback;
}

function objectRows(values: Record<string, unknown>, path: string): Record<string, unknown>[] {
  const cur = readPath(values, path);
  if (!Array.isArray(cur)) return [];
  return cur.filter((item): item is Record<string, unknown> => !!item && typeof item === "object");
}

export function renderBoardingPass(ctx: NupsRenderCtx): string {
  const names = ctx.blockBind
    ? str(ctx.values, ctx.blockBind, prop(ctx, "names", "honoreeName", "Valentina & Sebastián"))
    : prop(ctx, "names", "honoreeName", "Valentina & Sebastián");
  const origin = prop(ctx, "origin", "flight.origin", "CDMX");
  const destination = prop(ctx, "destination", "flight.destination", "Valle de Guadalupe");
  const when = prop(ctx, "when", "flight.when", "08 MAY 2027");
  return `<article class="de-pass" data-de-block="boarding-pass"${ctx.idAttr}${ctx.styleAttr}${ctx.act}>
  <div class="de-pass-globe" aria-hidden="true"></div>
  <p class="de-pass-kicker">Vuelo</p>
  <h2 class="de-pass-names"${ctx.bind}>${esc(names)}</h2>
  <div class="de-pass-route">
    <span>${esc(origin)}</span>
    <i aria-hidden="true"></i>
    <span>${esc(destination)}</span>
  </div>
  <p class="de-pass-when">${esc(when)}</p>
</article>`;
}

export function renderPosterWord(ctx: NupsRenderCtx): string {
  const word = ctx.blockBind
    ? str(ctx.values, ctx.blockBind, prop(ctx, "word", "poster.word", "LOVE"))
    : prop(ctx, "word", "poster.word", "LOVE");
  const sub = prop(ctx, "sub", "poster.sub", "");
  return `<div class="de-poster" data-de-block="poster"${ctx.idAttr}${ctx.styleAttr}${ctx.act}>
  <p class="de-poster-word"${ctx.bind}>${esc(word)}</p>
  ${sub ? `<p class="de-poster-sub">${esc(sub)}</p>` : ""}
</div>`;
}

function candelabraSvg(): string {
  return `<svg class="de-motif-svg" viewBox="0 0 160 220" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round">
    <path d="M80 200 V92"/>
    <path d="M80 150 C48 150 40 118 40 100"/>
    <path d="M80 150 C112 150 120 118 120 100"/>
    <path d="M80 128 C58 128 54 108 54 96"/>
    <path d="M80 128 C102 128 106 108 106 96"/>
    <path d="M46 200 H114"/>
    <path d="M58 200 H102"/>
  </g>
  <g fill="currentColor">
    <circle cx="40" cy="92" r="5"/><circle cx="54" cy="88" r="4.5"/>
    <circle cx="80" cy="82" r="6"/><circle cx="106" cy="88" r="4.5"/>
    <circle cx="120" cy="92" r="5"/>
  </g>
</svg>`;
}

function oilSvg(): string {
  return `<svg class="de-motif-svg de-motif-oil" viewBox="0 0 390 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="de-oil-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f2d7a2"/>
      <stop offset="42%" stop-color="#e7b0c4"/>
      <stop offset="100%" stop-color="#7ea0c4"/>
    </linearGradient>
  </defs>
  <rect width="390" height="700" fill="url(#de-oil-sky)"/>
  <path d="M0 280 C80 220 140 250 200 210 C270 160 320 190 390 150 V360 H0 Z" fill="#6e8f6a" opacity=".9"/>
  <path d="M0 340 C90 300 160 330 230 290 C300 250 340 270 390 240 V430 H0 Z" fill="#3f6a58"/>
  <path d="M0 430 C120 400 200 450 390 390 V560 H0 Z" fill="#1f4d63"/>
  <path d="M150 470 L175 430 L210 470 Z" fill="#f4efe4"/>
  <rect x="168" y="470" width="28" height="36" fill="#f7f1e6"/>
  <path d="M160 430 Q182 400 204 430" fill="none" stroke="#f7f1e6" stroke-width="3"/>
  <path d="M40 520 Q120 500 200 530 T360 510" fill="none" stroke="#d7e4ea" stroke-width="6" opacity=".55"/>
</svg>`;
}

export function renderHeroMotif(ctx: NupsRenderCtx): string {
  const variant = String(ctx.props.variant ?? "oil");
  const src = ctx.blockBind
    ? str(ctx.values, ctx.blockBind, String(ctx.props.src ?? ""))
    : String(ctx.props.src ?? str(ctx.values, "images.hero", ""));
  if (variant === "video" && src) {
    const poster = prop(ctx, "poster", "images.poster", "");
    return `<video class="de-hero-video" data-de-block="hero-motif" autoplay muted loop playsinline${poster ? ` poster="${esc(poster)}"` : ""} src="${esc(src)}"${ctx.idAttr}${ctx.styleAttr}${ctx.act}></video>`;
  }
  const art = variant === "candelabra" ? candelabraSvg() : oilSvg();
  const cls = variant === "candelabra" ? "de-hero-motif de-hero-motif--candle" : "de-hero-motif de-hero-motif--oil";
  return `<figure class="${cls}" data-de-block="hero-motif"${ctx.idAttr}${ctx.styleAttr}${ctx.act}>${art}</figure>`;
}

export function renderStoneArch(ctx: NupsRenderCtx): string {
  const src = ctx.blockBind
    ? str(ctx.values, ctx.blockBind, String(ctx.props.src ?? ""))
    : String(ctx.props.src ?? str(ctx.values, "images.hero", ""));
  const photo = src
    ? `<img class="de-stone-img" src="${esc(src)}" alt=""${ctx.blockBind ? ` data-bind-src="${esc(ctx.blockBind)}"` : ""} data-de-hero-src />`
    : `<div class="de-stone-fallback" aria-hidden="true"></div>`;
  return `<figure class="de-stone" data-de-block="stone-arch"${ctx.idAttr}${ctx.styleAttr}${ctx.act} aria-label="Abrir invitación">
  ${photo}
</figure>`;
}

export function renderWaxEnvelope(ctx: NupsRenderCtx): string {
  const initials = prop(ctx, "initials", "initials", "VT");
  const to = prop(ctx, "addressee", "envelope.addressee", "Familia Herrera");
  return `<button type="button" class="de-wax" data-de-block="wax-envelope" aria-label="Abrir el sobre"${ctx.idAttr}${ctx.styleAttr}${ctx.act}>
  <span class="de-wax-body" aria-hidden="true"></span>
  <span class="de-wax-flap" aria-hidden="true"></span>
  <span class="de-wax-seal">${esc(initials)}</span>
  <span class="de-wax-to">Para ${esc(to)}</span>
</button>`;
}

export function renderSaveTheDate(ctx: NupsRenderCtx): string {
  const names = ctx.blockBind
    ? str(ctx.values, ctx.blockBind, prop(ctx, "names", "honoreeName", ""))
    : prop(ctx, "names", "honoreeName", "");
  const kicker = prop(ctx, "kicker", "std.kicker", "Aparta la fecha");
  const when = prop(ctx, "when", "std.when", "8 de mayo de 2027");
  const place = prop(ctx, "place", "std.place", "Valle de Guadalupe");
  return `<section class="de-std" data-de-block="save-the-date"${ctx.idAttr}${ctx.styleAttr}${ctx.act}>
  <p class="de-std-kicker">${esc(kicker)}</p>
  <h2 class="de-std-names"${ctx.bind}>${esc(names)}</h2>
  <p class="de-std-when">${esc(when)}</p>
  <p class="de-std-place">${esc(place)}</p>
</section>`;
}

export function renderRsvpCard(ctx: NupsRenderCtx): string {
  const title = prop(ctx, "title", "rsvpCard.title", "¿Nos acompañas?");
  const yes = prop(ctx, "yes", "rsvpCard.yes", "Sí, ahí estaré");
  const no = prop(ctx, "no", "rsvpCard.no", "No podré ir");
  const note = prop(ctx, "note", "rsvpCard.note", "Dinos quién de la familia viene y si hay alguna alergia.");
  const done = prop(ctx, "done", "rsvpCard.done", "¡Listo! Te esperamos.");
  const events = objectRows(ctx.values, "rsvpEvents");
  const rows = events
    .map((ev) => `<li><span>${esc(ev.name ?? "")}</span><em>${esc(ev.detail ?? "")}</em></li>`)
    .join("");
  return `<section class="de-rsvp-card" data-de-block="rsvp-card"${ctx.idAttr}${ctx.styleAttr}>
  <h3>${esc(title)}</h3>
  ${rows ? `<ul class="de-rsvp-events">${rows}</ul>` : ""}
  <p class="de-rsvp-note">${esc(note)}</p>
  <div class="de-rsvp-actions">
    <button type="button" data-de-rsvp-choice="yes">${esc(yes)}</button>
    <button type="button" data-de-rsvp-choice="no">${esc(no)}</button>
  </div>
  <p class="de-rsvp-done">${esc(done)}</p>
</section>`;
}

export function renderLodging(ctx: NupsRenderCtx): string {
  const title = prop(ctx, "title", "lodging.title", "Hospedaje y traslados");
  const hotel = prop(ctx, "hotel", "lodging.hotel", "Hotel sede");
  const code = prop(ctx, "code", "lodging.code", "");
  const shuttle = prop(ctx, "shuttle", "lodging.shuttle", "");
  return `<section class="de-lodge" data-de-block="lodging"${ctx.idAttr}${ctx.styleAttr}>
  <h3>${esc(title)}</h3>
  <p class="de-lodge-hotel">${esc(hotel)}</p>
  ${code ? `<p class="de-lodge-code">Código de tarifa <strong>${esc(code)}</strong></p>` : ""}
  ${shuttle ? `<p class="de-lodge-shuttle">${esc(shuttle)}</p>` : ""}
</section>`;
}

export function renderGiftTable(ctx: NupsRenderCtx): string {
  const title = prop(ctx, "title", "ui.giftTitle", "Mesa de regalos");
  const link = prop(ctx, "linkLabel", "giftsLink.linkLabel", "Vincular una mesa externa");
  const href = prop(ctx, "href", "giftsLink.href", "#");
  const items = objectRows(ctx.values, "gifts");
  const rows = items
    .map(
      (item) =>
        `<li><span>${esc(item.name ?? "")}</span><em>${esc(item.store ?? "")}</em><b>${esc(item.status ?? "")}</b></li>`,
    )
    .join("");
  return `<section class="de-mesa" data-de-block="gift-table"${ctx.idAttr}${ctx.styleAttr}>
  <h3>${esc(title)}</h3>
  <ul>${rows}</ul>
  <a class="de-mesa-link" href="${esc(href)}">${esc(link)}</a>
</section>`;
}

export function renderCashFund(ctx: NupsRenderCtx): string {
  const title = prop(ctx, "title", "fund.title", "Luna de miel");
  const note = prop(ctx, "note", "fund.note", "Unos días para brindar por lo que sigue.");
  const raised = Number(readPath(ctx.values, "fund.raised") ?? ctx.props.raised ?? 0);
  const goal = Number(readPath(ctx.values, "fund.goal") ?? ctx.props.goal ?? 0);
  const pct = goal > 0 ? Math.max(0, Math.min(100, Math.round((raised / goal) * 100))) : 0;
  const money = (n: number) =>
    Number.isFinite(n) ? n.toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }) : "";
  return `<section class="de-fund" data-de-block="cash-fund"${ctx.idAttr}${ctx.styleAttr}>
  <h3>${esc(title)}</h3>
  <p>${esc(note)}</p>
  <div class="de-fund-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>
  <p class="de-fund-meta">${esc(money(raised))} de ${esc(money(goal))}</p>
</section>`;
}

export function renderGuestPass(ctx: NupsRenderCtx): string {
  const guest = prop(ctx, "guest", "pass.guest", "Familia invitada");
  const table = prop(ctx, "table", "pass.table", "");
  const when = prop(ctx, "when", "pass.when", "");
  const place = prop(ctx, "place", "pass.place", "");
  return `<article class="de-guest-pass" data-de-block="guest-pass"${ctx.idAttr}${ctx.styleAttr}>
  <p class="de-guest-kicker">Pase de invitado</p>
  <h3>${esc(guest)}</h3>
  ${table ? `<p>Mesa ${esc(table)}</p>` : ""}
  <p class="de-guest-meta">${esc([when, place].filter(Boolean).join(" · "))}</p>
  <div class="de-qr" aria-hidden="true"></div>
</article>`;
}

export function renderDressSplit(ctx: NupsRenderCtx): string {
  const title = prop(ctx, "title", "dressSplit.title", "Código de vestimenta");
  const code = prop(ctx, "code", "dressSplit.code", "");
  const hers = prop(ctx, "hers", "dressSplit.hers", "");
  const his = prop(ctx, "his", "dressSplit.his", "");
  const colors = prop(ctx, "colors", "dressSplit.colors", "");
  return `<section class="de-dress-split" data-de-block="dress-split"${ctx.idAttr}${ctx.styleAttr}>
  <h3>${esc(title)}</h3>
  ${code ? `<p class="de-dress-code">${esc(code)}</p>` : ""}
  <div class="de-dress-cols">
    <div><h4>Ellas</h4><p>${esc(hers)}</p></div>
    <div><h4>Ellos</h4><p>${esc(his)}</p></div>
  </div>
  ${colors ? `<p class="de-dress-colors">${esc(colors)}</p>` : ""}
</section>`;
}

export function renderPrivateGate(ctx: NupsRenderCtx): string {
  const kicker = prop(ctx, "kicker", "gate.kicker", "Invitación privada");
  const names = ctx.blockBind
    ? str(ctx.values, ctx.blockBind, prop(ctx, "names", "honoreeName", ""))
    : prop(ctx, "names", "honoreeName", "");
  return `<section class="de-gate" data-de-block="private-gate"${ctx.idAttr}${ctx.styleAttr}>
  <p class="de-gate-kicker">${esc(kicker)}</p>
  <h2${ctx.bind}>${esc(names)}</h2>
  <div class="de-gate-digits" aria-label="Código de 4 dígitos"><span></span><span></span><span></span><span></span></div>
</section>`;
}

export const NUPS_BLOCK_CSS = `
.de-pass{position:relative;z-index:1;width:min(92vw,20rem);margin:0 auto;padding:1.4rem 1.2rem 1.2rem;border-radius:16px;background:var(--de-paper);color:var(--de-ink);box-shadow:0 18px 40px rgba(0,0,0,.18);text-align:left;overflow:hidden}
.de-pass-globe{position:absolute;right:-1.2rem;top:-1.4rem;width:7rem;height:7rem;border-radius:999px;background:
  radial-gradient(circle at 40% 40%,#8ec6e8 0 28%,transparent 29%),
  radial-gradient(circle at 62% 48%,#3d7a4a 0 18%,transparent 19%),
  radial-gradient(circle at 48% 62%,#c4a15a 0 10%,transparent 11%),
  #d7ebf6;opacity:.95}
.de-pass-kicker{margin:0;letter-spacing:.28em;text-transform:uppercase;font-size:.62rem;opacity:.7}
.de-pass-names{margin:.35rem 0 .8rem;font-family:var(--de-display,Georgia,serif);font-weight:400;font-size:1.7rem;max-width:12ch}
.de-pass-route{display:flex;align-items:center;justify-content:space-between;gap:.5rem;font-size:.78rem;letter-spacing:.08em;text-transform:uppercase}
.de-pass-route i{flex:1;height:1px;background:linear-gradient(90deg,transparent,var(--de-accent),transparent);display:block}
.de-pass-when{margin:.85rem 0 0;font-variant-numeric:tabular-nums;letter-spacing:.14em}
.de-poster{position:relative;z-index:1;text-align:center}
.de-poster-word{margin:0;font-family:Impact,"Arial Narrow",sans-serif;font-size:clamp(4.2rem,22vw,7rem);line-height:.85;letter-spacing:.04em;color:var(--de-accent)}
.de-poster-sub{margin:.4rem 0 0;letter-spacing:.22em;text-transform:uppercase;font-size:.72rem}
.de-hero-motif{margin:0;position:relative;z-index:1}
.de-hero-motif--oil,.de-hero-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.de-hero-motif--oil .de-motif-svg{width:100%;height:100%;display:block}
.de-hero-motif--candle{color:var(--de-accent);width:min(46vw,9rem);margin:0 auto}
.de-hero-motif--candle .de-motif-svg{width:100%;height:auto;display:block}
.de-cover--heroOverlay .de-hero-motif--candle{position:relative;width:min(40vw,8rem);margin:0 auto .5rem;color:#f3e6c4}
.de-stone{position:relative;z-index:1;width:min(72vw,16rem);margin:0 auto;cursor:pointer}
.de-stone-img,.de-stone-fallback{width:100%;aspect-ratio:3/4;object-fit:cover;display:block;border-radius:48% 48% 12px 12px / 28% 28% 12px 12px;box-shadow:0 16px 36px rgba(0,0,0,.18)}
.de-stone-fallback{background:
  linear-gradient(180deg,rgba(90,48,24,.15),rgba(90,48,24,.05)),
  radial-gradient(circle at 50% 30%,#f2b56b,transparent 42%),
  linear-gradient(180deg,#f6d7a8 0%,#c4784a 55%,#6b3a28 100%)}
.de-stone::after{content:"";position:absolute;inset:-8px -6px;border-radius:52% 52% 16px 16px / 30% 30% 16px 16px;border:10px solid #c4b09a;box-shadow:inset 0 0 0 3px #8c735c,0 10px 24px rgba(0,0,0,.12);pointer-events:none}
.de-wax{position:relative;z-index:1;width:min(78vw,16.5rem);height:11rem;border:0;background:transparent;padding:0;cursor:pointer;color:var(--de-ink)}
.de-wax-body{position:absolute;inset:1.6rem 0 0;background:var(--de-paper);border:1px solid color-mix(in srgb,var(--de-accent) 45%,#ddd);border-radius:4px;box-shadow:0 16px 30px rgba(0,0,0,.12)}
.de-wax-flap{position:absolute;left:0;right:0;top:0;height:4.2rem;background:color-mix(in srgb,var(--de-paper) 80%,var(--de-accent));clip-path:polygon(0 0,100% 0,50% 100%);border-bottom:1px solid color-mix(in srgb,var(--de-accent) 40%,transparent)}
.de-wax-seal{position:absolute;left:50%;top:3.1rem;transform:translateX(-50%);width:3.1rem;height:3.1rem;border-radius:999px;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,#e7c27a,#b4833a 55%,#8a6230);color:#fff;font-size:.62rem;letter-spacing:.08em;box-shadow:0 4px 10px rgba(0,0,0,.25)}
.de-wax-to{position:absolute;left:0;right:0;bottom:.7rem;font-size:.72rem;letter-spacing:.08em}
.de-std,.de-lodge,.de-mesa,.de-fund,.de-dress-split,.de-rsvp-card,.de-guest-pass,.de-gate{width:min(100%,24rem);margin:0 auto 1rem;padding:1.15rem 1rem;text-align:center;background:color-mix(in srgb,var(--de-paper) 92%,white);color:var(--de-ink);border-radius:16px}
.de-std-kicker,.de-gate-kicker,.de-guest-kicker{margin:0;letter-spacing:.22em;text-transform:uppercase;font-size:.68rem;opacity:.7}
.de-std-names,.de-gate h2{margin:.35rem 0;font-family:var(--de-display,Georgia,serif);font-weight:400;font-size:clamp(1.8rem,7vw,2.6rem)}
.de-std-when,.de-std-place{margin:.15rem 0}
.de-rsvp-events{list-style:none;padding:0;margin:.6rem 0;display:grid;gap:.35rem}
.de-rsvp-events li{display:flex;justify-content:space-between;gap:.75rem;font-size:.85rem;border-bottom:1px solid color-mix(in srgb,var(--de-ink) 12%,transparent);padding:.3rem 0}
.de-rsvp-note{margin:.4rem 0 .8rem;font-size:.82rem;opacity:.8}
.de-rsvp-actions{display:flex;gap:.5rem;justify-content:center}
.de-rsvp-actions button{border:0;border-radius:999px;padding:.7rem 1rem;background:var(--de-accent);color:var(--de-bg);font:inherit;cursor:pointer}
.de-rsvp-actions button[data-de-rsvp-choice="no"]{background:transparent;color:var(--de-ink);border:1px solid color-mix(in srgb,var(--de-ink) 25%,transparent)}
.de-rsvp-done{display:none;margin:.8rem 0 0}
.de-rsvp-card.is-done .de-rsvp-actions,.de-rsvp-card.is-done .de-rsvp-note{display:none}
.de-rsvp-card.is-done .de-rsvp-done{display:block}
.de-lodge h3,.de-mesa h3,.de-fund h3,.de-dress-split h3,.de-rsvp-card h3{margin:0 0 .45rem;font-family:var(--de-display,Georgia,serif);font-weight:400;font-size:1.45rem}
.de-lodge-hotel{margin:.2rem 0;font-size:1.05rem}
.de-lodge-code,.de-lodge-shuttle{margin:.25rem 0;font-size:.88rem}
.de-mesa ul{list-style:none;padding:0;margin:.4rem 0 .8rem;display:grid;gap:.45rem}
.de-mesa li{display:grid;grid-template-columns:1fr auto;gap:.15rem .6rem;text-align:left;font-size:.86rem}
.de-mesa li em{grid-column:1;font-style:normal;opacity:.65;font-size:.75rem}
.de-mesa li b{grid-row:1 / span 2;align-self:center;font-weight:600;font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;color:var(--de-accent)}
.de-mesa-link{color:var(--de-ink);font-size:.78rem;letter-spacing:.08em;text-transform:uppercase}
.de-fund-bar{height:.45rem;border-radius:999px;background:color-mix(in srgb,var(--de-ink) 12%,transparent);overflow:hidden;margin:.7rem 0 .4rem}
.de-fund-bar span{display:block;height:100%;background:var(--de-accent)}
.de-fund-meta{margin:0;font-size:.85rem}
.de-guest-pass h3{margin:.3rem 0;font-family:var(--de-display,Georgia,serif);font-weight:400}
.de-qr{width:4.2rem;height:4.2rem;margin:.6rem auto 0;background:
  linear-gradient(#111 0 0) 0 0/35% 35%,
  linear-gradient(#111 0 0) 100% 0/35% 35%,
  linear-gradient(#111 0 0) 0 100%/35% 35%,
  repeating-linear-gradient(90deg,#111 0 2px,transparent 2px 5px),
  repeating-linear-gradient(#111 0 2px,transparent 2px 5px);
  background-repeat:no-repeat}
.de-dress-cols{display:grid;grid-template-columns:1fr 1fr;gap:.75rem;text-align:left;margin-top:.6rem}
.de-dress-cols h4{margin:0 0 .2rem;font-size:.72rem;letter-spacing:.16em;text-transform:uppercase}
.de-dress-cols p,.de-dress-code,.de-dress-colors{margin:.2rem 0;font-size:.88rem}
.de-dress-colors{margin-top:.7rem;letter-spacing:.06em}
.de-gate-digits{display:flex;gap:.45rem;justify-content:center;margin-top:.8rem}
.de-gate-digits span{width:2.3rem;height:2.7rem;border-radius:8px;border:1px solid color-mix(in srgb,var(--de-ink) 25%,transparent);background:white}
.de-container--harlequin{min-height:70dvh;width:min(100%,22rem);justify-content:center;padding:2rem 1rem;background:#f4efe4;background-image:repeating-conic-gradient(from 45deg,#161616 0% 25%,#f3efe6 0% 50%);background-size:22px 22px;border-radius:12px}
.de-container--harlequin .de-frame{background:transparent}
.de-schedule li em{display:block;font-style:normal;opacity:.65;font-size:.75rem;font-weight:400}
`.trim();
