/**
 * Compile InviteDocument → html/css snapshot for public iframe + storage.
 */

import { inviteAudioPlayerMarkup } from "@/lib/de/invite-audio-player";
import {
  metaSlotsForCompile,
  type InviteBlock,
  type InviteDocument,
  type InviteScreen,
} from "@/lib/de/invite-document";
import { applyInviteMeta, ensureInviteMeta } from "@/lib/de/invite-meta";
import {
  NUPS_BLOCK_CSS,
  renderBoardingPass,
  renderCashFund,
  renderDressSplit,
  renderGiftTable,
  renderGuestPass,
  renderHeroMotif,
  renderLodging,
  renderPosterWord,
  renderPrivateGate,
  renderRsvpCard,
  renderSaveTheDate,
  renderStoneArch,
  renderWaxEnvelope,
  type NupsRenderCtx,
} from "@/lib/de/nups-blocks";

export type CompileInviteResult = { html: string; css: string };

function esc(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function str(values: Record<string, unknown>, path: string, fallback = ""): string {
  const parts = path.split(".");
  let cur: unknown = values;
  for (const p of parts) {
    if (cur == null || typeof cur !== "object") return fallback;
    cur = (cur as Record<string, unknown>)[p];
  }
  return cur == null ? fallback : String(cur);
}

function listStr(values: Record<string, unknown>, path: string): string[] {
  const parts = path.split(".");
  let cur: unknown = values;
  for (const p of parts) {
    if (cur == null || typeof cur !== "object") return [];
    cur = (cur as Record<string, unknown>)[p];
  }
  return Array.isArray(cur) ? cur.map(String) : [];
}

function scheduleItems(
  values: Record<string, unknown>,
): { label: string; time: string; place: string }[] {
  const raw = values.schedule;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is { label: string; time: string; place?: string } => {
      return (
        !!item &&
        typeof item === "object" &&
        typeof (item as { label?: unknown }).label === "string" &&
        typeof (item as { time?: unknown }).time === "string"
      );
    })
    .map((item) => ({
      label: item.label,
      time: item.time,
      place: typeof item.place === "string" ? item.place : "",
    }));
}

/** Map InviteBlock → CONFIG.styles key (bind preferred). */
function styleKeyForBlock(block: InviteBlock): string | null {
  if (block.bind?.trim()) return block.bind.trim();
  switch (block.type) {
    case "countdown":
      return "countdown";
    case "gallery":
      return "gallery";
    case "schedule":
      return "schedule";
    case "padrinos":
      return "padrinos";
    case "map":
      return "location";
    case "button":
      return "confirm";
    case "player":
      return "player";
    case "date":
      return "date";
    default:
      return block.id;
  }
}

function collectBlockStyles(doc: InviteDocument): Record<string, Record<string, string>> {
  const styles: Record<string, Record<string, string>> = {};
  for (const screen of doc.screens) {
    for (const block of screen.blocks) {
      if (!block.style) continue;
      const cleaned = Object.fromEntries(
        Object.entries(block.style).filter(([, v]) => v != null && String(v).trim() !== ""),
      ) as Record<string, string>;
      if (!Object.keys(cleaned).length) continue;
      const key = styleKeyForBlock(block);
      if (!key) continue;
      styles[key] = cleaned;
    }
  }
  return styles;
}

function blockInlineStyle(block: InviteBlock): string {
  const s = block.style;
  if (!s) return "";
  const parts: string[] = [];
  if (s.color) {
    const c = esc(s.color);
    // Kit / player / theme tokens so children using var(--de-*) pick up Diseño color.
    parts.push(
      `color:${c}`,
      `--de-kit-fg:${c}`,
      `--de-kit-accent:${c}`,
      `--de-accent:${c}`,
      `--de-player-fg:${c}`,
      `--de-player-accent:${c}`,
    );
  }
  if (s.background) {
    const b = esc(s.background);
    parts.push(`background:${b}`, `--de-kit-bg:${b}`, `--de-player-bg:${b}`);
  }
  if (s.opacity) parts.push(`opacity:${esc(s.opacity)}`);
  if (s.fontSize) parts.push(`font-size:${esc(s.fontSize)}`);
  if (s.fontWeight) parts.push(`font-weight:${esc(s.fontWeight)}`);
  if (s.fontFamily) parts.push(`font-family:${esc(s.fontFamily)}`);
  if (s.fontStyle) parts.push(`font-style:${esc(s.fontStyle)}`);
  if (s.textDecoration) parts.push(`text-decoration:${esc(s.textDecoration)}`);
  if (s.borderRadius) {
    parts.push(
      `border-radius:${esc(s.borderRadius)}`,
      `--de-player-radius:${esc(s.borderRadius)}`,
    );
  }
  if (s.padding) parts.push(`padding:${esc(s.padding)}`);
  if (s.margin) parts.push(`margin:${esc(s.margin)}`);
  if (s.letterSpacing) parts.push(`letter-spacing:${esc(s.letterSpacing)}`);
  if (s.textAlign) parts.push(`text-align:${esc(s.textAlign)}`);
  if (s.border) parts.push(`border:${esc(s.border)}`);
  if (s.boxShadow) parts.push(`box-shadow:${esc(s.boxShadow)}`);
  if (s.width) parts.push(`width:${esc(s.width)}`);
  if (s.maxWidth) parts.push(`max-width:${esc(s.maxWidth)}`);
  if (s.height) parts.push(`height:${esc(s.height)}`);
  if (!parts.length) return "";
  return ` style="${parts.join(";")}"`;
}

function deriveConfig(doc: InviteDocument): Record<string, unknown> {
  const v = doc.variables.values;
  const ui =
    v.ui && typeof v.ui === "object" && !Array.isArray(v.ui)
      ? (v.ui as Record<string, string>)
      : {};
  const images =
    v.images && typeof v.images === "object" && !Array.isArray(v.images)
      ? (v.images as Record<string, unknown>)
      : {};
  const dateLabel =
    v.dateLabel && typeof v.dateLabel === "object" && !Array.isArray(v.dateLabel)
      ? (v.dateLabel as Record<string, string>)
      : { weekday: "", day: "", month: "" };
  const whatsapp = doc.rsvp?.whatsapp ??
    (v.whatsapp && typeof v.whatsapp === "object"
      ? (v.whatsapp as { phone: string; message: string })
      : { phone: "", message: "" });

  return {
    honoreeName: str(v, "honoreeName"),
    title: str(v, "title"),
    eventDateISO: str(v, "eventDateISO"),
    dateLabel,
    welcome: str(v, "welcome"),
    schedule: scheduleItems(v),
    padrinos: listStr(v, "padrinos"),
    dressCode: str(v, "dressCode"),
    dressNote: str(v, "dressNote"),
    giftNote: str(v, "giftNote"),
    mapsUrl: str(v, "mapsUrl"),
    whatsapp,
    images: {
      gallery: Array.isArray(images.gallery) ? images.gallery.map(String) : [],
      // Pass every string slot (hero, mascot, sceneCake, …) — live-patch binds need them in CONFIG.
      ...Object.fromEntries(
        Object.entries(images)
          .filter(([k, v]) => k !== "gallery" && typeof v === "string")
          .map(([k, v]) => [k, v as string]),
      ),
      hero: typeof images.hero === "string" ? images.hero : "",
    },
    ui,
    styles: collectBlockStyles(doc),
    audio: doc.audio ?? {
      tracks: [],
      autoplay: true,
      loop: true,
      theme: {
        background: doc.theme.tokens.bg,
        foreground: doc.theme.tokens.accent,
        accent: doc.theme.tokens.accent,
        radius: "999px",
      },
    },
    hasEmbeddedAudio: Boolean(doc.audio?.tracks?.some((t) => t.url?.trim())),
    effects: doc.effects,
  };
}

/** Default openers → contenido; others none unless `block.action` set. */
function resolveAction(block: InviteBlock): { kind: string; scene?: string; url?: string } | null {
  if (block.action) return block.action;
  if (
    block.type === "seal" ||
    block.type === "envelopeArt" ||
    block.type === "portalOpen" ||
    block.type === "mascot"
  ) {
    return { kind: "scene", scene: "invite" };
  }
  if (block.type === "image" && String(block.props?.variant ?? "") === "arch") {
    return { kind: "scene", scene: "invite" };
  }
  return null;
}

/** Preview/public click target attrs — ignored while editorPreview. */
function actionAttrs(block: InviteBlock): string {
  const a = resolveAction(block);
  if (!a || a.kind === "none") return "";
  if (a.kind === "url" && a.url) {
    return ` data-de-nav="url" data-de-href="${esc(a.url)}" role="link" tabindex="0"`;
  }
  const scene = a.scene || "invite";
  const open = scene === "invite" ? " data-de-open" : "";
  return `${open} data-de-nav="${esc(scene)}" role="button" tabindex="0"`;
}

/** `#rrggbb` → `r,g,b` for `rgba(var(--x), a)`. */
function hexToRgbChannels(hex: string): string | null {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m?.[1]) return null;
  const n = Number.parseInt(m[1], 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

function screenBackgroundStyle(screen: InviteScreen): string {
  const parts: string[] = [];
  const bg = screen.settings?.background;
  if (bg?.color?.trim()) parts.push(`background-color:${esc(bg.color.trim())}`);
  if (bg?.image?.trim()) {
    const url = bg.image.trim().replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    parts.push(`background-image:url("${url}")`);
    parts.push(`background-size:${esc(bg.size ?? "cover")}`);
    parts.push(`background-position:${esc(bg.position?.trim() || "center")}`);
    parts.push(`background-repeat:${esc(bg.repeat ?? "no-repeat")}`);
  }
  if (screen.layout === "heroOverlay") {
    const o = screen.settings?.overlay;
    const rgb = hexToRgbChannels(o?.color?.trim() || "#000000") ?? "0,0,0";
    const strength = Math.max(0, Math.min(100, o?.strength ?? 70));
    const end = strength / 100;
    const mid = Math.round(end * 0.64 * 1000) / 1000;
    const fade = o?.fade ?? "medium";
    const midStop = fade === "short" ? "60%" : fade === "tall" ? "28%" : "45%";
    parts.push(`--de-overlay-rgb:${rgb}`);
    parts.push(`--de-overlay-mid:${mid}`);
    parts.push(`--de-overlay-end:${end}`);
    parts.push(`--de-overlay-mid-stop:${midStop}`);
  }
  if (!parts.length) return "";
  return ` style="${parts.join(";")}"`;
}

function screenRuntimeAttrs(screen: InviteScreen): string {
  const s = screen.settings;
  const parts: string[] = [];
  if (s?.transition) {
    parts.push(`data-de-screen-transition="${esc(s.transition.type)}"`);
    parts.push(`data-de-screen-duration="${esc(String(s.transition.durationMs || 800))}"`);
    if (s.transition.confettiOnOpen != null) {
      parts.push(`data-de-screen-confetti="${s.transition.confettiOnOpen ? "true" : "false"}"`);
    }
  }
  if (s?.audio) {
    parts.push(`data-de-screen-audio="${s.audio.enabled ? "1" : "0"}"`);
    if (s.audio.volume != null) parts.push(`data-de-screen-volume="${esc(String(s.audio.volume))}"`);
  }
  if (s?.onLeave) {
    if (s.onLeave.fadeOutMs != null) {
      parts.push(`data-de-leave-fade="${esc(String(s.onLeave.fadeOutMs))}"`);
    }
    if (s.onLeave.nextVolume != null) {
      parts.push(`data-de-next-volume="${esc(String(s.onLeave.nextVolume))}"`);
    }
  }
  const bg = s?.background;
  if (bg?.color?.trim()) parts.push(`data-de-bg-color="${esc(bg.color.trim())}"`);
  if (bg?.image?.trim()) {
    parts.push(`data-de-bg-image="1"`);
    parts.push(`data-de-bg-size="${esc(bg.size ?? "cover")}"`);
  }
  const attrs = parts.length ? ` ${parts.join(" ")}` : "";
  return `${attrs}${screenBackgroundStyle(screen)}`;
}

/** Animate.css hooks — RUNTIME plays enter/exit from these data attrs. */
function blockAnimAttrs(block: InviteBlock): string {
  const a = block.animation;
  if (!a) return "";
  const parts: string[] = [];
  if (a.enter?.trim()) parts.push(`data-de-anim-enter="${esc(a.enter.trim())}"`);
  if (a.exit?.trim()) parts.push(`data-de-anim-exit="${esc(a.exit.trim())}"`);
  if (a.durationMs != null && a.durationMs > 0) {
    parts.push(`data-de-anim-ms="${esc(String(a.durationMs))}"`);
  }
  if (a.delayMs != null && a.delayMs > 0) {
    parts.push(`data-de-anim-delay="${esc(String(a.delayMs))}"`);
  }
  return parts.length ? ` ${parts.join(" ")}` : "";
}

function renderBlock(block: InviteBlock, values: Record<string, unknown>): string {
  if (block.visible === false) return "";
  const bind = block.bind ? ` data-bind="${esc(block.bind)}"` : "";
  const idAttr = ` data-de-block-id="${esc(block.id)}"${blockAnimAttrs(block)}`;
  const styleAttr = blockInlineStyle(block);
  const act = actionAttrs(block);
  const props = block.props ?? {};
  const nupsCtx = (): NupsRenderCtx => ({
    idAttr,
    styleAttr,
    act,
    bind,
    values,
    props,
    blockBind: block.bind,
  });

  switch (block.type) {
    case "heading": {
      const tag = props.level === 1 ? "h1" : props.level === 3 ? "h3" : "h2";
      const text = block.bind ? str(values, block.bind, String(props.text ?? "")) : String(props.text ?? "");
      const cls = props.className ? ` class="${esc(props.className)}"` : "";
      return `<${tag}${cls}${bind}${idAttr}${styleAttr}${act}>${esc(text)}</${tag}>`;
    }
    case "text": {
      const text = block.bind ? str(values, block.bind, String(props.text ?? "")) : String(props.text ?? "");
      const cls = props.className ? ` class="${esc(props.className)}"` : ' class="de-text"';
      const tag = props.tag === "p" || props.tag === "span" ? String(props.tag) : "p";
      return `<${tag}${cls}${bind}${idAttr}${styleAttr}${act}>${esc(text)}</${tag}>`;
    }
    case "image": {
      const src = block.bind
        ? str(values, block.bind, String(props.src ?? ""))
        : String(props.src ?? "");
      const variant = String(props.variant ?? "photo");
      const bindSrc = block.bind ? ` data-bind-src="${esc(block.bind)}"` : "";
      // Only hero-bound (or unbound) imgs get data-de-hero-src — applyHeroSrc must not stomp scene*/mascot.
      const heroMark =
        props.fixedSrc || block.bind
          ? block.bind === "images.hero"
            ? " data-de-hero-src"
            : ""
          : " data-de-hero-src";
      if (variant === "fullBleed") {
        return `<img class="de-cover-bleed" src="${esc(src)}" alt=""${bindSrc}${idAttr}${styleAttr}${act}${heroMark} />`;
      }
      if (variant === "arch") {
        const kicker = props.kickerBind
          ? str(values, String(props.kickerBind), String(props.kicker ?? ""))
          : String(props.kicker ?? "");
        const kickerBind = props.kickerBind
          ? ` data-bind="${esc(String(props.kickerBind))}"`
          : "";
        return `<figure class="de-arch"${idAttr}${styleAttr}${act} aria-label="Abrir invitación">
  <img class="de-arch-img" src="${esc(src)}" alt=""${bindSrc}${heroMark} />
  ${kicker ? `<p class="de-arch-kicker"${kickerBind}>${esc(kicker)}</p>` : ""}
  <div class="de-arch-florals" aria-hidden="true"></div>
</figure>`;
      }
      if (variant === "card") {
        return `<img class="de-letter-photo" src="${esc(src)}" alt=""${bindSrc}${idAttr}${styleAttr}${act}${heroMark} />`;
      }
      if (
        variant === "rounded" ||
        variant === "hex" ||
        variant === "polaroid" ||
        variant === "film" ||
        variant === "phone" ||
        variant === "blob"
      ) {
        return `<figure class="de-photo-frame de-photo-frame--${esc(variant)}"${idAttr}${styleAttr}${act}>
  <img class="de-photo-frame-img" src="${esc(src)}" alt=""${bindSrc}${heroMark} />
</figure>`;
      }
      if (variant === "sticker") {
        const alt = props.alt ? esc(String(props.alt)) : "";
        return `<img class="de-sticker" src="${esc(src)}" alt="${alt}"${bindSrc}${idAttr}${styleAttr}${act}${heroMark} />`;
      }
      const cls = props.className ? esc(String(props.className)) : "de-cover-photo";
      return `<img class="${cls}" src="${esc(src)}" alt=""${bindSrc}${idAttr}${styleAttr}${act}${heroMark} />`;
    }
    case "seal":
      return `<button type="button" class="de-seal" aria-label="Abrir invitación"${idAttr}${styleAttr}${act}>${esc(props.label ?? "Abrir")}</button>`;
    case "dateBadge": {
      const day = str(values, "dateLabel.day", "12");
      const month = str(values, "dateLabel.month", "06");
      const weekday = str(values, "dateLabel.weekday", "");
      const badgeLabel = String(props.label ?? str(values, "title", "Evento"));
      if (props.variant === "weekday") {
        return `<div class="de-cover-badge" aria-hidden="true"${idAttr}${styleAttr}><strong data-bind="dateLabel.weekday">${esc(weekday)}</strong><span data-bind="dateLabel.day">${esc(day)}</span></div>`;
      }
      return `<div class="de-cover-badge" aria-hidden="true"${idAttr}${styleAttr}><strong>${esc(badgeLabel)}</strong><span data-bind="dateLabel.day">${esc(day)}</span>.<span data-bind="dateLabel.month">${esc(month.slice(0, 3))}</span></div>`;
    }
    case "date": {
      const day = str(values, "dateLabel.day", "12");
      const month = str(values, "dateLabel.month", "Junio");
      const weekday = str(values, "dateLabel.weekday", "");
      const variant = String(props.variant ?? "elegant");
      if (variant === "pill") {
        return `<div class="de-date de-date--pill" data-de-block="date"${idAttr}${styleAttr}>
  <span data-bind="dateLabel.weekday">${esc(weekday)}</span>
  <strong data-bind="dateLabel.day">${esc(day)}</strong>
  <span data-bind="dateLabel.month">${esc(month)}</span>
</div>`;
      }
      if (variant === "stack") {
        return `<div class="de-date de-date--stack" data-de-block="date"${idAttr}${styleAttr}>
  <span data-bind="dateLabel.weekday">${esc(weekday)}</span>
  <strong data-bind="dateLabel.day">${esc(day)}</strong>
  <span data-bind="dateLabel.month">${esc(month)}</span>
</div>`;
      }
      if (variant === "split") {
        return `<div class="de-date-row de-date--split" data-de-block="date"${idAttr}${styleAttr}>
  <span class="de-date-side" data-bind="dateLabel.weekday">${esc(weekday)}</span>
  <span class="de-date-day" data-bind="dateLabel.day">${esc(day)}</span>
  <span class="de-date-side" data-bind="dateLabel.month">${esc(month)}</span>
</div>`;
      }
      if (variant === "pipes") {
        const monthNum = str(values, "dateLabel.monthNum", month.length <= 3 ? month : "");
        const year = str(values, "dateLabel.year", "");
        return `<div class="de-date de-date--pipes" data-de-block="date"${idAttr}${styleAttr}>
  <span data-bind="dateLabel.day">${esc(day)}</span>
  <i aria-hidden="true">|</i>
  <span data-bind="dateLabel.monthNum">${esc(monthNum || month.slice(0, 2))}</span>
  <i aria-hidden="true">|</i>
  <span data-bind="dateLabel.year">${esc(year || "26")}</span>
</div>`;
      }
      if (variant === "board") {
        const time = str(values, "dateLabel.time", String(props.time ?? ""));
        return `<div class="de-date de-date--board" data-de-block="date"${idAttr}${styleAttr}>
  <strong class="de-date-board-day" data-bind="dateLabel.day">${esc(day)}</strong>
  <div class="de-date-board-meta">
    ${time ? `<span class="de-date-board-time" data-bind="dateLabel.time">${esc(time)}</span>` : ""}
    <span data-bind="dateLabel.weekday">${esc(weekday)}</span>
    <span data-bind="dateLabel.month">${esc(month)}</span>
  </div>
</div>`;
      }
      if (variant === "strip") {
        const year = str(values, "dateLabel.year", "");
        return `<div class="de-date de-date--strip" data-de-block="date"${idAttr}${styleAttr}>
  <span data-bind="dateLabel.weekday">${esc(weekday)}</span>
  <strong data-bind="dateLabel.day">${esc(day)}</strong>
  <span data-bind="dateLabel.month">${esc(month)}</span>
  ${year ? `<span data-bind="dateLabel.year">${esc(year)}</span>` : ""}
</div>`;
      }
      if (variant === "bubble") {
        const time = str(values, "dateLabel.time", String(props.time ?? ""));
        return `<div class="de-date de-date--bubble" data-de-block="date"${idAttr}${styleAttr}${act}>
  <span class="de-date-bubble-line"><span data-bind="dateLabel.weekday">${esc(weekday)}</span> <span data-bind="dateLabel.day">${esc(day)}</span> DE</span>
  <strong data-bind="dateLabel.month">${esc(month)}</strong>
  ${time ? `<span class="de-date-bubble-time" data-bind="dateLabel.time">A LAS ${esc(time)}</span>` : ""}
</div>`;
      }
      return `<div class="de-date de-date--elegant" data-de-block="date"${idAttr}${styleAttr}>
  <strong class="de-date-day" data-bind="dateLabel.day">${esc(day)}</strong>
  <div class="de-date-meta">
    <span data-bind="dateLabel.weekday">${esc(weekday)}</span>
    <span data-bind="dateLabel.month">${esc(month)}</span>
  </div>
</div>`;
    }
    case "frame": {
      const variant = String(props.variant ?? "oval");
      const kicker = props.kickerBind
        ? str(values, String(props.kickerBind), String(props.kicker ?? ""))
        : String(props.kicker ?? "");
      const text = block.bind
        ? str(values, block.bind, String(props.text ?? ""))
        : String(props.text ?? "");
      const kickerBind = props.kickerBind ? ` data-bind="${esc(String(props.kickerBind))}"` : "";
      return `<figure class="de-frame de-frame--${esc(variant)}"${idAttr}${styleAttr}>
  <div class="de-frame-ornament" aria-hidden="true"></div>
  <div class="de-frame-inner">
    ${kicker ? `<p class="de-frame-kicker"${kickerBind}>${esc(kicker)}</p>` : ""}
    <h2 class="de-frame-title"${bind}>${esc(text)}</h2>
  </div>
</figure>`;
    }
    case "greca": {
      const variant = String(props.variant ?? "flourish");
      return `<div class="de-greca de-greca--${esc(variant)}" aria-hidden="true"${idAttr}${styleAttr}></div>`;
    }
    case "calendar": {
      const day = str(values, "dateLabel.day", "12");
      const month = str(values, "dateLabel.month", "Junio");
      return `<div class="de-calendar-wrap" data-de-block="date"${idAttr}${styleAttr}>
  <h3 data-bind="dateLabel.month">${esc(month)}</h3>
  <div class="de-calendar" aria-label="Calendario del evento">
    <span>L</span><span>M</span><span>X</span><span>J</span><span>V</span><span>S</span><span>D</span>
    <span></span><span></span><span></span><span></span><span>1</span><span>2</span><span>3</span>
    <span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span><span>10</span>
    <span>11</span><span class="hi" data-bind="dateLabel.day">${esc(day)}</span><span>13</span><span>14</span><span>15</span><span>16</span><span>17</span>
  </div>
</div>`;
    }
    case "countdown": {
      const target = str(values, "eventDateISO");
      const label = str(values, "ui.countdownLabel", "FALTA PARA EL GRAN DÍA");
      return `<div class="de-kit de-countdown" data-de-block="countdown" data-de-target="${esc(target)}" data-de-variant="units"${idAttr}${styleAttr}>
  <p class="de-countdown-title" data-bind="ui.countdownLabel">${esc(label)}</p>
  <div class="de-countdown-grid" aria-live="polite"></div>
</div>`;
    }
    case "gallery": {
      const gallery = listStr(values, "images.gallery");
      const title = str(values, "ui.galleryTitle", "GALERÍA");
      const hint = str(values, "ui.galleryHint", "Desliza las fotos");
      const cards = gallery
        .slice(0, 3)
        .map(
          (src) =>
            `<div class="de-gallery-card"><img src="${esc(src)}" alt="" loading="lazy" /></div>`,
        )
        .join("");
      return `<section class="de-kit de-gallery" data-de-block="gallery"${idAttr}${styleAttr}>
  <h2 class="de-gallery-title" data-bind="ui.galleryTitle">${esc(title)}</h2>
  <div class="de-gallery-rule" aria-hidden="true"></div>
  <p class="de-gallery-hint" data-bind="ui.galleryHint">${esc(hint)}</p>
  <div class="de-gallery-stack gallery-wrap">${cards}</div>
</section>`;
    }
    case "schedule": {
      const items = scheduleItems(values);
      const rows = items
        .map((item) => {
          const place = item.place ? ` <em>${esc(item.place)}</em>` : "";
          return `<li><span>${esc(item.label)}${place}</span><strong>${esc(item.time)}</strong></li>`;
        })
        .join("");
      return `<section class="de-section" data-de-block="schedule"${idAttr}${styleAttr}>
  <h3>Agenda</h3>
  <ul id="scheduleList" class="de-schedule">${rows}</ul>
</section>`;
    }
    case "padrinos": {
      const names = listStr(values, "padrinos");
      const title = str(values, "ui.padrinosTitle", "Nuestros padrinos");
      const lis = names.map((n) => `<li>${esc(n)}</li>`).join("");
      return `<section class="de-section" data-de-block="padrinos"${idAttr}${styleAttr}>
  <h3 data-bind="ui.padrinosTitle">${esc(title)}</h3>
  <ul class="de-padrinos">${lis}</ul>
</section>`;
    }
    case "map": {
      const url = str(values, "mapsUrl", "#");
      const label = str(values, "ui.location", "VER UBICACIÓN");
      const title = String(props.title ?? str(values, "ui.locationTitle", ""));
      const place = String(props.place ?? str(values, "ui.locationName", ""));
      const cls = props.className ? ` ${esc(String(props.className))}` : "";
      return `<section class="de-section de-map-block${cls}"${idAttr}${styleAttr}>
  ${title ? `<h3 class="de-map-title" data-bind="ui.locationTitle">${esc(title)}</h3>` : ""}
  ${place ? `<p class="de-map-place" data-bind="ui.locationName">${esc(place)}</p>` : ""}
  <a id="mapsBtn" data-de-block="location" class="de-map" href="${esc(url)}" target="_blank" rel="noopener" data-bind="ui.location">${esc(label)}</a>
</section>`;
    }
    case "dress": {
      return `<section class="de-section" data-de-block="dress"${idAttr}${styleAttr}>
  <h3 data-bind="ui.dressTitle">${esc(str(values, "ui.dressTitle", "Dress code"))}</h3>
  <p data-bind="dressCode">${esc(str(values, "dressCode"))}</p>
  <p style="margin-top:.75rem;font-size:.9rem;opacity:.85" data-bind="dressNote">${esc(str(values, "dressNote"))}</p>
</section>`;
    }
    case "gift": {
      return `<section class="de-section" data-de-block="gift"${idAttr}${styleAttr}>
  <h3 data-bind="ui.giftTitle">${esc(str(values, "ui.giftTitle", "Mesa de regalos"))}</h3>
  <p data-bind="giftNote">${esc(str(values, "giftNote"))}</p>
</section>`;
    }
    case "button": {
      const label = block.bind
        ? str(values, block.bind, String(props.label ?? "Confirmar"))
        : String(props.label ?? "Confirmar");
      const phone = str(values, "whatsapp.phone");
      const message = str(values, "whatsapp.message", label);
      return `<section class="de-section"${idAttr}${styleAttr}>
  <a data-de-block="rsvp" class="de-rsvp" data-de-rsvp-mode="whatsapp" data-de-phone="${esc(phone)}" data-de-message="${esc(message)}" href="#"${bind}>${esc(label)}</a>
</section>`;
    }
    case "player": {
      const variant = String(props.variant ?? "pill");
      const cta = str(values, "ui.playCta", String(props.playCta ?? "¡DALE PLAY!"));
      return inviteAudioPlayerMarkup({
        playCta: cta,
        variant,
        blockId: block.id,
      });
    }
    case "spacer": {
      const h = props.height ? String(props.height) : "1.5rem";
      return `<div style="height:${esc(h)}" aria-hidden="true"${idAttr}></div>`;
    }
    case "container": {
      const variant = String(props.variant ?? "plain").replace(/[^a-z0-9_-]/gi, "") || "plain";
      const comic = variant.startsWith("comic-") ? variant.slice("comic-".length) : "";
      const bgImage = String(props.backgroundImage ?? "").trim();
      const cls = bgImage
        ? `de-container de-container--photo${comic ? ` de-container--tone-${esc(comic)}` : ""}`
        : comic
          ? `de-container de-comic-band de-comic-band--${esc(comic)}`
          : `de-container de-container--${esc(variant)}`;
      // Image uses background-image; solid fill uses background-color so they can stack.
      let mergedStyle = styleAttr;
      if (bgImage) {
        const fill = String(block.style?.background ?? "").trim();
        let withoutBg = styleAttr;
        if (block.style?.background) {
          const { background: _bg, ...rest } = block.style;
          withoutBg = blockInlineStyle({ ...block, style: rest });
        }
        const extra = [
          `background-image:url('${esc(bgImage)}')`,
          "background-size:cover",
          "background-position:center",
          "background-repeat:no-repeat",
          fill ? `background-color:${esc(fill)}` : "",
        ]
          .filter(Boolean)
          .join(";");
        mergedStyle = withoutBg
          ? withoutBg.replace(/style="/, `style="${extra};`)
          : ` style="${extra}"`;
      }
      const kids = (block.children ?? [])
        .map((child) => renderBlock(child, values))
        .filter(Boolean)
        .join("\n  ");
      return `<section class="${cls}"${idAttr}${mergedStyle}>\n  ${kids}\n</section>`;
    }
    case "html": {
      const raw = String(props.html ?? "").trim();
      if (!raw) return "";
      if (/\bdata-de-block-id\s*=/.test(raw)) return raw;
      const stamped = raw.replace(/^(<[a-zA-Z][a-zA-Z0-9:-]*\b)/, `$1${idAttr}`);
      return stamped !== raw ? stamped : `<div${idAttr} style="display:contents">${raw}</div>`;
    }
    case "envelopeArt": {
      const label = String(props.sealLabel ?? props.label ?? "");
      const tint = String(props.tint ?? "blush");
      return `<button type="button" class="de-envelope-art de-envelope-art--${esc(tint)}" aria-label="Abrir invitación"${idAttr}${styleAttr}${act}>
  <svg class="de-envelope-svg" viewBox="0 0 280 190" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="de-env-face-${esc(block.id)}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f7d6df"/>
        <stop offset="55%" stop-color="#f0c2cf"/>
        <stop offset="100%" stop-color="#e8b0c0"/>
      </linearGradient>
      <linearGradient id="de-env-flap-${esc(block.id)}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fbe6ec"/>
        <stop offset="100%" stop-color="#e9a8b8"/>
      </linearGradient>
    </defs>
    <rect x="18" y="48" width="244" height="122" rx="6" fill="url(#de-env-face-${esc(block.id)})" stroke="#d89aaa" stroke-width="1.5"/>
    <path d="M18 48 L140 128 L262 48" fill="url(#de-env-flap-${esc(block.id)})" stroke="#d0899c" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M18 48 L18 170 L100 110 Z" fill="#efc0ce" opacity=".55"/>
    <path d="M262 48 L262 170 L180 110 Z" fill="#e5a9bb" opacity=".45"/>
  </svg>
  <span class="de-envelope-wax">${esc(label)}</span>
</button>`;
    }
    case "xvMark": {
      const mis = String(props.mis ?? "Mis");
      const mark = block.bind
        ? str(values, block.bind, String(props.mark ?? "XV"))
        : String(props.mark ?? "XV");
      const markText = /xv/i.test(mark) && mark.length > 4 ? "XV" : mark;
      return `<div class="de-xv-stack"${idAttr}${styleAttr}${act}>
  <span class="de-mis">${esc(mis)}</span>
  <p class="de-xv-mark"${bind}>${esc(markText)}</p>
</div>`;
    }
    case "ageMark": {
      const variant = String(props.variant ?? "elegant");
      const age = block.bind
        ? str(values, block.bind, String(props.age ?? values.age ?? "1"))
        : String(props.age ?? values.age ?? "1");
      const unit = String(props.unit ?? str(values, "ageUnit", "años"));
      const kicker = String(props.kicker ?? str(values, "ageKicker", ""));
      return `<div class="de-age-mark de-age-mark--${esc(variant)}"${idAttr}${styleAttr}${act}>
  ${kicker ? `<span class="de-age-kicker">${esc(kicker)}</span>` : ""}
  <strong class="de-age-num"${bind}>${esc(age)}</strong>
  <span class="de-age-unit">${esc(unit)}</span>
</div>`;
    }
    case "eventMark": {
      const line1 = String(props.line1 ?? str(values, "eventLine1", "MI"));
      const line2 = block.bind
        ? str(values, block.bind, String(props.line2 ?? "EVENTO"))
        : String(props.line2 ?? str(values, "title", "EVENTO"));
      return `<div class="de-event-mark"${idAttr}${styleAttr}${act}>
  <span class="de-event-line1">${esc(line1)}</span>
  <p class="de-event-line2"${bind}>${esc(line2)}</p>
</div>`;
    }
    case "mascot": {
      const src = block.bind
        ? str(values, block.bind, String(props.src ?? str(values, "images.mascot", "")))
        : String(props.src ?? str(values, "images.mascot", str(values, "images.hero", "")));
      const ring = String(props.ring ?? "accent");
      const bindSrc = block.bind ? ` data-bind-src="${esc(block.bind)}"` : ` data-bind-src="images.mascot"`;
      return `<button type="button" class="de-mascot de-mascot--${esc(ring)}" aria-label="Abrir invitación"${idAttr}${styleAttr}${act}>
  <img class="de-mascot-img" src="${esc(src)}" alt="" loading="lazy"${bindSrc} />
</button>`;
    }
    case "boardingPass":
      return renderBoardingPass(nupsCtx());
    case "posterWord":
      return renderPosterWord(nupsCtx());
    case "heroMotif":
      return renderHeroMotif(nupsCtx());
    case "stoneArch":
      return renderStoneArch(nupsCtx());
    case "waxEnvelope":
      return renderWaxEnvelope(nupsCtx());
    case "saveTheDate":
      return renderSaveTheDate(nupsCtx());
    case "rsvpCard":
      return renderRsvpCard(nupsCtx());
    case "lodging":
      return renderLodging(nupsCtx());
    case "giftTable":
      return renderGiftTable(nupsCtx());
    case "cashFund":
      return renderCashFund(nupsCtx());
    case "guestPass":
      return renderGuestPass(nupsCtx());
    case "dressSplit":
      return renderDressSplit(nupsCtx());
    case "privateGate":
      return renderPrivateGate(nupsCtx());
    case "portalOpen": {
      const src = block.bind
        ? str(values, block.bind, String(props.src ?? str(values, "images.hero", "")))
        : String(props.src ?? str(values, "images.hero", ""));
      const hint = String(props.hint ?? str(values, "ui.openHint", "Presiona para ingresar"));
      const initials = String(props.initials ?? str(values, "initials", ""));
      const bindSrc = block.bind ? ` data-bind-src="${esc(block.bind)}"` : ` data-bind-src="images.hero"`;
      return `<button type="button" class="de-portal" aria-label="${esc(hint)}"${idAttr}${styleAttr}${act}>
  <span class="de-portal-ring" aria-hidden="true"></span>
  <img class="de-portal-img" src="${esc(src)}" alt="" loading="lazy"${bindSrc} />
  ${initials ? `<span class="de-portal-initials">${esc(initials)}</span>` : ""}
  <span class="de-portal-hint">${esc(hint)}</span>
</button>`;
    }
    default: {
      const _exhaustive: never = block.type;
      return `<!-- unknown block ${String(_exhaustive)} -->`;
    }
  }
}

/** Classic envelope: photo+seal+badge grouped in `.de-envelope`. */
function renderEnvelopeCover(blocks: InviteBlock[], values: Record<string, unknown>): string {
  const parts: string[] = [];
  let envelope: InviteBlock[] = [];
  const flushEnvelope = () => {
    if (envelope.length === 0) return;
    parts.push(
      `<div class="de-envelope">${envelope.map((b) => renderBlock(b, values)).join("\n    ")}</div>`,
    );
    envelope = [];
  };
  for (const block of blocks) {
    if (block.type === "envelopeArt") {
      flushEnvelope();
      parts.push(renderBlock(block, values));
    } else if (block.type === "image" || block.type === "seal" || block.type === "dateBadge") {
      envelope.push(block);
    } else {
      flushEnvelope();
      parts.push(renderBlock(block, values));
    }
  }
  flushEnvelope();
  return parts.join("\n  ");
}

/** Full-bleed photo with typography stacked on top (Lirio Ximena-style). */
function renderHeroOverlayCover(blocks: InviteBlock[], values: Record<string, unknown>): string {
  const images = blocks.filter((b) => b.type === "image" || b.type === "heroMotif");
  const rest = blocks.filter((b) => b.type !== "image" && b.type !== "heroMotif");
  return `${images.map((b) => renderBlock(b, values)).join("\n")}
  <div class="de-cover-overlay">
    ${rest.map((b) => renderBlock(b, values)).join("\n    ")}
  </div>`;
}

/** Paper letter / crest card with floral corners (Lirio Regina-style). */
function renderLetterCardCover(blocks: InviteBlock[], values: Record<string, unknown>): string {
  return `<div class="de-floral-corner de-floral-corner--tl" aria-hidden="true"></div>
  <div class="de-floral-corner de-floral-corner--tr" aria-hidden="true"></div>
  <div class="de-letter">
    ${blocks.map((b) => renderBlock(b, values)).join("\n    ")}
  </div>
  <div class="de-floral-corner de-floral-corner--bl" aria-hidden="true"></div>
  <div class="de-floral-corner de-floral-corner--br" aria-hidden="true"></div>`;
}

/** Flat stack of cover blocks (archFloral, partySplash, comicBurst, …). */
function renderStackCover(blocks: InviteBlock[], values: Record<string, unknown>): string {
  return blocks.map((b) => renderBlock(b, values)).join("\n  ");
}

function renderScreen(screen: InviteScreen, values: Record<string, unknown>): string {
  if (screen.role === "cover") {
    const layout = screen.layout ?? "envelope";
    const body =
      layout === "heroOverlay"
        ? renderHeroOverlayCover(screen.blocks, values)
        : layout === "letterCard"
          ? renderLetterCardCover(screen.blocks, values)
          : layout === "envelope"
            ? renderEnvelopeCover(screen.blocks, values)
            : renderStackCover(screen.blocks, values);
    const pattern =
      layout === "heroOverlay" || layout === "comicBurst" || layout === "yearsPortal"
        ? ""
        : `<div class="de-cover-pattern" aria-hidden="true"></div>`;
    return `<div data-de-scene="cover" data-de-screen-id="${esc(screen.id)}" class="de-cover de-cover--${esc(layout)} de-screen"${screenRuntimeAttrs(screen)}>
  ${pattern}
  ${body}
</div>`;
  }
  const inner = screen.blocks.map((b) => renderBlock(b, values)).join("\n  ");
  const mood = screen.settings?.contentMood?.trim();
  const moodClass = mood ? ` de-invite--${esc(mood)}` : "";
  return `<div data-de-scene="invite" data-de-screen-id="${esc(screen.id)}" class="de-invite${moodClass} de-screen" hidden${screenRuntimeAttrs(screen)}>
  ${inner}
</div>`;
}

function compileCss(doc: InviteDocument): string {
  const t = doc.theme.tokens;
  const display = t.fontDisplay || '"Cormorant Garamond", Georgia, serif';
  const body = t.fontBody || '"Libre Baskerville", Georgia, serif';
  return `@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Great+Vibes&family=Libre+Baskerville:ital,wght@0,400;1,400&display=swap');
:root {
  --de-bg: ${t.bg};
  --de-paper: ${t.paper};
  --de-accent: ${t.accent};
  --de-ink: ${t.ink};
  --de-display: ${display};
}
body{margin:0;font-family:${body};background:var(--de-bg);color:var(--de-paper);min-height:100dvh}
body.is-locked{overflow:hidden;height:100dvh;touch-action:none}
.de-wedding{min-height:100dvh}
.de-cover{position:fixed;inset:0;z-index:30;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:14px;padding:max(16px,env(safe-area-inset-top,0px)) 20px max(20px,env(safe-area-inset-bottom,0px));text-align:center;background:var(--de-bg);color:var(--de-paper);overflow-x:hidden;overflow-y:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box}
.de-cover[hidden],.de-invite[hidden]{display:none!important}
.de-cover-pattern{position:absolute;inset:0;opacity:.12;pointer-events:none;background:radial-gradient(circle at 20% 20%,var(--de-accent),transparent 45%)}
.de-eyebrow{letter-spacing:.28em;font-size:.7rem;text-transform:uppercase;margin:0;opacity:.85;position:relative}
.de-envelope{position:relative;width:min(72vw,16rem);aspect-ratio:3/4;margin:0 auto}
.de-cover-photo{width:100%;height:100%;object-fit:cover;border-radius:8px;border:2px solid var(--de-accent);display:block;box-shadow:0 12px 40px rgba(0,0,0,.35)}
.de-sticker{display:block;width:min(78vw,18rem);max-width:100%;height:auto;max-height:min(52dvh,24rem);object-fit:contain;margin:.65rem auto;background:transparent;border:0}
.de-seal{position:absolute;left:50%;bottom:12%;transform:translateX(-50%);width:4.5rem;height:4.5rem;border-radius:999px;border:2px solid var(--de-paper);background:var(--de-accent);color:var(--de-bg);font-weight:700;cursor:pointer;font-size:.7rem;letter-spacing:.06em}
.de-cover-badge{position:absolute;right:-.4rem;top:1rem;background:var(--de-paper);color:var(--de-ink);padding:.55rem .5rem;border-radius:4px;font-size:.65rem;line-height:1.15;text-align:center;box-shadow:0 4px 16px rgba(0,0,0,.25)}
.de-cover-badge strong{display:block;letter-spacing:.12em;text-transform:uppercase;font-size:.55rem}
.de-cover h1,.de-cover .names{font-family:${display};font-size:clamp(1.8rem,6vw,2.75rem);margin:0;font-weight:400;position:relative}
.de-hint{margin:0;font-size:.75rem;letter-spacing:.18em;text-transform:uppercase;opacity:.8;position:relative}
.de-cover--heroOverlay{padding:0;gap:0;justify-content:flex-end;color:#fff}
.de-cover-bleed{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.de-cover-overlay{position:relative;z-index:2;width:100%;padding:0 1.25rem 3.5rem;background:linear-gradient(180deg,transparent 0%,rgba(var(--de-overlay-rgb,0,0,0),var(--de-overlay-mid,.45)) var(--de-overlay-mid-stop,45%),rgba(var(--de-overlay-rgb,0,0,0),var(--de-overlay-end,.7)) 100%);display:flex;flex-direction:column;align-items:center;gap:.2rem}
.de-cover--heroOverlay .de-script-lead{font-family:"Great Vibes",cursive;font-size:clamp(1.35rem,5vw,1.85rem);margin:0 0 .35rem;color:#fff;opacity:.95;text-shadow:0 1px 12px rgba(0,0,0,.35)}
.de-cover--heroOverlay .de-didot{font-family:${display};font-size:clamp(2.4rem,10vw,3.6rem);letter-spacing:.32em;text-transform:uppercase;font-weight:400;margin:0;color:#fff;text-shadow:0 2px 18px rgba(0,0,0,.35);padding-left:.32em}
.de-xv-stack{display:flex;flex-direction:column;align-items:center;gap:.1rem;margin:.15rem 0 .5rem}
.de-cover--heroOverlay .de-mis{margin:0;font-size:.95rem;letter-spacing:.08em;opacity:.92;font-family:${body}}
.de-cover--heroOverlay .de-xv-mark{font-family:${display};font-size:clamp(2.8rem,12vw,4rem);margin:0;letter-spacing:.28em;display:flex;align-items:center;gap:.85rem;font-weight:400}
.de-cover--heroOverlay .de-xv-mark::before,.de-cover--heroOverlay .de-xv-mark::after{content:"";width:1px;height:1.6em;background:currentColor;opacity:.85}
.de-cover--heroOverlay .de-seal{position:static;transform:none;margin-top:.75rem;background:transparent;border-color:#fff;color:#fff}
.de-cover--envelope{background:var(--de-paper);color:var(--de-ink);gap:1.25rem}
.de-cover--envelope .de-cover-pattern{opacity:.2;background:
  radial-gradient(circle at 15% 20%,color-mix(in srgb,var(--de-accent) 18%,transparent),transparent 40%),
  radial-gradient(circle at 85% 80%,color-mix(in srgb,var(--de-accent) 12%,transparent),transparent 42%)}
.de-envelope-art{position:relative;z-index:1;border:0;background:transparent;padding:0;cursor:pointer;width:min(78vw,17.5rem);display:block;filter:drop-shadow(0 14px 28px rgba(120,70,90,.18))}
.de-envelope-svg{width:100%;height:auto;display:block}
.de-envelope-wax{position:absolute;left:50%;top:52%;transform:translate(-50%,-50%);width:3.4rem;height:3.4rem;border-radius:999px;background:
  radial-gradient(circle at 35% 30%,#c97a8a 0 18%,#a85a6c 45%,#8f4558 100%);
  box-shadow:0 2px 8px rgba(80,30,40,.35),inset 0 1px 2px rgba(255,255,255,.25);
  color:#fff;font-size:.55rem;letter-spacing:.08em;display:grid;place-items:center;font-weight:600}
.de-cover--envelope .de-hint{color:var(--de-ink);opacity:.7;font-size:.72rem;letter-spacing:.16em}
.de-cover--letterCard{background:var(--de-paper);color:var(--de-ink);padding:1.5rem 1rem 2rem;justify-content:flex-start;gap:0}
.de-cover--letterCard .de-cover-pattern{opacity:.08;background:radial-gradient(circle at 80% 10%,var(--de-accent),transparent 40%)}
.de-letter{position:relative;z-index:1;width:min(92vw,22rem);margin:2.5rem auto 0;padding:2rem 1.25rem 1.75rem;background:color-mix(in srgb,var(--de-paper) 92%,white);border:1px solid color-mix(in srgb,var(--de-accent) 35%,transparent);box-shadow:0 18px 40px rgba(0,0,0,.12);text-align:center}
.de-letter .de-seal{position:absolute;left:50%;top:-1.6rem;transform:translateX(-50%);width:3.4rem;height:3.4rem;font-size:.65rem}
.de-letter-photo{width:4.5rem;height:4.5rem;object-fit:cover;border-radius:999px;border:2px solid var(--de-accent);margin:0 auto .75rem;display:block}
.de-letter .de-script{font-family:"Great Vibes",cursive;font-size:clamp(2.4rem,9vw,3.4rem);color:var(--de-accent);margin:.35rem 0}
.de-letter .de-eyebrow,.de-letter .de-hint{color:var(--de-ink)}
.de-floral-corner{position:absolute;width:5.5rem;height:5.5rem;pointer-events:none;z-index:0;opacity:.85;background:
  radial-gradient(circle at 30% 40%,color-mix(in srgb,var(--de-accent) 55%,#f8c1d0) 0 18%,transparent 19%),
  radial-gradient(circle at 60% 55%,color-mix(in srgb,var(--de-accent) 40%,#e8a0b0) 0 14%,transparent 15%),
  radial-gradient(circle at 45% 70%,#c9d9b8 0 12%,transparent 13%)}
.de-floral-corner--tl{top:.4rem;left:.3rem}
.de-floral-corner--tr{top:.4rem;right:.3rem;transform:scaleX(-1)}
.de-floral-corner--bl{bottom:.6rem;left:.3rem;transform:scaleY(-1)}
.de-floral-corner--br{bottom:.6rem;right:.3rem;transform:scale(-1)}
.de-cover--archFloral{background:var(--de-paper);color:var(--de-ink);padding:1.25rem 1rem 1.75rem;gap:.5rem;justify-content:safe center}
.de-cover--archFloral .de-cover-pattern{opacity:.08;background:
  radial-gradient(circle at 50% 0%,color-mix(in srgb,var(--de-accent) 14%,transparent),transparent 50%)}
.de-arch{position:relative;width:min(70vw,15rem);max-height:min(48dvh,22rem);margin:0 auto;cursor:pointer}
.de-arch-img{width:100%;height:auto;max-height:min(48dvh,22rem);aspect-ratio:3/4;object-fit:cover;object-position:center top;display:block;border-radius:50% 50% 10px 10px / 32% 32% 10px 10px;border:2.5px solid color-mix(in srgb,var(--de-accent) 75%,#c9a227);box-shadow:0 14px 36px rgba(0,0,0,.16);background:var(--de-paper)}
.de-arch-kicker{position:absolute;left:50%;top:8%;transform:translateX(-50%);z-index:2;margin:0;font-family:${display};font-size:clamp(.95rem,3.5vw,1.15rem);letter-spacing:.28em;text-transform:uppercase;color:var(--de-accent);text-shadow:0 1px 0 rgba(255,255,255,.5);pointer-events:none;white-space:nowrap}
.de-arch-florals{position:absolute;inset:0;pointer-events:none;border-radius:50% 50% 10px 10px / 32% 32% 10px 10px;box-shadow:
  inset 0 0 0 10px color-mix(in srgb,var(--de-accent) 18%,transparent);
  background:
  radial-gradient(circle at 8% 28%,#f2b6c4 0 11px,transparent 12px),
  radial-gradient(circle at 14% 18%,#c9d9a8 0 9px,transparent 10px),
  radial-gradient(circle at 92% 30%,#f0a8b8 0 12px,transparent 13px),
  radial-gradient(circle at 86% 16%,#d4e0b0 0 8px,transparent 9px),
  radial-gradient(circle at 12% 72%,#e8a070 0 10px,transparent 11px),
  radial-gradient(circle at 88% 70%,#f0c3a0 0 11px,transparent 12px),
  radial-gradient(circle at 50% 92%,#e8b0c0 0 14px,transparent 15px),
  radial-gradient(circle at 35% 96%,#c9d4a8 0 10px,transparent 11px),
  radial-gradient(circle at 65% 96%,#f5c6d0 0 9px,transparent 10px)}
.de-cover--archFloral .de-script{font-family:"Great Vibes",cursive;font-size:clamp(2.8rem,11vw,3.8rem);color:var(--de-accent);margin:.15rem 0 0}
.de-cover--archFloral .de-date--pipes{margin:.35rem 0 0;color:var(--de-kit-fg,var(--de-accent))}
.de-date--pipes{display:flex;align-items:center;justify-content:center;gap:.55rem;font-family:${display};font-size:clamp(1rem,3.5vw,1.25rem);letter-spacing:.12em;font-weight:400;color:var(--de-kit-fg,var(--de-accent))}
.de-date--pipes i{font-style:normal;opacity:.55;font-weight:300}
.de-cover--archFloral .de-seal{position:static;transform:none;margin-top:.85rem;background:transparent;border-color:var(--de-accent);color:var(--de-accent)}
.de-envelope-art--fuchsia{filter:hue-rotate(-18deg) saturate(1.45) drop-shadow(0 14px 28px rgba(180,20,90,.22))}
.de-envelope-art--crimson{filter:hue-rotate(-48deg) saturate(1.35) drop-shadow(0 14px 28px rgba(140,20,40,.22))}
.de-envelope-art--mint{filter:hue-rotate(95deg) saturate(1.1) drop-shadow(0 14px 28px rgba(40,100,80,.18))}
.de-event-mark{display:flex;flex-direction:column;align-items:center;gap:.15rem;position:relative;z-index:1}
.de-event-line1{margin:0;font-family:${display};font-size:clamp(1.4rem,6vw,2rem);letter-spacing:.28em;font-weight:600;color:var(--de-accent)}
.de-event-line2{margin:0;font-family:${display};font-size:clamp(1.6rem,7vw,2.4rem);letter-spacing:.2em;text-transform:uppercase;font-weight:400;color:var(--de-ink)}
.de-age-mark{display:flex;flex-direction:column;align-items:center;gap:.1rem;position:relative;z-index:1;line-height:1}
.de-age-kicker{font-size:.75rem;letter-spacing:.28em;text-transform:uppercase;opacity:.8}
.de-age-num{font-family:${display};font-size:clamp(4.5rem,22vw,7.5rem);font-weight:400;color:var(--de-accent)}
.de-age-unit{font-size:.85rem;letter-spacing:.22em;text-transform:uppercase;opacity:.85}
.de-age-mark--comic{flex-direction:row;align-items:flex-end;justify-content:center;gap:.2rem;padding:.5rem .75rem 0}
.de-age-mark--comic .de-age-num{font-family:Impact,"Arial Black",sans-serif;font-size:clamp(4.2rem,22vw,6.5rem);color:#ffe14a;text-shadow:4px 4px 0 #111,-2px -2px 0 #111,2px -2px 0 #111,-2px 2px 0 #111,2px 2px 0 #111,0 8px 0 #111;letter-spacing:.02em;line-height:.85}
.de-age-mark--comic .de-age-kicker,.de-age-mark--comic .de-age-unit{font-family:Impact,"Arial Black",sans-serif;color:#ffe14a;text-shadow:3px 3px 0 #111;letter-spacing:.06em;font-size:clamp(1.1rem,5.5vw,1.7rem)}
.de-age-mark--comic .de-age-kicker{transform:rotate(-16deg) translateY(-1.1rem)}
.de-age-mark--comic .de-age-unit{transform:rotate(16deg) translateY(-1.1rem)}
.de-age-mark--stamp .de-age-num{border:3px solid var(--de-accent);border-radius:999px;width:5.5rem;height:5.5rem;display:grid;place-items:center;font-size:2.4rem}
.de-age-mark--star .de-age-kicker,.de-age-mark--star .de-age-unit{display:none}
.de-age-mark--star .de-age-num{width:5.75rem;height:5.75rem;display:grid;place-items:center;font-family:Impact,"Arial Black",sans-serif;font-size:2.6rem;font-weight:700;color:#fff;background:#3b82f6;clip-path:polygon(50% 0%,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);text-shadow:0 2px 0 #1e3a8a;filter:drop-shadow(0 3px 0 #1e3a8a)}
.de-scene-art{display:block;width:min(92vw,22rem);max-width:100%;height:auto;margin:.75rem auto;border:0;border-radius:0;object-fit:contain;background:transparent}
.de-mascot{border:0;background:transparent;padding:0;cursor:pointer;width:min(58vw,13rem);aspect-ratio:1;border-radius:999px;position:relative;z-index:1;filter:drop-shadow(0 12px 28px rgba(0,0,0,.28))}
.de-mascot-img{width:100%;height:100%;object-fit:cover;border-radius:999px;display:block;border:4px solid var(--de-accent)}
.de-mascot--paper .de-mascot-img{border-color:var(--de-paper)}
.de-mascot--ink .de-mascot-img{border-color:var(--de-ink)}
.de-mascot--sticker{width:min(72vw,16rem);filter:drop-shadow(0 14px 0 rgba(0,0,0,.55))}
.de-mascot--sticker .de-mascot-img{border:5px solid #fff;box-shadow:0 0 0 3px #111}
.de-portal{position:relative;z-index:1;border:0;background:transparent;padding:0;cursor:pointer;width:min(62vw,14rem);aspect-ratio:1;border-radius:999px;display:grid;place-items:center}
.de-portal-ring{position:absolute;inset:-.35rem;border-radius:999px;border:2px dashed color-mix(in srgb,var(--de-accent) 55%,transparent);animation:dePortalSpin 18s linear infinite}
@keyframes dePortalSpin{to{transform:rotate(360deg)}}
.de-portal-img{width:100%;height:100%;object-fit:cover;border-radius:999px;display:block;filter:blur(1.2px) saturate(.9);opacity:.85;box-shadow:0 16px 40px rgba(0,0,0,.18)}
.de-portal-initials{position:absolute;font-family:${display};font-size:clamp(2rem,8vw,3rem);letter-spacing:.2em;color:var(--de-ink);text-shadow:0 1px 0 rgba(255,255,255,.5)}
.de-portal-hint{position:absolute;bottom:-2.2rem;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:.68rem;letter-spacing:.22em;text-transform:uppercase;color:var(--de-ink);opacity:.75}
.de-cover .de-script{font-family:"Great Vibes",cursive;font-size:clamp(2.4rem,9vw,3.4rem);color:var(--de-accent);margin:.15rem 0;font-weight:400}
.de-cover--partySplash{background:var(--de-bg);color:var(--de-ink);gap:1rem}
.de-cover--partySplash .de-hint{color:var(--de-accent)}
.de-cover--softPastel{background:var(--de-bg);color:var(--de-ink);gap:.85rem}
.de-cover--softPastel .de-event-line2{color:var(--de-accent)}
.de-cover--softPastel .de-kids-name{font-family:"Great Vibes",cursive;font-size:clamp(3rem,14vw,4.4rem);color:#fff;-webkit-text-stroke:1.5px #ff4f9a;paint-order:stroke fill;text-shadow:0 4px 0 #ff4f9a,0 8px 16px rgba(157,23,77,.35);margin:.25rem 0 0;font-weight:400}
.de-cover--softPastel .de-kids-turning{margin:.15rem 0 .35rem;font-family:"Segoe Print","Comic Sans MS",cursive;font-size:1.05rem;color:#6b2d5b}
.de-cover--softPastel .de-scene-art{width:min(96vw,24rem);margin:0 auto .35rem;cursor:pointer}
.de-cover--softPastel .de-hint{color:#9d174d;opacity:.8}
.de-cover--ageSpotlight{background:var(--de-paper);color:var(--de-ink);gap:.75rem}
.de-cover--yearsPortal{background:var(--de-paper);color:var(--de-ink);gap:2.5rem}
.de-cover--festiveBanner{background:var(--de-bg);color:var(--de-paper);gap:1rem}
.de-cover--festiveBanner::before{content:"";position:absolute;left:0;right:0;top:18%;height:4.5rem;background:repeating-linear-gradient(90deg,var(--de-accent) 0 18px,color-mix(in srgb,var(--de-accent) 55%,#fff) 18px 36px);opacity:.9;pointer-events:none}
.de-cover--festiveBanner .de-event-line1,.de-cover--festiveBanner .de-event-line2{color:var(--de-paper);text-shadow:0 2px 10px rgba(0,0,0,.35)}
.de-cover--comicBurst{background-color:#c41e3a;background-image:
  radial-gradient(circle at 12% 88%,rgba(0,0,0,.42) 0 28%,transparent 29%),
  radial-gradient(circle at 88% 92%,rgba(0,0,0,.38) 0 26%,transparent 27%),
  repeating-conic-gradient(from 0deg at 50% 48%,transparent 0 7deg,rgba(255,255,255,.07) 7deg 8deg),
  radial-gradient(circle at 50% 45%,#e8334f 0 18%,#c41e3a 55%,#9a1028 100%);
  color:#fff;gap:.85rem;padding:1.5rem 1rem 2rem;overflow:hidden}
.de-cover--comicBurst::before,.de-cover--comicBurst::after{content:"";position:absolute;pointer-events:none;z-index:0;width:9rem;height:9rem;opacity:.9;background:
  radial-gradient(circle at center,transparent 28%,#fff 29% 31%,transparent 32%),
  linear-gradient(#fff,#fff) center/100% 2px no-repeat,
  linear-gradient(#fff,#fff) center/2px 100% no-repeat,
  linear-gradient(45deg,#fff,#fff) center/70% 2px no-repeat,
  linear-gradient(-45deg,#fff,#fff) center/70% 2px no-repeat}
.de-cover--comicBurst::before{top:8%;left:-1.5rem;transform:rotate(-12deg)}
.de-cover--comicBurst::after{bottom:18%;right:-1.8rem;transform:rotate(28deg)}
.de-cover--comicBurst .de-hint{display:none}
.de-cover--comicBurst h1,.de-cover--comicBurst .de-comic-name{position:relative;z-index:1;margin:.15rem 0 .35rem;font-family:Impact,"Arial Black",sans-serif;font-size:clamp(2.8rem,15vw,4.6rem);letter-spacing:.04em;text-transform:uppercase;color:#f3f3f3;text-shadow:5px 5px 0 #111,0 0 0 #111;-webkit-text-stroke:1.5px #111}
.de-cover--comicBurst .de-date--bubble{position:relative;z-index:1;margin-top:.35rem}
.de-date--bubble{display:flex;flex-direction:column;align-items:center;gap:.15rem;max-width:16rem;margin:0 auto;padding:.85rem 1.1rem 1rem;background:#fff;color:#c41e3a;font-family:Impact,"Arial Black",sans-serif;text-transform:uppercase;letter-spacing:.04em;clip-path:polygon(3% 0,97% 0,100% 8%,100% 92%,97% 100%,3% 100%,0 92%,0 8%);box-shadow:6px 8px 0 rgba(0,0,0,.55);font-size:.78rem}
.de-date--bubble strong{font-size:1.35rem;letter-spacing:.08em;font-weight:700;color:#c41e3a}
.de-date-bubble-time{font-size:.72rem;opacity:.95}
.de-invite{min-height:100vh;background:var(--de-paper);color:var(--de-ink);padding:2.5rem 1.25rem 4rem}
.de-invite .lead{letter-spacing:.2em;font-size:.65rem;text-transform:uppercase;opacity:.7;margin:0 0 .75rem}
.de-invite h2{font-family:${display};font-weight:400;font-size:clamp(1.6rem,5vw,2.4rem);margin:0 0 .5rem;text-align:center}
.de-invite .names{font-family:"Great Vibes",cursive;font-size:clamp(2rem,7vw,3rem);text-align:center;margin:.5rem 0 1.25rem;color:var(--de-bg)}
.de-date-row{display:flex;align-items:center;justify-content:center;gap:1rem;margin:1rem 0 1.5rem}
.de-date-day{font-family:${display};font-size:2.5rem;line-height:1}
.de-date-side{font-size:.7rem;letter-spacing:.14em;text-transform:uppercase}
.de-section{max-width:28rem;margin:0 auto 1.75rem;text-align:center}
.de-section h3{font-family:${display};font-weight:600;letter-spacing:.12em;text-transform:uppercase;font-size:.85rem;margin:0 0 .75rem}
.de-schedule{list-style:none;padding:0;margin:0;display:grid;gap:.5rem}
.de-schedule li{display:flex;justify-content:space-between;gap:1rem;border-bottom:1px solid color-mix(in srgb,var(--de-ink) 15%,transparent);padding:.35rem 0;font-size:.9rem}
.de-padrinos{list-style:none;padding:0;margin:0;display:grid;gap:.35rem;font-size:.95rem}
.de-map,.de-rsvp{display:inline-block;margin-top:.5rem;padding:.85rem 1.6rem;border-radius:999px;background:var(--de-kit-bg,var(--de-bg));color:var(--de-kit-fg,var(--de-paper));text-decoration:none;font-size:.75rem;letter-spacing:.14em;text-transform:uppercase}
.de-kit.de-countdown{padding:1.25rem .75rem;background:var(--de-kit-bg,var(--de-bg));color:var(--de-kit-fg,var(--de-accent));text-align:center;margin:1.5rem -1.25rem}
.de-countdown-title{margin:0 0 1rem;font-size:.7rem;letter-spacing:.22em;text-transform:uppercase;color:inherit}
.de-countdown-grid{display:flex;justify-content:center;gap:1rem;flex-wrap:wrap}
.de-countdown-cell{display:flex;flex-direction:column;align-items:center;gap:.3rem;color:inherit}
.de-countdown-cell strong{font-family:${display};font-size:1.6rem;font-weight:400;color:inherit}
.de-countdown-cell span{font-size:.55rem;letter-spacing:.16em;text-transform:uppercase;opacity:.8;color:inherit}
.de-kit.de-gallery{padding:1.5rem 1rem 2rem;background:var(--de-kit-bg,var(--de-bg));color:var(--de-kit-fg,var(--de-accent));text-align:center;margin:1.5rem -1.25rem}
.de-gallery-title{margin:0;font-family:${display};font-size:1.35rem;letter-spacing:.24em;color:inherit}
.de-gallery-rule{width:3rem;height:1px;margin:.6rem auto .5rem;background:var(--de-kit-accent,var(--de-accent))}
.de-gallery-hint{margin:0 0 1rem;font-size:.7rem;opacity:.75;color:inherit}
.de-gallery-stack{position:relative;width:min(72vw,15rem);aspect-ratio:3/4;margin:0 auto}
.de-gallery-card{position:absolute;inset:0;border:2px solid var(--de-accent);border-radius:6px;overflow:hidden;background:var(--de-paper)}
.de-gallery-card:nth-child(1){transform:rotate(-6deg);z-index:1}
.de-gallery-card:nth-child(2){transform:rotate(3deg);z-index:2}
.de-gallery-card:nth-child(3){transform:rotate(-1deg);z-index:3}
.de-gallery-card img{width:100%;height:100%;object-fit:cover;display:block}
.de-calendar-wrap{text-align:center;margin:1.25rem auto;padding:1rem 1.1rem;max-width:17rem;border-radius:1rem;background:color-mix(in srgb,var(--de-accent) 6%,var(--de-paper));box-shadow:0 10px 28px color-mix(in srgb,var(--de-accent) 12%,transparent)}
.de-calendar-wrap h3{margin:0 0 .75rem;font-family:${display};font-weight:400;letter-spacing:.14em;text-transform:uppercase;font-size:.85rem;color:var(--de-accent)}
.de-calendar{display:grid;grid-template-columns:repeat(7,1.65rem);gap:.3rem;justify-content:center;font-size:.68rem}
.de-calendar span{opacity:.4;display:grid;place-items:center;aspect-ratio:1;border-radius:999px}
.de-calendar .hi{opacity:1;background:var(--de-accent);color:var(--de-bg);font-weight:700;box-shadow:0 4px 10px color-mix(in srgb,var(--de-accent) 35%,transparent)}
.de-kit.de-countdown{border-radius:1rem;margin:1.5rem auto;max-width:26rem}
.de-countdown-cell strong{min-width:2.4rem;padding:.15rem .35rem;border-radius:.45rem;background:color-mix(in srgb,currentColor 10%,transparent)}
.de-seal{box-shadow:0 8px 22px color-mix(in srgb,var(--de-accent) 35%,transparent),inset 0 1px 0 rgba(255,255,255,.35);transition:transform .2s ease}
.de-map,.de-rsvp{box-shadow:0 8px 20px color-mix(in srgb,var(--de-kit-bg,var(--de-bg)) 35%,transparent);letter-spacing:.16em}
.de-frame{position:relative;max-width:20rem;margin:1.25rem auto;padding:1.85rem 1.4rem;text-align:center}
.de-frame-ornament{pointer-events:none;position:absolute;inset:0;border:1.5px solid var(--de-accent);opacity:.9}
.de-frame--oval .de-frame-ornament{border-radius:50% 50% 46% 46%/42% 42% 58% 58%;box-shadow:inset 0 0 0 7px color-mix(in srgb,var(--de-paper) 78%,transparent),0 0 0 1px color-mix(in srgb,var(--de-accent) 40%,transparent),0 10px 28px color-mix(in srgb,var(--de-accent) 18%,transparent)}
.de-frame--circle{aspect-ratio:1;max-width:16rem;display:grid;place-items:center;padding:2rem 1.25rem}
.de-frame--circle .de-frame-ornament{border-radius:999px;border-width:2px;box-shadow:inset 0 0 0 5px color-mix(in srgb,var(--de-paper) 80%,transparent),0 0 0 8px color-mix(in srgb,var(--de-accent) 12%,transparent)}
.de-frame--soft .de-frame-ornament{border-radius:1.75rem;background:color-mix(in srgb,var(--de-accent) 5%,transparent);box-shadow:0 12px 32px color-mix(in srgb,var(--de-accent) 14%,transparent)}
.de-frame--double .de-frame-ornament{border-radius:4px;box-shadow:inset 0 0 0 5px color-mix(in srgb,var(--de-paper) 85%,transparent),0 0 0 1px color-mix(in srgb,var(--de-accent) 45%,transparent)}
.de-frame--baroque .de-frame-ornament{border-radius:14px;border-width:0;background:
  linear-gradient(var(--de-accent),var(--de-accent)) top left/22px 2.5px no-repeat,
  linear-gradient(var(--de-accent),var(--de-accent)) top right/22px 2.5px no-repeat,
  linear-gradient(var(--de-accent),var(--de-accent)) bottom left/22px 2.5px no-repeat,
  linear-gradient(var(--de-accent),var(--de-accent)) bottom right/22px 2.5px no-repeat,
  linear-gradient(var(--de-accent),var(--de-accent)) top left/2.5px 22px no-repeat,
  linear-gradient(var(--de-accent),var(--de-accent)) top right/2.5px 22px no-repeat,
  linear-gradient(var(--de-accent),var(--de-accent)) bottom left/2.5px 22px no-repeat,
  linear-gradient(var(--de-accent),var(--de-accent)) bottom right/2.5px 22px no-repeat,
  radial-gradient(circle at 12% 12%,var(--de-accent) 0 2px,transparent 2.5px),
  radial-gradient(circle at 88% 12%,var(--de-accent) 0 2px,transparent 2.5px),
  radial-gradient(circle at 12% 88%,var(--de-accent) 0 2px,transparent 2.5px),
  radial-gradient(circle at 88% 88%,var(--de-accent) 0 2px,transparent 2.5px)}
.de-frame--crest .de-frame-ornament{border-radius:50% 50% 42% 42%/38% 38% 62% 62%;border-width:2px;background:
  radial-gradient(circle at 50% 8%,var(--de-accent) 0 3px,transparent 4px);box-shadow:inset 0 0 0 6px color-mix(in srgb,var(--de-paper) 75%,transparent),0 14px 30px color-mix(in srgb,var(--de-accent) 16%,transparent)}
.de-frame--ribbon{padding:1.5rem 2.25rem}
.de-frame--ribbon .de-frame-ornament{border:0;border-radius:4px;background:color-mix(in srgb,var(--de-accent) 12%,var(--de-paper));box-shadow:0 8px 22px color-mix(in srgb,var(--de-accent) 18%,transparent)}
.de-frame--ribbon .de-frame-ornament::before,.de-frame--ribbon .de-frame-ornament::after{content:"";position:absolute;top:50%;width:1.1rem;height:1.1rem;background:color-mix(in srgb,var(--de-accent) 22%,var(--de-paper));transform:translateY(-50%) rotate(45deg)}
.de-frame--ribbon .de-frame-ornament::before{left:-.45rem}
.de-frame--ribbon .de-frame-ornament::after{right:-.45rem}
.de-frame--ticket .de-frame-ornament{border-radius:10px;border-style:dashed;border-width:1.75px;background:
  radial-gradient(circle at 0 50%,transparent 7px,color-mix(in srgb,var(--de-accent) 8%,var(--de-paper)) 8px) left/12px 100% no-repeat,
  radial-gradient(circle at 100% 50%,transparent 7px,color-mix(in srgb,var(--de-accent) 8%,var(--de-paper)) 8px) right/12px 100% no-repeat,
  color-mix(in srgb,var(--de-accent) 6%,transparent)}
.de-frame-inner{position:relative;z-index:1}
.de-frame-kicker{margin:0 0 .4rem;letter-spacing:.22em;text-transform:uppercase;font-size:.65rem;opacity:.75;position:relative}
.de-frame-title{font-family:${display};font-weight:400;font-size:clamp(1.6rem,5vw,2.4rem);margin:0;position:relative}
.de-greca{display:block;margin:1.35rem auto;max-width:16rem;height:1.25rem;position:relative}
.de-greca--line{height:1px;background:linear-gradient(90deg,transparent,var(--de-accent),transparent);max-width:12rem}
.de-greca--line::before{content:"";position:absolute;left:50%;top:50%;width:.5rem;height:.5rem;transform:translate(-50%,-50%) rotate(45deg);background:var(--de-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--de-paper) 90%,transparent)}
.de-greca--flourish{height:1.6rem;background:
  radial-gradient(circle at 50% 50%,var(--de-accent) 0 2px,transparent 2.5px) 50% 50%/1.6rem .7rem no-repeat,
  linear-gradient(90deg,transparent 6%,var(--de-accent) 28%,var(--de-accent) 72%,transparent 94%) 50% 50%/100% 1.5px no-repeat}
.de-greca--lace{height:.9rem;border-top:1px solid color-mix(in srgb,var(--de-accent) 55%,transparent);border-bottom:1px solid color-mix(in srgb,var(--de-accent) 55%,transparent);background:repeating-linear-gradient(90deg,var(--de-accent) 0 2px,transparent 2px 7px);opacity:.6}
.de-greca--dots{height:.55rem;background:radial-gradient(circle,var(--de-accent) 0 1.6px,transparent 1.8px) 0 50%/1rem .55rem repeat-x;opacity:.85;max-width:14rem}
.de-greca--wave{height:1.1rem;background:none;border:0}
.de-greca--wave::before{content:"";position:absolute;inset:0;background:
  radial-gradient(circle at 12% 60%,transparent 55%,var(--de-accent) 56% 62%,transparent 63%) 0 0/2rem 100% repeat-x;opacity:.7}
.de-greca--leaves{height:1.4rem;background:
  radial-gradient(ellipse at 50% 50%,var(--de-accent) 0 1.5px,transparent 2px),
  radial-gradient(ellipse 8px 4px at 35% 50%,color-mix(in srgb,var(--de-accent) 70%,#8fbc8f) 0 45%,transparent 50%),
  radial-gradient(ellipse 8px 4px at 65% 50%,color-mix(in srgb,var(--de-accent) 70%,#8fbc8f) 0 45%,transparent 50%),
  linear-gradient(90deg,transparent 18%,var(--de-accent) 40%,var(--de-accent) 60%,transparent 82%) 50% 50%/100% 1px no-repeat}
.de-greca--double{height:.65rem;border-top:1.5px solid color-mix(in srgb,var(--de-accent) 70%,transparent);border-bottom:1.5px solid color-mix(in srgb,var(--de-accent) 70%,transparent);max-width:13rem;opacity:.8}
.de-photo-frame{position:relative;margin:1rem auto;max-width:min(72vw,16rem);display:block}
.de-photo-frame-img{width:100%;height:100%;object-fit:cover;display:block;background:
  linear-gradient(180deg,#7ec8e8 0 42%,#9fd4a3 42% 58%,#6db37a 58% 100%)}
.de-photo-frame--rounded{width:min(70vw,14rem);aspect-ratio:3/4;border-radius:1.25rem;overflow:hidden;box-shadow:0 14px 32px rgba(0,0,0,.18);border:2px solid color-mix(in srgb,var(--de-accent) 45%,transparent)}
.de-photo-frame--hex{width:min(62vw,13rem);aspect-ratio:1;clip-path:polygon(25% 6%,75% 6%,100% 50%,75% 94%,25% 94%,0 50%);filter:drop-shadow(0 12px 22px rgba(0,0,0,.2))}
.de-photo-frame--hex .de-photo-frame-img{clip-path:inherit}
.de-photo-frame--polaroid{width:min(64vw,13.5rem);padding:.55rem .55rem 2rem;background:#fff;box-shadow:0 12px 28px rgba(0,0,0,.2);transform:rotate(-2deg)}
.de-photo-frame--polaroid .de-photo-frame-img{aspect-ratio:1;border-radius:2px}
.de-photo-frame--film{width:min(58vw,12rem);padding:.55rem .7rem;background:#1a1a1a;box-shadow:0 14px 30px rgba(0,0,0,.35)}
.de-photo-frame--film::before,.de-photo-frame--film::after{content:"";position:absolute;top:.35rem;bottom:.35rem;width:.42rem;background:repeating-linear-gradient(#1a1a1a 0 6px,#f5f5f5 6px 11px);opacity:.9}
.de-photo-frame--film::before{left:.18rem}
.de-photo-frame--film::after{right:.18rem}
.de-photo-frame--film .de-photo-frame-img{aspect-ratio:3/4;border-radius:2px}
.de-photo-frame--phone{width:min(42vw,9.5rem);padding:.55rem .4rem 1rem;background:#111;border-radius:1.35rem;box-shadow:0 16px 36px rgba(0,0,0,.35),inset 0 0 0 1px rgba(255,255,255,.12)}
.de-photo-frame--phone::before{content:"";position:absolute;left:50%;top:.28rem;transform:translateX(-50%);width:2rem;height:.28rem;border-radius:999px;background:#2a2a2a}
.de-photo-frame--phone .de-photo-frame-img{aspect-ratio:9/16;border-radius:.85rem}
.de-photo-frame--blob{width:min(68vw,14rem);aspect-ratio:1;border-radius:58% 42% 43% 57%/52% 38% 62% 48%;overflow:hidden;box-shadow:0 14px 34px rgba(0,0,0,.2);transform:rotate(-4deg)}
.de-date{text-align:center;margin:1.25rem auto;color:var(--de-kit-fg,inherit)}
.de-date-day,.de-date-side,.de-date-meta,.de-date strong{color:inherit}
.de-date--elegant{display:flex;align-items:center;justify-content:center;gap:1rem}
.de-date--elegant .de-date-day{font-family:${display};font-size:3rem;line-height:1;font-weight:400}
.de-date-meta{display:flex;flex-direction:column;align-items:flex-start;gap:.15rem;font-size:.7rem;letter-spacing:.14em;text-transform:uppercase}
.de-date--pill{display:inline-flex;align-items:center;gap:.65rem;padding:.55rem 1.1rem;border-radius:999px;border:1px solid var(--de-kit-accent,var(--de-accent));font-size:.75rem;letter-spacing:.1em;text-transform:uppercase}
.de-date--pill strong{font-family:${display};font-size:1.35rem;font-weight:400;letter-spacing:0;text-transform:none}
.de-date--stack{display:flex;flex-direction:column;align-items:center;gap:.2rem;letter-spacing:.16em;text-transform:uppercase;font-size:.7rem}
.de-date--stack strong{font-family:${display};font-size:2.75rem;font-weight:400;letter-spacing:0;text-transform:none;line-height:1}
.de-date--board{display:flex;align-items:center;justify-content:center;gap:1rem;margin:1.25rem auto;padding:1rem 1.25rem;max-width:18rem;background:var(--de-kit-bg,var(--de-bg));color:var(--de-kit-fg,var(--de-paper));border-radius:12px;box-shadow:0 10px 28px rgba(0,0,0,.18)}
.de-date-board-day{font-family:${display};font-size:3.2rem;line-height:1;font-weight:400}
.de-date-board-meta{display:flex;flex-direction:column;align-items:flex-start;gap:.15rem;font-size:.72rem;letter-spacing:.14em;text-transform:uppercase}
.de-date-board-time{font-family:${display};font-size:1.1rem;letter-spacing:.06em;text-transform:none}
.de-date--strip{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.55rem;margin:0 auto 1.25rem;padding:.65rem 1rem;background:var(--de-kit-bg,var(--de-ink));color:var(--de-kit-fg,var(--de-paper));font-size:.72rem;letter-spacing:.16em;text-transform:uppercase}
.de-date--strip strong{font-family:${display};font-size:1.35rem;letter-spacing:.08em;font-weight:400}
.de-invite--comic{padding:0;background:#c41e3a;color:#111;overflow:hidden}
.de-invite--comic .names{font-family:Impact,"Arial Black",sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#fff;text-shadow:3px 3px 0 #111}
.de-container{display:flex;flex-direction:column;align-items:center;gap:.75rem;width:100%;box-sizing:border-box;position:relative}
.de-container--plain{padding:1.25rem 1rem;text-align:center}
.de-container--photo{padding:1.75rem 1.15rem 2rem;text-align:center;min-height:10rem;color:inherit}
.de-container--photo.de-container--tone-yellow{color:#c41e3a}
.de-container--photo.de-container--tone-red{color:#fff}
.de-container--photo.de-container--tone-blue{color:#111}
.de-invite--comic .de-comic-band{position:relative;padding:1.75rem 1.15rem 2rem;text-align:center}
.de-invite--comic .de-comic-band--blue{background:
  repeating-conic-gradient(from 0deg at 50% 50%,#1d6bff 0 9deg,#2a78ff 9deg 18deg);color:#111}
.de-invite--comic .de-comic-band--red{background:
  radial-gradient(circle at 10% 90%,rgba(0,0,0,.35) 0 22%,transparent 23%),
  radial-gradient(circle at 90% 88%,rgba(0,0,0,.3) 0 20%,transparent 21%),
  #c41e3a;color:#fff;padding:2rem 1.15rem 2.4rem}
.de-invite--comic .de-comic-band--yellow{background:
  repeating-conic-gradient(from 0deg at 50% 50%,#ffd24a 0 10deg,#ffb020 10deg 20deg);color:#c41e3a;padding:2rem 1.15rem 2.5rem}
.de-invite--comic .de-comic-bubble{display:inline-block;max-width:18rem;margin:0 auto;padding:1rem 1.15rem;background:#ffe14a;color:#111;font-family:Impact,"Arial Black",sans-serif;font-size:clamp(.95rem,4.2vw,1.15rem);letter-spacing:.04em;text-transform:uppercase;line-height:1.25;clip-path:polygon(4% 0,96% 0,100% 10%,100% 88%,92% 100%,8% 100%,0 88%,0 10%);box-shadow:7px 9px 0 rgba(0,0,0,.45);border:3px solid #111}
.de-invite--comic .de-map-card{background:#fff;color:#111;border-radius:18px;padding:1.35rem 1.1rem 1.5rem;max-width:18rem;margin:0 auto;box-shadow:0 10px 0 rgba(0,0,0,.35)}
.de-invite--comic .de-map-title{font-family:Impact,"Arial Black",sans-serif;font-size:1.55rem;letter-spacing:.04em;text-transform:uppercase;margin:0 0 .35rem;color:#111}
.de-invite--comic .de-map-place{margin:0 0 1rem;font-size:.95rem;letter-spacing:.06em;text-transform:uppercase}
.de-invite--comic .de-map{display:inline-block;margin-top:0;padding:.7rem 1.2rem;border-radius:6px;background:#1d6bff;color:#111;border:3px solid #111;font-family:Impact,"Arial Black",sans-serif;font-size:.9rem;letter-spacing:.06em;box-shadow:4px 4px 0 #111}
.de-invite--comic .de-comic-gift-title{margin:0 0 .65rem;font-family:Impact,"Arial Black",sans-serif;font-size:clamp(1.4rem,6vw,1.9rem);font-style:italic;color:#c41e3a;-webkit-text-stroke:1px #fff;text-shadow:2px 2px 0 #fff}
.de-invite--comic .de-comic-gift-body{margin:0 auto;max-width:18rem;font-family:Impact,"Arial Black",sans-serif;font-size:.95rem;letter-spacing:.05em;text-transform:uppercase;color:#111;line-height:1.3}
.de-invite--comic .de-kit.de-countdown{margin:0;padding:2rem 1rem 1.5rem;background:transparent;color:#ffe14a}
.de-invite--comic .de-countdown-title{font-family:Impact,"Arial Black",sans-serif;font-size:clamp(1.2rem,5.5vw,1.7rem);letter-spacing:.04em;color:#1d6bff;-webkit-text-stroke:2px #fff;text-shadow:2px 2px 0 #111;margin:0 0 1.1rem}
.de-invite--comic .de-countdown-cell strong{font-family:Impact,"Arial Black",sans-serif;font-size:clamp(1.6rem,7vw,2.2rem);color:#ffe14a;text-shadow:2px 2px 0 #111}
.de-invite--comic .de-countdown-cell span{color:#ffe14a;opacity:1;font-weight:700}
.de-invite--comic .de-comic-cta{margin:0;padding:0 1.15rem 1rem;font-family:Impact,"Arial Black",sans-serif;font-size:clamp(1.05rem,4.8vw,1.35rem);letter-spacing:.03em;text-transform:uppercase;color:#1d6bff;-webkit-text-stroke:1.5px #fff;text-shadow:2px 2px 0 #111;text-align:center}
.de-invite--comic .de-rsvp{display:inline-block;margin:0 0 2rem;padding:.95rem 1.4rem;border-radius:8px;background:#1d6bff;color:#fff;border:4px solid #111;font-family:Impact,"Arial Black",sans-serif;font-size:1rem;letter-spacing:.06em;box-shadow:5px 5px 0 #111;text-decoration:none}
.de-invite--comic .de-section{max-width:none;margin:0}
.de-invite--framed{background:var(--de-bg);color:var(--de-paper);padding:2rem 1rem 3.5rem}
.de-invite--framed .de-invite-card,.de-invite--framed .de-date--board{background:var(--de-paper);color:var(--de-ink);border-radius:14px;padding:1.75rem 1.15rem;margin:0 auto 1.25rem;max-width:26rem;box-shadow:0 16px 40px rgba(0,0,0,.28)}
.de-invite--framed .names,.de-invite--framed .lead{color:var(--de-paper)}
.de-invite--pastel{background:linear-gradient(180deg,color-mix(in srgb,var(--de-accent) 18%,var(--de-paper)),var(--de-paper))}
.de-invite--pastel .names{color:var(--de-accent)}
.de-invite--festive{background:var(--de-paper)}
.de-invite--festive .de-section{border:1px solid color-mix(in srgb,var(--de-accent) 35%,transparent);border-radius:10px;padding:1rem}
.de-invite--glam{background:var(--de-paper)}
.de-invite--glam .names{font-size:clamp(2.4rem,8vw,3.4rem)}
.de-invite--glam .de-kit.de-countdown{background:#111;color:var(--de-accent)}
.de-invite--kids{background:#ff8fb8;color:#5b2145;padding:1.75rem 1.1rem 3.5rem;text-align:center}
.de-invite--kids .de-kids-script{margin:.35rem auto .15rem;font-family:"Great Vibes",cursive;font-size:clamp(1.8rem,7vw,2.5rem);color:#fff;-webkit-text-stroke:1.25px #ff4f9a;paint-order:stroke fill;text-shadow:0 3px 0 #ff4f9a}
.de-invite--kids .de-kids-bubble{margin:.2rem auto .55rem;font-family:Impact,"Arial Rounded MT Bold","Arial Black",sans-serif;font-size:clamp(1.8rem,8vw,2.6rem);letter-spacing:.04em;text-transform:uppercase;color:#ff6aa8;-webkit-text-stroke:3px #fff;paint-order:stroke fill;text-shadow:0 3px 0 rgba(255,255,255,.9)}
.de-invite--kids .de-kids-body{margin:.35rem auto 1rem;max-width:18rem;font-size:.95rem;line-height:1.45;color:#5b2145}
.de-invite--kids .de-kids-cta{margin:1rem auto .75rem;max-width:18rem;font-family:Impact,"Arial Rounded MT Bold","Arial Black",sans-serif;font-size:clamp(1.05rem,4.8vw,1.35rem);letter-spacing:.03em;text-transform:uppercase;color:#fff;-webkit-text-stroke:2px #ff4f9a;paint-order:stroke fill;line-height:1.25}
.de-invite--kids .de-kids-map{margin:0 auto 1rem}
.de-invite--kids .de-map-place{margin:0 0 .75rem;font-size:.95rem;color:#5b2145}
.de-invite--kids .de-map{background:#4fb3ff;color:#fff;border-radius:999px;padding:.75rem 1.4rem;font-weight:700;letter-spacing:.04em;box-shadow:0 4px 0 #1d6bff}
.de-invite--kids .de-kids-store{display:inline-flex;align-items:center;justify-content:center;min-width:12rem;padding:.85rem 1.6rem;margin:.5rem auto 0;border-radius:999px;background:#fff;color:#ff4f9a;font-family:Impact,"Arial Rounded MT Bold",sans-serif;font-size:1.25rem;text-decoration:none;box-shadow:0 6px 0 rgba(157,23,77,.2)}
.de-invite--kids .de-kids-store-hint{margin:.45rem 0 0;font-size:.65rem;letter-spacing:.16em;text-transform:uppercase;color:#5b2145;opacity:.85}
.de-invite--kids .de-rsvp{background:#4fb3ff;color:#fff;border-radius:1.25rem;padding:1rem 1.6rem;font-family:Impact,"Arial Rounded MT Bold",sans-serif;font-size:1.15rem;letter-spacing:.04em;text-transform:none;box-shadow:0 5px 0 #1d6bff;margin-top:1rem}
.de-invite--kids .de-section{margin:0 auto .5rem}
.de-invite--kids .de-scene-art{margin:1rem auto}
.de-invite--corporate{background:var(--de-paper)}
.de-invite--corporate .lead{color:var(--de-accent)}
.de-invite--bwStory{background:#111;color:#f5f5f5}
.de-invite--bwStory .names{color:#fff;font-family:"Great Vibes",cursive}
.de-invite--bwStory .de-section h3{color:var(--de-accent)}
.de-invite--bwStory .de-map,.de-invite--bwStory .de-rsvp{background:var(--de-accent);color:#111}
.de-invite--bwStory .de-kit.de-countdown,.de-invite--bwStory .de-kit.de-gallery{background:#1a1a1a;color:var(--de-accent)}
.de-section,.de-section h3,.de-schedule,.de-padrinos{color:inherit}
[data-de-block="schedule"],[data-de-block="padrinos"],[data-de-block="dress"],[data-de-block="gift"]{color:var(--de-kit-fg,inherit)}
/* Player chrome lives in INVITE_AUDIO_PLAYER_CSS (runtime inject). */
.de-screen{background-clip:padding-box}
[data-de-block-id].de-selected{outline:2px solid var(--de-accent);outline-offset:4px;border-radius:4px}
[data-de-nav]{cursor:pointer}
${NUPS_BLOCK_CSS}
`.trim();
}

/** Compile InviteDocument into persisted public snapshot. */
export function compileInviteDocument(doc: InviteDocument): CompileInviteResult {
  const values = doc.variables.values;
  const cover = doc.screens.find((s) => s.role === "cover");
  const contentScreens = doc.screens.filter((s) => s.role === "content");
  const contentBlocks = contentScreens.flatMap((s) => s.blocks);
  const firstContent = contentScreens[0];
  const contentScreen: InviteScreen = {
    id: firstContent?.id ?? "invite",
    role: "content",
    blocks: contentBlocks,
    settings: firstContent?.settings,
  };

  const config = deriveConfig(doc);
  // Escape `<` so a value like `</script>` cannot break the CONFIG <script> block
  // (blank body → near-black --de-bg → “pantalla negra”).
  const configLit = JSON.stringify(config, null, 2)
    .replace(/</g, "\\u003c")
    .split("\n")
    .map((line, i) => (i === 0 ? line : `  ${line}`))
    .join("\n");

  const coverTx = cover?.settings?.transition;
  const dur = coverTx?.durationMs ?? doc.transition.durationMs ?? 800;
  const confetti = (coverTx?.confettiOnOpen ?? doc.transition.confettiOnOpen) ? "true" : "false";
  // Prefer per-screen transition (incl. `none`) — do not fall back when user picked none.
  const txType = coverTx?.type ?? doc.transition.type;
  const titleFallback = doc.meta.title || str(values, "title", "Invitación");

  const coverHtml = cover ? renderScreen(cover, values) : "";
  const inviteHtml = renderScreen(contentScreen, values);

  let html = `<!-- invite-document v1 -->
<script>
const CONFIG = ${configLit};
</script>
<section class="de-wedding" data-de-block="scenes" data-de-duration="${dur}" data-de-confetti-on-open="${confetti}" data-de-category="${esc(doc.kind)}" data-de-theme="${esc(doc.theme.id)}" data-de-transition="${esc(txType)}">
  ${coverHtml}
  ${inviteHtml}
</section>`.trim();

  const slots = metaSlotsForCompile(doc.meta);
  if (!slots.title) slots.title = titleFallback;
  html = applyInviteMeta(
    html,
    Object.entries(slots).map(([key, value]) => ({ key, value })),
  );
  html = ensureInviteMeta(html, {
    title: titleFallback,
    description: doc.meta.description || undefined,
    imageUrl: doc.meta.ogImage || undefined,
    themeColor: doc.meta.themeColor || undefined,
    siteName: slots["og:site_name"] || titleFallback,
  });

  return { html, css: compileCss(doc) };
}
