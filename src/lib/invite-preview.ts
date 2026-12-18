import { INVITE_AUDIO_PLAYER_CSS } from "@/lib/de/invite-audio-player";
import { INVITE_BLOCK_KIT_CSS } from "@/lib/de/invite-block-kit";

/** Build a standalone srcdoc for invitation HTML+CSS (phone-scale previews). */
export function inviteSrcDoc(html: string, css = ""): string {
  const body = html?.trim() || "<p style=\"opacity:.6;text-align:center;padding:2rem\">Sin diseño</p>";
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
  html,body{margin:0;padding:0;min-height:100%;}
  body{overflow:hidden;}
  ${INVITE_AUDIO_PLAYER_CSS}
  ${INVITE_BLOCK_KIT_CSS}
</style>
<!-- Font imports must precede all other rules in their stylesheet. -->
<style>
  ${css || ""}
</style>
</head>
<body>${body}</body>
</html>`;
}

export function mediaThumbUrl(pid: string, bust?: string): string {
  const base = `/media/${encodeURIComponent(pid)}?size=thumb`;
  return bust ? `${base}&v=${encodeURIComponent(bust)}` : base;
}

/** Prefer saved thumbnail, then document hero/og, else null (caller uses HTML preview). */
export function templateCoverSrc(row: {
  thumbnail_media_pid?: string | null;
  document?: unknown;
  updated_at?: string;
}): string | null {
  if (row.thumbnail_media_pid) {
    return mediaThumbUrl(row.thumbnail_media_pid, row.updated_at);
  }
  const doc = row.document;
  if (!doc || typeof doc !== "object") return null;
  const root = doc as Record<string, unknown>;
  const variables = root.variables;
  if (variables && typeof variables === "object") {
    const values = (variables as Record<string, unknown>).values;
    if (values && typeof values === "object") {
      const images = (values as Record<string, unknown>).images;
      if (images && typeof images === "object") {
        const hero = (images as Record<string, unknown>).hero;
        if (typeof hero === "string" && hero) return hero;
      }
    }
  }
  const meta = root.meta;
  if (meta && typeof meta === "object") {
    const og = (meta as Record<string, unknown>).ogImage;
    if (typeof og === "string" && og) return og;
  }
  return null;
}
