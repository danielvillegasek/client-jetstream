/** Infer editable value kinds from key name + value via regex / heuristics. */

export type InviteVarKind =
  | "color"
  | "font"
  | "url"
  | "email"
  | "phone"
  | "number"
  | "boolean"
  | "datetime"
  | "size"
  | "text"
  | "longtext";

export const INVITE_VAR_KIND_LABEL: Record<InviteVarKind, string> = {
  color: "Color",
  font: "Fuente",
  url: "URL",
  email: "Email",
  phone: "Teléfono",
  number: "Número",
  boolean: "Sí / No",
  datetime: "Fecha",
  size: "Tamaño",
  text: "Texto",
  longtext: "Texto largo",
};

const HEX_COLOR = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/;
const RGB_COLOR =
  /^(rgba?|hsla?)\(\s*[\d.%]+\s*[,/\s]+[\d.%]+\s*[,/\s]+[\d.%]+(?:\s*[,/]\s*[\d.%]+)?\s*\)$/i;
const CSS_NAMED =
  /^(transparent|currentcolor|black|white|red|blue|green|navy|gold|silver|gray|grey|orange|purple|pink|brown|cyan|magenta|lime|teal|indigo|violet|coral|salmon|khaki|ivory|beige|azure|aliceblue|antiquewhite|aqua|aquamarine|blanchedalmond|blueviolet|burlywood|cadetblue|chartreuse|chocolate|cornflowerblue|cornsilk|crimson|darkblue|darkcyan|darkgoldenrod|darkgray|darkgreen|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategray|darkturquoise|darkviolet|deeppink|deepskyblue|dimgray|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|goldenrod|greenyellow|honeydew|hotpink|indianred|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgray|lightgreen|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategray|lightsteelblue|lightyellow|limegreen|linen|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|oldlace|olivedrab|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|plum|powderblue|rosybrown|royalblue|saddlebrown|sandybrown|seagreen|seashell|sienna|skyblue|slateblue|slategray|snow|springgreen|steelblue|tan|thistle|tomato|turquoise|wheat|whitesmoke|yellow|yellowgreen)$/i;

const URL_RE = /^(https?:\/\/|mailto:|tel:|\/|data:)/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d\s().-]{7,20}$/;
const BOOL_RE = /^(true|false|yes|no|si|sí|1|0)$/i;
const NUMBER_RE = /^-?\d+(\.\d+)?$/;
const SIZE_RE =
  /^-?\d+(\.\d+)?(px|rem|em|%|vh|vw|dvh|svh|ch|ex|pt|pc|cm|mm|in|fr)?$/i;
const DATETIME_RE =
  /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?([+-]\d{2}:\d{2}|Z)?)?$/;

const FONT_STACK =
  /^(["']?[A-Za-z][\w\s-]*["']?\s*,\s*)*(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-sans-serif|ui-serif|ui-monospace|ui-rounded|emoji|math|fangsong)\s*$/i;

const KEY_COLOR = /(color|colour|fill|stroke|bg|background|tint|accent)/i;
const KEY_FONT = /(font|typeface|family|typography)/i;
const KEY_URL = /(url|href|link|maps|src|image|photo|audio|video|og)/i;
const KEY_EMAIL = /(email|correo|mail)/i;
const KEY_PHONE = /(phone|tel|whatsapp|móvil|movil|celular)/i;
const KEY_SIZE =
  /(size|width|height|radius|padding|margin|gap|spacing|letter|line-height|weight)/i;
const KEY_DATE = /(date|time|iso|fecha|hora)/i;
const KEY_BOOL = /(enabled|active|has|is|flag|embedded|visible|open)/i;

/** Common web-safe / invite font stacks for quick pick. */
export const FONT_PRESETS: { label: string; value: string }[] = [
  { label: "System", value: "system-ui, sans-serif" },
  { label: "Georgia", value: "Georgia, serif" },
  { label: "Garamond", value: '"Cormorant Garamond", Georgia, serif' },
  { label: "Great Vibes", value: '"Great Vibes", cursive' },
  { label: "Homemade Apple", value: '"Homemade Apple", cursive' },
  { label: "Outfit", value: "Outfit, system-ui, sans-serif" },
  { label: "Serif clásico", value: "Georgia, 'Times New Roman', serif" },
  { label: "Sans moderno", value: "Inter, system-ui, sans-serif" },
];

/**
 * Detect value kind from variable key + current value.
 * Key hints win when value is ambiguous; value regex confirms.
 */
export function detectInviteVarKind(key: string, value: string): InviteVarKind {
  const v = value.trim();
  const k = key;

  if (BOOL_RE.test(v) || (KEY_BOOL.test(k) && (v === "" || BOOL_RE.test(v)))) {
    if (BOOL_RE.test(v) || KEY_BOOL.test(k)) {
      if (BOOL_RE.test(v) || v === "") return "boolean";
    }
  }

  if (HEX_COLOR.test(v) || RGB_COLOR.test(v) || CSS_NAMED.test(v)) return "color";
  if (KEY_COLOR.test(k) && (v === "" || HEX_COLOR.test(v) || RGB_COLOR.test(v) || CSS_NAMED.test(v) || /^#/.test(v))) {
    return "color";
  }

  if (FONT_STACK.test(v) || (KEY_FONT.test(k) && (v.includes(",") || /serif|sans|mono|cursive/i.test(v) || v === ""))) {
    return "font";
  }
  if (KEY_FONT.test(k)) return "font";

  if (EMAIL_RE.test(v) || KEY_EMAIL.test(k)) return "email";
  if ((PHONE_RE.test(v) && /\d{7,}/.test(v.replace(/\D/g, ""))) || KEY_PHONE.test(k)) {
    if (KEY_PHONE.test(k) || (PHONE_RE.test(v) && !URL_RE.test(v))) return "phone";
  }

  if (URL_RE.test(v) || KEY_URL.test(k)) {
    if (URL_RE.test(v) || KEY_URL.test(k)) return "url";
  }

  if (DATETIME_RE.test(v) || (KEY_DATE.test(k) && (DATETIME_RE.test(v) || v === ""))) {
    return "datetime";
  }

  if (KEY_SIZE.test(k) && (SIZE_RE.test(v) || v === "")) return "size";
  if (SIZE_RE.test(v) && /[a-z%]/i.test(v)) return "size";

  if (NUMBER_RE.test(v) && !DATETIME_RE.test(v)) return "number";

  if (v.length > 72 || v.includes("\n")) return "longtext";
  return "text";
}

/** Normalize free text into #rrggbb for `<input type="color">` when possible. */
export function toColorInputValue(raw: string): string {
  const v = raw.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(v)) return v;
  if (/^#[0-9A-Fa-f]{3}$/.test(v)) {
    const r = v[1]!;
    const g = v[2]!;
    const b = v[3]!;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return "#E8C872";
}

export function normalizeBoolean(raw: string): "true" | "false" {
  const v = raw.trim().toLowerCase();
  if (v === "true" || v === "1" || v === "yes" || v === "si" || v === "sí") return "true";
  return "false";
}

export type InviteMediaMime = "image/" | "audio/" | "video/";

/**
 * When a URL variable should open Media Library (og:image, icon, audio…).
 * Plain links (maps, og:url) return null.
 */
export function mediaMimeForVarKey(key: string): InviteMediaMime | null {
  const k = key.trim().toLowerCase();
  if (!k) return null;
  // Canonical page URL / maps — not a library asset.
  if (/(^|[.:_-])(url|maps|href|link|canonical)($|[.:_-])/i.test(k) && !/(image|icon|photo|audio|video)/i.test(k)) {
    return null;
  }
  if (/(audio|sound|music|track|song|mp3)/i.test(k)) return "audio/";
  if (/(video|mp4|webm)/i.test(k)) return "video/";
  if (
    /(image|photo|icon|favicon|thumb|poster|cover|hero|gallery|og:image|twitter:image)/i.test(k)
  ) {
    return "image/";
  }
  return null;
}

/** Best-effort media pid from a stored `/media/{pid}/…` or absolute media URL. */
export function mediaPidFromUrl(value: string): string | null {
  const m = value.trim().match(/\/media\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:\/|$|\?)/i);
  return m?.[1] ?? null;
}
