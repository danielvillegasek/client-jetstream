/**
 * Identity / Open Graph / Twitter / icons for WhatsApp & link previews.
 * Stored in the invite HTML `<head>` (or injected when the snapshot is body-only).
 */

export type InviteMetaKind = "title" | "name" | "property" | "link";

export type InviteMetaSlot = {
  /** Stable variable key, e.g. `og:title`, `description`, `icon`. */
  key: string;
  kind: InviteMetaKind;
  /** HTML attr for meta name= | property= | link rel= */
  attr: string;
  label: string;
  /** Prefer absolute https URL (WhatsApp). */
  isUrl?: boolean;
};

/** Canonical slots for site identity + share cards. */
export const INVITE_META_SLOTS: InviteMetaSlot[] = [
  { key: "title", kind: "title", attr: "title", label: "Título pestaña" },
  { key: "description", kind: "name", attr: "description", label: "Descripción" },
  { key: "theme-color", kind: "name", attr: "theme-color", label: "Color tema" },
  { key: "author", kind: "name", attr: "author", label: "Autor" },
  { key: "og:type", kind: "property", attr: "og:type", label: "OG · tipo" },
  { key: "og:locale", kind: "property", attr: "og:locale", label: "OG · locale" },
  { key: "og:site_name", kind: "property", attr: "og:site_name", label: "OG · nombre sitio" },
  { key: "og:title", kind: "property", attr: "og:title", label: "OG · título (WhatsApp)" },
  {
    key: "og:description",
    kind: "property",
    attr: "og:description",
    label: "OG · descripción",
  },
  { key: "og:image", kind: "property", attr: "og:image", label: "OG · imagen (miniatura)", isUrl: true },
  {
    key: "og:image:alt",
    kind: "property",
    attr: "og:image:alt",
    label: "OG · alt imagen",
  },
  { key: "og:url", kind: "property", attr: "og:url", label: "OG · URL canónica", isUrl: true },
  { key: "twitter:card", kind: "name", attr: "twitter:card", label: "Twitter · card" },
  { key: "twitter:title", kind: "name", attr: "twitter:title", label: "Twitter · título" },
  {
    key: "twitter:description",
    kind: "name",
    attr: "twitter:description",
    label: "Twitter · descripción",
  },
  {
    key: "twitter:image",
    kind: "name",
    attr: "twitter:image",
    label: "Twitter · imagen",
    isUrl: true,
  },
  { key: "icon", kind: "link", attr: "icon", label: "Favicon", isUrl: true },
  {
    key: "apple-touch-icon",
    kind: "link",
    attr: "apple-touch-icon",
    label: "Apple touch icon",
    isUrl: true,
  },
];

export type InviteMetaDefaults = {
  siteName?: string;
  title?: string;
  description?: string;
  imageUrl?: string;
  pageUrl?: string;
  themeColor?: string;
  author?: string;
};

function escAttr(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

function isPlaceholder(value: string): boolean {
  return !value.trim() || /@@[A-Z0-9_]+@@/i.test(value) || value === "#";
}

/** Read current value for a slot from HTML. */
export function readMetaValue(html: string, slot: InviteMetaSlot): string {
  if (slot.kind === "title") {
    const m = html.match(/<title[^>]*>([^<]*)<\/title>/i);
    return m?.[1]?.trim() ?? "";
  }
  if (slot.kind === "link") {
    const re = new RegExp(
      `<link\\b[^>]*\\brel=["']${escapeRe(slot.attr)}["'][^>]*>`,
      "i",
    );
    const tag = html.match(re)?.[0] ?? "";
    return tag.match(/\bhref=["']([^"']*)["']/i)?.[1]?.trim() ?? "";
  }
  if (slot.kind === "property") {
    const re = new RegExp(
      `<meta\\b[^>]*\\bproperty=["']${escapeRe(slot.attr)}["'][^>]*>`,
      "i",
    );
    const tag = html.match(re)?.[0] ?? "";
    return tag.match(/\bcontent=["']([^"']*)["']/i)?.[1]?.trim() ?? "";
  }
  const re = new RegExp(
    `<meta\\b[^>]*\\bname=["']${escapeRe(slot.attr)}["'][^>]*>`,
    "i",
  );
  const tag = html.match(re)?.[0] ?? "";
  return tag.match(/\bcontent=["']([^"']*)["']/i)?.[1]?.trim() ?? "";
}

function escapeRe(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function defaultFor(slot: InviteMetaSlot, d: InviteMetaDefaults): string {
  const title = d.title?.trim() || d.siteName?.trim() || "Invitación";
  const desc =
    d.description?.trim() ||
    (d.siteName ? `Te invitamos a celebrar con ${d.siteName}.` : "Te invitamos a celebrar.");
  const image = d.imageUrl?.trim() || "";
  switch (slot.key) {
    case "title":
    case "og:title":
    case "twitter:title":
      return title;
    case "description":
    case "og:description":
    case "twitter:description":
      return desc;
    case "theme-color":
      return d.themeColor?.trim() || "#1A3328";
    case "author":
      return d.author?.trim() || d.siteName?.trim() || "";
    case "og:type":
      return "website";
    case "og:locale":
      return "es_MX";
    case "og:site_name":
      return d.siteName?.trim() || title;
    case "og:image":
    case "twitter:image":
    case "icon":
    case "apple-touch-icon":
      return image;
    case "og:image:alt":
      return title;
    case "og:url":
      return d.pageUrl?.trim() || "";
    case "twitter:card":
      return "summary_large_image";
    default:
      return "";
  }
}

function upsertTitle(html: string, value: string): string {
  if (/<title[^>]*>[\s\S]*?<\/title>/i.test(html)) {
    return html.replace(/<title[^>]*>[\s\S]*?<\/title>/i, `<title>${escAttr(value)}</title>`);
  }
  return injectInHead(html, `<title>${escAttr(value)}</title>`);
}

function upsertMeta(
  html: string,
  kind: "name" | "property",
  attr: string,
  content: string,
): string {
  const attrName = kind === "property" ? "property" : "name";
  const re = new RegExp(
    `<meta\\b[^>]*\\b${attrName}=["']${escapeRe(attr)}["'][^>]*>`,
    "i",
  );
  const tag = `<meta ${attrName}="${escAttr(attr)}" content="${escAttr(content)}" />`;
  if (re.test(html)) return html.replace(re, tag);
  return injectInHead(html, tag);
}

function upsertLink(html: string, rel: string, href: string): string {
  const re = new RegExp(`<link\\b[^>]*\\brel=["']${escapeRe(rel)}["'][^>]*>`, "i");
  const type = rel === "icon" ? ` type="image/png"` : "";
  const tag = `<link rel="${escAttr(rel)}"${type} href="${escAttr(href)}" />`;
  if (re.test(html)) return html.replace(re, tag);
  return injectInHead(html, tag);
}

/** Ensure a `<head>` exists (full doc or fragment) and append tags before `</head>`. */
export function injectInHead(html: string, snippet: string): string {
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, `  ${snippet}\n</head>`);
  }
  if (/<head\b[^>]*>/i.test(html)) {
    return html.replace(/<head\b[^>]*>/i, (open) => `${open}\n  ${snippet}`);
  }
  if (/<html\b[^>]*>/i.test(html)) {
    return html.replace(/<html\b[^>]*>/i, (open) => `${open}\n<head>\n  ${snippet}\n</head>`);
  }
  // Body-only snapshot: stash a head block before first content so apply/detect still work.
  // Append into the block — replacing the whole block wiped prior tags on each upsert.
  if (/<!--de-share-head-->/i.test(html)) {
    return html.replace(
      /<!--\/de-share-head-->/i,
      `  ${snippet}\n<!--/de-share-head-->`,
    );
  }
  return `<!--de-share-head-->\n${snippet}\n<!--/de-share-head-->\n${html}`;
}

/**
 * Fill missing / placeholder identity metas from event defaults.
 * Always returns HTML with the required slots present.
 */
export function ensureInviteMeta(html: string, defaults: InviteMetaDefaults): string {
  let next = html;
  for (const slot of INVITE_META_SLOTS) {
    const current = readMetaValue(next, slot);
    const fallback = defaultFor(slot, defaults);
    if (!isPlaceholder(current)) continue;
    if (!fallback && slot.isUrl) continue;
    if (slot.kind === "title") next = upsertTitle(next, fallback || "Invitación");
    else if (slot.kind === "link") {
      if (fallback) next = upsertLink(next, slot.attr, fallback);
    } else if (slot.kind === "property" || slot.kind === "name") {
      if (fallback || slot.key === "og:type" || slot.key === "twitter:card") {
        next = upsertMeta(next, slot.kind, slot.attr, fallback);
      }
    }
  }
  return next;
}

export type MetaVariableRow = {
  id: string;
  key: string;
  value: string;
  label: string;
  isUrl?: boolean;
};

/** Detect required share metas (ensuring defaults first). */
export function detectInviteMeta(
  html: string,
  defaults: InviteMetaDefaults = {},
): MetaVariableRow[] {
  const ensured = ensureInviteMeta(html, defaults);
  return INVITE_META_SLOTS.map((slot) => ({
    id: `meta:${slot.key}`,
    key: slot.key,
    value: readMetaValue(ensured, slot),
    label: slot.label,
    isUrl: slot.isUrl,
  }));
}

/** Write meta variable edits back into HTML. */
export function applyInviteMeta(
  html: string,
  edits: { key: string; value: string }[],
): string {
  let next = html;
  for (const edit of edits) {
    const slot = INVITE_META_SLOTS.find((s) => s.key === edit.key);
    if (!slot) continue;
    const value = edit.value.trim();
    if (slot.kind === "title") next = upsertTitle(next, value);
    else if (slot.kind === "link") next = upsertLink(next, slot.attr, value);
    else next = upsertMeta(next, slot.kind, slot.attr, value);
  }
  return next;
}

/** Tags to inject into a document `<head>` (SPA or iframe wrapper). */
export function metaTagsHtml(html: string, defaults: InviteMetaDefaults = {}): string {
  const ensured = ensureInviteMeta(html, defaults);
  return INVITE_META_SLOTS.map((slot) => {
    const value = readMetaValue(ensured, slot);
    if (!value && slot.isUrl) return "";
    if (slot.kind === "title") return `<title>${escAttr(value || "Invitación")}</title>`;
    if (slot.kind === "link") {
      if (!value) return "";
      const type = slot.attr === "icon" ? ` type="image/png"` : "";
      return `<link rel="${escAttr(slot.attr)}"${type} href="${escAttr(value)}" />`;
    }
    const attrName = slot.kind === "property" ? "property" : "name";
    return `<meta ${attrName}="${escAttr(slot.attr)}" content="${escAttr(value)}" />`;
  })
    .filter(Boolean)
    .join("\n");
}
