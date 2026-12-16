import {
  applyInviteMeta,
  detectInviteMeta,
  ensureInviteMeta,
  type InviteMetaDefaults,
} from "@/lib/de/invite-meta";
import {
  extractNairiConfig,
  replaceNairiConfig,
  setByPath,
  type NairiConfig,
} from "@/lib/de/nairi-config";

export type InviteVarSource = "config" | "css" | "meta";

export type InviteVariable = {
  id: string;
  source: InviteVarSource;
  /** Display key (CONFIG path, --css-var, or meta slot). */
  key: string;
  value: string;
};

const CSS_VAR_RE = /(--[A-Za-z0-9_-]+)\s*:\s*([^;]+);/g;
/** Skip bulky / panel-managed trees (gallery images, styles, playlist URLs). */
const SKIP_CONFIG_ROOT = new Set(["images", "styles", "audio", "effects"]);

function flattenLeaves(
  value: unknown,
  prefix: string,
  out: InviteVariable[],
): void {
  if (value == null) return;
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    out.push({
      id: `config:${prefix}`,
      source: "config",
      key: prefix,
      value: String(value),
    });
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, i) => flattenLeaves(item, `${prefix}.${i}`, out));
    return;
  }
  if (typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const next = prefix ? `${prefix}.${k}` : k;
      if (!prefix && SKIP_CONFIG_ROOT.has(k)) continue;
      flattenLeaves(v, next, out);
    }
  }
}

function collectCssVars(cssText: string, out: InviteVariable[], seen: Set<string>) {
  CSS_VAR_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = CSS_VAR_RE.exec(cssText))) {
    const key = m[1]!;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      id: `css:${key}`,
      source: "css",
      key,
      value: m[2]!.trim(),
    });
  }
}

function styleBlocks(html: string): string {
  const parts: string[] = [];
  const re = /<style[^>]*>([\s\S]*?)<\/style>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) parts.push(m[1] ?? "");
  return parts.join("\n");
}

/** Defaults for missing OG / identity tags (WhatsApp preview). */
export function metaDefaultsFromConfig(
  config: NairiConfig | null,
  pageUrl?: string,
): InviteMetaDefaults {
  const name = config?.honoreeName?.trim() || "";
  const titlePart = config?.title?.trim() || "";
  const title =
    name && titlePart ? `${titlePart} · ${name}` : name || titlePart || "Invitación";
  return {
    siteName: name || title,
    title,
    description: config?.welcome?.trim() || undefined,
    imageUrl: config?.images?.hero?.trim() || undefined,
    pageUrl: pageUrl?.trim() || undefined,
    author: name || undefined,
  };
}

export type DetectVariablesOpts = {
  /** Absolute public URL (`https://…/e/slug`) for og:url default. */
  pageUrl?: string;
};

/** Scan project HTML + CSS for CONFIG, CSS vars, and identity `<meta>` / icons. */
export function detectInviteVariables(
  html: string,
  css: string,
  opts: DetectVariablesOpts = {},
): InviteVariable[] {
  const out: InviteVariable[] = [];
  const config = extractNairiConfig(html);
  if (config) flattenLeaves(config, "", out);

  const seen = new Set<string>();
  collectCssVars(css || "", out, seen);
  collectCssVars(styleBlocks(html), out, seen);

  const defaults = metaDefaultsFromConfig(config, opts.pageUrl);
  for (const row of detectInviteMeta(html, defaults)) {
    out.push({
      id: row.id,
      source: "meta",
      key: row.key,
      value: row.value,
    });
  }

  out.sort((a, b) => {
    if (a.source !== b.source) {
      const order = { meta: 0, config: 1, css: 2 } as const;
      return order[a.source] - order[b.source];
    }
    return a.key.localeCompare(b.key);
  });
  return out;
}

function setDeep(config: NairiConfig, path: string, value: string): NairiConfig {
  return setByPath(config, path, value);
}

function replaceCssVar(cssText: string, varName: string, next: string): string {
  const escaped = varName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(${escaped}\\s*:\\s*)([^;]+)(;)`, "g");
  if (!cssText.match(re)) {
    return `${cssText.trim()}\n${varName}: ${next};`;
  }
  return cssText.replace(re, `$1${next}$3`);
}

function replaceCssVarInHtml(html: string, varName: string, next: string): string {
  return html.replace(/<style([^>]*)>([\s\S]*?)<\/style>/gi, (_all, attrs, body) => {
    return `<style${attrs}>${replaceCssVar(String(body), varName, next)}</style>`;
  });
}

export type ApplyVariablesResult = {
  html: string;
  css: string;
  config: NairiConfig | null;
};

export type ApplyVariablesOpts = {
  pageUrl?: string;
};

/** Write edited variable values back into html/css (CONFIG + CSS + meta). */
export function applyInviteVariables(
  html: string,
  css: string,
  edits: InviteVariable[],
  opts: ApplyVariablesOpts = {},
): ApplyVariablesResult {
  let nextHtml = html;
  let nextCss = css || "";
  let config = extractNairiConfig(html);

  const metaEdits: { key: string; value: string }[] = [];

  for (const row of edits) {
    if (row.source === "config" && config) {
      config = setDeep(config, row.key, row.value);
    } else if (row.source === "css") {
      nextCss = replaceCssVar(nextCss, row.key, row.value);
      nextHtml = replaceCssVarInHtml(nextHtml, row.key, row.value);
    } else if (row.source === "meta") {
      metaEdits.push({ key: row.key, value: row.value });
    }
  }

  if (config) nextHtml = replaceNairiConfig(nextHtml, config);
  if (metaEdits.length > 0) nextHtml = applyInviteMeta(nextHtml, metaEdits);

  // Always persist required identity tags (WhatsApp) even if user only edited CONFIG.
  nextHtml = ensureInviteMeta(nextHtml, metaDefaultsFromConfig(config, opts.pageUrl));

  return { html: nextHtml, css: nextCss, config };
}
