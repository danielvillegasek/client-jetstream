import { useEffect, useMemo, useRef, useState } from "react";

import { inviteSrcDoc, templateCoverSrc } from "@/lib/invite-preview";
import { cn } from "@/lib/utils";

const PHONE_W = 390;
const PHONE_H = 844;

type InviteHtmlPreviewProps = {
  html?: string | null;
  css?: string | null;
  thumbnailMediaPid?: string | null;
  document?: unknown;
  updatedAt?: string;
  title?: string;
  className?: string;
  /**
   * Legacy fixed scale. Prefer omit — preview now cover-fits the container.
   * Kept so existing call sites keep compiling; ignored when container has size.
   */
  scale?: number;
  /** `cover` fills the card (crops). `contain` letterboxes. */
  fit?: "cover" | "contain";
};

function titleGradient(title?: string): string {
  const s = title || "Plantilla";
  let hash = 0;
  for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  const hues = [340, 280, 210, 160, 30, 15];
  const h = hues[hash % hues.length];
  return `linear-gradient(155deg, hsl(${h} 32% 28%) 0%, hsl(${(h + 28) % 360} 40% 42%) 55%, hsl(${(h + 50) % 360} 35% 22%) 100%)`;
}

/** Phone-frame preview of invitation HTML, or cover image when available. */
export function InviteHtmlPreview({
  html,
  css,
  thumbnailMediaPid,
  document,
  updatedAt,
  title,
  className,
  scale: legacyScale = 0.28,
  fit = "cover",
}: InviteHtmlPreviewProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  const cover = templateCoverSrc({
    thumbnail_media_pid: thumbnailMediaPid,
    document,
    updated_at: updatedAt,
  });
  const srcDoc = useMemo(() => inviteSrcDoc(html || "", css || ""), [html, css]);

  useEffect(() => {
    const el = shellRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      setBox({ w: Math.max(0, r.width), h: Math.max(0, r.height) });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (cover) {
    return (
      <div
        ref={shellRef}
        className={cn("relative h-full w-full overflow-hidden bg-[var(--color-champagne)]", className)}
      >
        <img src={cover} alt={title || ""} className="h-full w-full object-cover" loading="lazy" />
      </div>
    );
  }

  if (!html?.trim()) {
    return (
      <div
        ref={shellRef}
        className={cn("flex h-full w-full items-center justify-center p-4 text-center", className)}
        style={{ background: titleGradient(title) }}
      >
        <span className="line-clamp-3 text-xs font-semibold tracking-wide text-white/90 drop-shadow">
          {title || "Sin vista previa"}
        </span>
      </div>
    );
  }

  const hasBox = box.w > 2 && box.h > 2;
  const scale = hasBox
    ? fit === "contain"
      ? Math.min(box.w / PHONE_W, box.h / PHONE_H)
      : Math.max(box.w / PHONE_W, box.h / PHONE_H)
    : legacyScale;
  const offsetX = hasBox ? (box.w - PHONE_W * scale) / 2 : 0;
  const offsetY = hasBox ? (box.h - PHONE_H * scale) / 2 : 0;

  return (
    <div
      ref={shellRef}
      className={cn("relative h-full w-full overflow-hidden bg-[#1a1228]", className)}
    >
      <iframe
        title={title || "Vista previa"}
        srcDoc={srcDoc}
        sandbox=""
        scrolling="no"
        className="pointer-events-none absolute top-0 left-0 border-0"
        style={{
          width: PHONE_W,
          height: PHONE_H,
          transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})`,
          transformOrigin: "top left",
        }}
      />
    </div>
  );
}
