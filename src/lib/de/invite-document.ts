/**
 * InviteDocument v1 — JSON source of truth for digital invite studio.
 * Spec: docs/superpowers/specs/2026-11-22-invite-document-studio-design.md
 */

import type { InviteBlockAnimation } from "@/lib/de/invite-block-animations";
import type { DeVisualEffects } from "@/lib/invite-effects";
import type { DeElementStyle, NairiAudio } from "@/lib/de/nairi-config";
import type { DeFormField } from "@/lib/de/types";

export type { InviteBlockAnimation } from "@/lib/de/invite-block-animations";

export const INVITE_DOCUMENT_VERSION = 1 as const;

export type InviteVarFieldType =
  | "string"
  | "datetime"
  | "url"
  | "image"
  | "image_list"
  | "list"
  | "object";

export type InviteVarField = {
  key: string;
  path: string;
  type: InviteVarFieldType;
  label: string;
};

export type InviteBlockType =
  | "heading"
  | "text"
  | "image"
  | "button"
  | "countdown"
  | "gallery"
  | "schedule"
  | "padrinos"
  | "map"
  | "dress"
  | "gift"
  | "player"
  | "spacer"
  | "html"
  | "seal"
  | "dateBadge"
  | "calendar"
  /** Ornate framed text (oval / baroque / ticket). */
  | "frame"
  /** Decorative divider / greca / flourish. */
  | "greca"
  /** Styled date row (split / pill / elegant / stack / pipes). */
  | "date"
  /** Watercolor envelope graphic + wax seal (Lirio diseño-3 cover). */
  | "envelopeArt"
  /** "Mis" + "XV" with vertical rules (Lirio hero overlay). */
  | "xvMark"
  /** Giant age / years number (cumpleaños, aniversario). */
  | "ageMark"
  /** Two-line event title stack (MI / CUMPLEAÑOS, BABY / SHOWER). */
  | "eventMark"
  /** Circular character / themed photo (Hello Kitty, Spiderman…). */
  | "mascot"
  /** Soft oval portal CTA (aniversario “presiona para ingresar”). */
  | "portalOpen"
  /** Nestable section — holds child blocks (comic bands, cards, …). */
  | "container"
  /** Destination boarding pass (Nups Destino). */
  | "boardingPass"
  /** Oversized cover word or date (LOVE, 14 11 2026). */
  | "posterWord"
  /** Cover motif: candelabra, oil painting, or looping video. */
  | "heroMotif"
  /** Photo inside a stone hacienda arch. */
  | "stoneArch"
  /** Closed envelope with wax initials and addressee. */
  | "waxEnvelope"
  /** Save-the-date card that shares the invitation palette. */
  | "saveTheDate"
  /** In-page yes/no confirmation with events and a done state. */
  | "rsvpCard"
  /** Hotel, rate code, and transfers. */
  | "lodging"
  /** Multi-store gift list with status. */
  | "giftTable"
  /** Cash fund with goal and progress. */
  | "cashFund"
  /** Guest entry pass with table and QR. */
  | "guestPass"
  /** Dress code split for her, him, and colors. */
  | "dressSplit"
  /** Four-digit private invitation gate. */
  | "privateGate";

/** What happens when the guest taps this block (preview / public only). */
export type InviteBlockAction = {
  kind: "none" | "scene" | "url";
  /** Target screen id (`cover` / `invite` / custom). */
  scene?: string;
  url?: string;
};

export type InviteBlock = {
  id: string;
  type: InviteBlockType;
  bind?: string;
  props?: Record<string, unknown>;
  style?: DeElementStyle;
  visible?: boolean;
  /** Click navigation — editor never follows; preview/public does. */
  action?: InviteBlockAction;
  /** Animate.css enter/exit on this block (preview + public). */
  animation?: InviteBlockAnimation;
  /** Nested blocks — only meaningful for `type: "container"`. */
  children?: InviteBlock[];
};

/**
 * Cover composition — not a color theme. Seeds pick different layouts so
 * templates look structurally distinct (Lirio-style variety).
 */
export type InviteCoverLayout =
  | "envelope"
  | "heroOverlay"
  | "letterCard"
  | "archFloral"
  /** Pastel party cover — oversize eventMark + sobre (cumpleaños Lirio-1). */
  | "partySplash"
  /** Comic sunburst / halftone stage (Spiderman-style). */
  | "comicBurst"
  /** Giant age number as the hero (9 / 13 / 20 años). */
  | "ageSpotlight"
  /** Soft stacked card for baby shower. */
  | "softPastel"
  /** Circular photo portal (aniversario diseño-6). */
  | "yearsPortal"
  /** Festive banner band (posadas / empresarial). */
  | "festiveBanner";

export type InviteScreenTransition = {
  type: "envelope" | "fade" | "slide-up" | "none";
  durationMs: number;
  confettiOnOpen?: boolean;
};

export type InviteScreenAudio = {
  /** Play document playlist while this screen is visible. */
  enabled: boolean;
  /** 0–100 while on this screen. */
  volume?: number;
};

export type InviteScreenLeave = {
  /** Fade music out when leaving (ms). */
  fadeOutMs?: number;
  /** Volume (0–100) applied on the next screen after leave. */
  nextVolume?: number;
};

/** Per-screen backdrop (color and/or image). */
export type InviteScreenBackgroundSize = "cover" | "contain" | "auto";

export type InviteScreenBackground = {
  /** CSS color for the screen root (e.g. `#1A3328`). */
  color?: string;
  /** Absolute or site-relative image URL. */
  image?: string;
  /** Media library pid when picked from `/catalogs/media`. */
  mediaPid?: string;
  /** CSS `background-size` — default `cover`. */
  size?: InviteScreenBackgroundSize;
  /** CSS `background-position` — default `center`. */
  position?: string;
  /** CSS `background-repeat` — default `no-repeat`. */
  repeat?: "no-repeat" | "repeat" | "repeat-x" | "repeat-y";
};

/** Hero-overlay cover veil (Portada `heroOverlay` only). */
export type InviteScreenOverlayFade = "short" | "medium" | "tall";

export type InviteScreenOverlay = {
  /** Veil color — default `#000000`. */
  color?: string;
  /** Bottom opacity 0–100 — default `70` (matches legacy CSS). */
  strength?: number;
  /** How early the fade starts — default `medium`. */
  fade?: InviteScreenOverlayFade;
};

/** Visual recipe for Contenido (not Portada) — drives `.de-invite--*`. */
export type InviteContentMood =
  | "classic"
  | "comic"
  | "framed"
  | "pastel"
  | "festive"
  | "glam"
  | "kids"
  | "corporate"
  | "bwStory";

/** Per-screen studio settings (gear on Capas → Pantallas). */
export type InviteScreenSettings = {
  label?: string;
  transition?: InviteScreenTransition;
  audio?: InviteScreenAudio;
  onLeave?: InviteScreenLeave;
  background?: InviteScreenBackground;
  /** Soft veil over full-bleed cover photo (`layout: heroOverlay`). */
  overlay?: InviteScreenOverlay;
  /** Contenido composition mood (Lirio-style interior variety). */
  contentMood?: InviteContentMood;
};

export type InviteScreen = {
  id: string;
  role: "cover" | "content";
  /** Cover only — drives compile structure (full-bleed vs carta vs arco). */
  layout?: InviteCoverLayout;
  blocks: InviteBlock[];
  settings?: InviteScreenSettings;
};

export type InviteTransition = {
  type: "envelope" | "fade" | "slide-up";
  durationMs: number;
  confettiOnOpen: boolean;
};

export type InviteDocument = {
  version: typeof INVITE_DOCUMENT_VERSION;
  kind: string;
  theme: {
    id: string;
    tokens: {
      bg: string;
      paper: string;
      accent: string;
      ink: string;
      fontDisplay?: string;
      fontBody?: string;
    };
  };
  meta: {
    title: string;
    description: string;
    ogImage?: string;
    themeColor?: string;
    /** All identity / OG slots (`title`, `og:image`, …) — source of truth for compile. */
    slots?: Record<string, string>;
  };
  variables: {
    schema: InviteVarField[];
    values: Record<string, unknown>;
  };
  effects: DeVisualEffects;
  transition: InviteTransition;
  screens: InviteScreen[];
  audio?: NairiAudio;
  rsvp?: {
    mode: string;
    whatsapp?: { phone: string; message: string };
    formFields?: DeFormField[];
    confirmLabel?: string;
  };
  dirtyHtml?: boolean;
};

/** True when `raw` is an InviteDocument v1. */
export function isInviteDocumentV1(raw: unknown): raw is InviteDocument {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
  const o = raw as Record<string, unknown>;
  return o.version === 1 && Array.isArray(o.screens) && o.variables != null;
}

/** Parse unknown JSON into InviteDocument or null. */
export function parseInviteDocument(raw: unknown): InviteDocument | null {
  if (!isInviteDocumentV1(raw)) return null;
  return raw;
}

/** Flatten legacy meta fields + slots into one map for compile / Variables. */
export function metaSlotsForCompile(meta: InviteDocument["meta"]): Record<string, string> {
  const slots: Record<string, string> = { ...(meta.slots ?? {}) };
  if (meta.title?.trim()) slots.title = meta.title.trim();
  if (meta.description?.trim()) slots.description = meta.description.trim();
  if (meta.ogImage?.trim()) slots["og:image"] = meta.ogImage.trim();
  if (meta.themeColor?.trim()) slots["theme-color"] = meta.themeColor.trim();
  return slots;
}

/** Write Variables meta edits into `doc.meta` (slots + canonical fields). */
export function patchInviteDocMeta(
  doc: InviteDocument,
  edits: { key: string; value: string }[],
): InviteDocument {
  if (edits.length === 0) return doc;
  const slots = metaSlotsForCompile(doc.meta);
  for (const e of edits) {
    slots[e.key] = e.value;
  }
  return {
    ...doc,
    meta: {
      title: slots.title?.trim() || slots["og:title"]?.trim() || doc.meta.title,
      description:
        slots.description?.trim() ||
        slots["og:description"]?.trim() ||
        doc.meta.description,
      ogImage: slots["og:image"]?.trim() || slots["twitter:image"]?.trim() || undefined,
      themeColor: slots["theme-color"]?.trim() || undefined,
      slots,
    },
  };
}
