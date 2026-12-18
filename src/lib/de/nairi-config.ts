/** Editable invite content mirrored from Nairi `const CONFIG = {…}`. */

import type { DeVisualEffects } from "@/lib/invite-effects";
import { normalizeVisualEffects } from "@/lib/invite-effects";

export type NairiScheduleItem = { label: string; time: string };

/** Visual overrides applied at runtime onto buttons / texts. */
export type DeElementStyle = {
  color?: string;
  background?: string;
  opacity?: string;
  fontSize?: string;
  fontWeight?: string;
  fontFamily?: string;
  fontStyle?: string;
  textDecoration?: string;
  borderRadius?: string;
  padding?: string;
  /** Relative spacing to nudge block up/down without absolute px. */
  margin?: string;
  letterSpacing?: string;
  textAlign?: "left" | "center" | "right" | string;
  border?: string;
  boxShadow?: string;
  width?: string;
  maxWidth?: string;
  height?: string;
  transform?: string;
};

export type NairiAudioTrack = {
  title: string;
  /** Absolute URL, relative path, or data:audio… URI. */
  url: string;
  /** Media library pid when picked from `/catalogs/media`. */
  mediaPid?: string;
};

/** Visual tokens for `.player` (CSS variables). */
export type NairiAudioTheme = {
  background?: string;
  foreground?: string;
  accent?: string;
  radius?: string;
};

/** Playlist + playback prefs for the invite player (`.player` / `#audioEl`). */
export type NairiAudio = {
  tracks: NairiAudioTrack[];
  /** Start when the envelope opens (browsers may still require a gesture). */
  autoplay: boolean;
  /** Loop one track, or restart the playlist after the last song. */
  loop: boolean;
  theme?: NairiAudioTheme;
};
export type NairiConfig = {
  honoreeName: string;
  title: string;
  eventDateISO: string;
  dateLabel: { weekday: string; day: string; month: string };
  welcome: string;
  schedule: NairiScheduleItem[];
  padrinos: string[];
  dressCode: string;
  dressNote: string;
  giftNote: string;
  mapsUrl: string;
  whatsapp: { phone: string; message: string };
  images: {
    hero: string;
    gallery: string[];
    /** Circular character photo (cumpleaños / comic covers). */
    mascot?: string;
    floralCorner?: string;
    branchOrnament?: string;
    waxSeal?: string;
    envelopeClosed?: string;
    /** Scene / themed slots (sceneCake, sceneGift, …) — kept for data-bind-src. */
    [key: string]: string | string[] | undefined;
  };
  ui: Record<string, string>;
  /** Keys: confirm | location | countdown | … or data-bind path (honoreeName, ui.x). */
  styles?: Record<string, DeElementStyle>;
  /** Preferred over the bare `<audio src>` for multi-track + autoplay prefs. */
  audio?: NairiAudio;
  /** Legacy Nairi flag; kept in sync when tracks change. */
  hasEmbeddedAudio?: boolean;
  /** Particles / confetti / custom cursor (Visual Effects panel). */
  effects?: DeVisualEffects;
};

export type DeEditKind =
  | "confirm"
  | "text"
  | "countdown"
  | "gallery"
  | "schedule"
  | "padrinos"
  | "location"
  | "dress"
  | "gift"
  | "player"
  | "hero"
  | "date"
  | "eventMark"
  | "ageMark"
  | "xvMark"
  | "block";

export type DeEditPayload = {
  type: "de-block-edit";
  kind: DeEditKind;
  path?: string;
  label?: string;
  rect: { top: number; left: number; width: number; height: number; bottom: number; right: number };
};

/** Brace-balanced slice of `const CONFIG = {…}` (nested objects OK). */
export function extractConfigObjectLiteral(html: string): string | null {
  const head = html.match(/const\s+CONFIG\s*=\s*/);
  if (!head || head.index === undefined) return null;
  const braceStart = html.indexOf("{", head.index + head[0].length - 1);
  if (braceStart < 0) return null;
  let depth = 0;
  let inStr: '"' | "'" | "`" | null = null;
  let escape = false;
  for (let i = braceStart; i < html.length; i += 1) {
    const ch = html[i]!;
    if (inStr) {
      if (escape) {
        escape = false;
        continue;
      }
      if (ch === "\\") {
        escape = true;
        continue;
      }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      inStr = ch;
      continue;
    }
    if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return html.slice(braceStart, i + 1);
    }
  }
  return null;
}

/** Pull CONFIG object from stored HTML (Nairi / html-mode invites). */
export function extractNairiConfig(html: string): NairiConfig | null {
  const rawLit = extractConfigObjectLiteral(html);
  if (!rawLit) return null;
  try {
    const raw = rawLit.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    // eslint-disable-next-line no-new-func -- trusted project HTML from our import
    const value = new Function(`"use strict"; return (${raw});`)() as NairiConfig;
    if (!value || typeof value !== "object" || !value.honoreeName) return null;
    return value;
  } catch {
    return null;
  }
}

/** Replace CONFIG literal in HTML; keeps surrounding scripts intact. */
export function replaceNairiConfig(html: string, config: NairiConfig): string {
  const lit = extractConfigObjectLiteral(html);
  if (!lit) return html;
  const head = html.match(/const\s+CONFIG\s*=\s*/);
  if (!head || head.index === undefined) return html;
  const from = head.index;
  const litStart = html.indexOf(lit, from);
  if (litStart < 0) return html;
  let end = litStart + lit.length;
  if (html[end] === ";") end += 1;
  const body = serializeConfig(config);
  return `${html.slice(0, from)}const CONFIG = ${body};${html.slice(end)}`;
}

function serializeConfig(config: NairiConfig): string {
  return JSON.stringify(config, null, 2)
    .replace(/</g, "\\u003c")
    .split("\n")
    .map((line, i) => (i === 0 ? line : `    ${line}`))
    .join("\n");
}

export function getByPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc == null || typeof acc !== "object") return undefined;
    return (acc as Record<string, unknown>)[key];
  }, obj);
}

export function setByPath(obj: NairiConfig, path: string, value: string): NairiConfig {
  const clone = structuredClone(obj);
  const parts = path.split(".");
  let cur: Record<string, unknown> = clone as unknown as Record<string, unknown>;
  for (let i = 0; i < parts.length - 1; i += 1) {
    const key = parts[i]!;
    const next = cur[key];
    if (next == null || typeof next !== "object") {
      cur[key] = {};
    }
    cur = cur[key] as Record<string, unknown>;
  }
  cur[parts[parts.length - 1]!] = value;
  return clone;
}

export const EDIT_KIND_LABEL: Record<DeEditKind, string> = {
  confirm: "Confirmación",
  text: "Texto",
  countdown: "Contador",
  gallery: "Galería",
  schedule: "Agenda",
  padrinos: "Padrinos / brindis",
  location: "Ubicación",
  dress: "Vestimenta",
  gift: "Regalo",
  player: "Reproductor",
  hero: "Imagen con marco",
  date: "Fecha del evento",
  eventMark: "Título de evento",
  ageMark: "Edad / años",
  xvMark: "Marca XV",
  block: "Bloque",
};
const AUDIO_EL_SRC_RE =
  /(<audio\b[^>]*\bid=["']audioEl["'][^>]*\bsrc=["'])([^"']*)(["'])/i;
const AUDIO_EL_SRC_RE_ALT =
  /(<audio\b[^>]*\bsrc=["'])([^"']*)(["'][^>]*\bid=["']audioEl["'])/i;

/** Read `#audioEl` src from stored invite HTML (legacy single-track embeds). */
export function extractAudioElSrc(html: string): string {
  const m = html.match(AUDIO_EL_SRC_RE) || html.match(AUDIO_EL_SRC_RE_ALT);
  const src = m?.[2]?.trim() ?? "";
  if (!src || src.includes("@@EMBED")) return "";
  return src;
}

function escapeAttr(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
}

/** Toggle `has-playlist` on `.player` / `.de-player` roots (skip buttons CSS). */
function syncPlaylistClass(html: string, multi: boolean): string {
  return html.replace(/class=(["'])([^"']*)\1/gi, (all, q: string, classes: string) => {
    const list = classes.trim().split(/\s+/).filter(Boolean);
    if (!list.includes("player") && !list.includes("de-player")) return all;
    const next = list.filter((c) => c !== "has-playlist");
    if (multi) next.push("has-playlist");
    return `class=${q}${next.join(" ")}${q}`;
  });
}

/** Write first track URL onto `#audioEl`, sync loop, and flag playlist chrome. */
export function applyAudioToHtml(html: string, config: NairiConfig): string {
  const audio = config.audio;
  const tracks = (audio?.tracks ?? []).filter((t) => t.url.trim());
  const first = tracks[0]?.url.trim();
  if (!first) return syncPlaylistClass(html, false);

  let next = html;
  if (AUDIO_EL_SRC_RE.test(next)) {
    next = next.replace(AUDIO_EL_SRC_RE, `$1${escapeAttr(first)}$3`);
  } else if (AUDIO_EL_SRC_RE_ALT.test(next)) {
    next = next.replace(AUDIO_EL_SRC_RE_ALT, `$1${escapeAttr(first)}$3`);
  }

  const loopOne = Boolean(audio?.loop) && tracks.length <= 1;
  const needsCors = /^https?:/i.test(first);
  next = next.replace(/<audio\b([^>]*)>/i, (_all, attrs: string) => {
    let a = String(attrs);
    if (loopOne) {
      if (!/\bloop\b/i.test(a)) a += " loop";
    } else {
      a = a.replace(/\s*\bloop\b/gi, "");
    }
    if (needsCors) {
      if (!/\bcrossorigin\b/i.test(a)) a += ' crossorigin="anonymous"';
    } else {
      a = a.replace(/\s*crossorigin(=["'][^"']*["'])?/gi, "");
    }
    return `<audio${a}>`;
  });

  // Bake class into snapshot so ant/sig show even before runtime JS.
  return syncPlaylistClass(next, tracks.length > 1);
}

/** Seed `audio` from `#audioEl` when CONFIG still uses the legacy single src. */
export function ensureAudioConfig(config: NairiConfig, html: string): NairiConfig {
  if (config.audio?.tracks?.some((t) => t.url.trim())) {
    return {
      ...config,
      hasEmbeddedAudio: true,
      audio: {
        tracks: config.audio.tracks,
        autoplay: config.audio.autoplay ?? true,
        loop: config.audio.loop ?? true,
        theme: config.audio.theme,
      },
      effects: config.effects ? normalizeVisualEffects(config.effects) : defaultVisualEffectsLazy(),
    };
  }
  const src = extractAudioElSrc(html);
  const tracks: NairiAudioTrack[] = src
    ? [{ title: "Canción 1", url: src }]
    : (config.audio?.tracks ?? []);
  return {
    ...config,
    hasEmbeddedAudio: tracks.length > 0,
    audio: {
      tracks,
      autoplay: config.audio?.autoplay ?? true,
      loop: config.audio?.loop ?? true,
      theme: config.audio?.theme,
    },
    effects: config.effects ? normalizeVisualEffects(config.effects) : defaultVisualEffectsLazy(),
  };
}

function defaultVisualEffectsLazy(): DeVisualEffects {
  return normalizeVisualEffects(undefined);
}

/** Style map key for a hotspot (path for texts, kind otherwise). */
export function styleKeyFor(kind: DeEditKind, path?: string | null): string {
  if (kind === "text" && path) return path;
  return kind;
}

export function getElementStyle(
  config: NairiConfig | null,
  kind: DeEditKind,
  path?: string | null,
): DeElementStyle {
  if (!config?.styles) return {};
  return { ...(config.styles[styleKeyFor(kind, path)] ?? {}) };
}

export function setElementStyle(
  config: NairiConfig,
  kind: DeEditKind,
  path: string | null | undefined,
  style: DeElementStyle,
): NairiConfig {
  const key = styleKeyFor(kind, path);
  const cleaned = Object.fromEntries(
    Object.entries(style).filter(([, v]) => v != null && String(v).trim() !== ""),
  ) as DeElementStyle;
  const styles = { ...(config.styles ?? {}) };
  if (Object.keys(cleaned).length === 0) delete styles[key];
  else styles[key] = cleaned;
  return { ...config, styles };
}

/**
 * Inject styles, maps URL + audio prefs for public runtime
 * (`const CONFIG` is not on window).
 */
export function inviteOverlayBootstrap(config: NairiConfig | null): string {
  if (!config) return "";
  const tracks = (config.audio?.tracks ?? [])
    .map((t) => ({
      title: t.title || "",
      url: t.url.trim(),
      mediaPid: t.mediaPid || undefined,
    }))
    .filter((t) => t.url);
  const mediaOrigin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "";
  const effects = config.effects ? normalizeVisualEffects(config.effects) : null;
  const payload = {
    styles: config.styles ?? {},
    mapsUrl: config.mapsUrl ?? "",
    mediaOrigin,
    eventDateISO: config.eventDateISO ?? "",
    heroUrl: config.images?.hero ?? "",
    audio: {
      tracks,
      autoplay: config.audio?.autoplay ?? true,
      loop: config.audio?.loop ?? true,
      theme: config.audio?.theme ?? {},
    },
    effects,
  };
  if (
    Object.keys(payload.styles).length === 0 &&
    !payload.mapsUrl &&
    !payload.eventDateISO &&
    !payload.heroUrl &&
    tracks.length === 0 &&
    Object.keys(payload.audio.theme ?? {}).length === 0 &&
    !effects
  ) {
    return "";
  }
  const json = JSON.stringify(payload).replace(/</g, "\\u003c");
  return `<script>window.__DE_INVITE__=${json};</script>`;
}
