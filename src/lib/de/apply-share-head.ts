import {
  INVITE_META_SLOTS,
  ensureInviteMeta,
  metaTagsHtml,
  readMetaValue,
  type InviteMetaDefaults,
} from "@/lib/de/invite-meta";

/** Head snippet for iframe / SPA inject from invite HTML + defaults. */
export function inviteHeadExtra(html: string, defaults: InviteMetaDefaults = {}): string {
  const tags = metaTagsHtml(html, defaults);
  // Drop duplicate <title> — host document already sets one.
  return tags
    .split("\n")
    .filter((line) => !/^\s*<title[\s>]/i.test(line))
    .join("\n");
}

const ATTR = "data-de-share-meta";

/**
 * Mirror invite OG / Twitter / icons onto the parent SPA document so share
 * scrapers that execute JS (and browser tab chrome) see the event identity.
 * WhatsApp still needs the server-injected HTML on `/e/:slug`.
 */
export function applyShareHeadToDocument(
  html: string,
  defaults: InviteMetaDefaults = {},
): () => void {
  if (typeof document === "undefined") return () => {};

  const ensured = ensureInviteMeta(html, defaults);
  const titleSlot = INVITE_META_SLOTS.find((s) => s.key === "title");
  const prevTitle = document.title;
  if (titleSlot) {
    const t = readMetaValue(ensured, titleSlot);
    if (t) document.title = t;
  }

  const previous: Element[] = [];
  for (const slot of INVITE_META_SLOTS) {
    if (slot.kind === "title") continue;
    const value = readMetaValue(ensured, slot);
    if (!value && slot.isUrl) continue;

    let el: HTMLElement | null = null;
    if (slot.kind === "link") {
      el = document.createElement("link");
      el.setAttribute("rel", slot.attr);
      if (slot.attr === "icon") el.setAttribute("type", "image/png");
      el.setAttribute("href", value);
    } else {
      el = document.createElement("meta");
      el.setAttribute(slot.kind === "property" ? "property" : "name", slot.attr);
      el.setAttribute("content", value);
    }
    el.setAttribute(ATTR, "1");
    document.head.appendChild(el);
    previous.push(el);
  }

  return () => {
    document.title = prevTitle;
    for (const el of previous) el.remove();
  };
}
