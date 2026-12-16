import { useMemo } from "react";

import { inviteSrcDoc, templateCoverSrc } from "@/lib/invite-preview";
import { cn } from "@/lib/utils";

type InviteHtmlPreviewProps = {
  html?: string | null;
  css?: string | null;
  thumbnailMediaPid?: string | null;
  document?: unknown;
  updatedAt?: string;
  title?: string;
  className?: string;
  /** Scale factor for card thumbs (iframe is larger; CSS transform shrinks it). */
  scale?: number;
};

/** Phone-frame preview of invitation HTML, or cover image when available. */
export function InviteHtmlPreview({
  html,
  css,
  thumbnailMediaPid,
  document,
  updatedAt,
  title,
  className,
  scale = 0.28,
}: InviteHtmlPreviewProps) {
  const cover = templateCoverSrc({
    thumbnail_media_pid: thumbnailMediaPid,
    document,
    updated_at: updatedAt,
  });
  const srcDoc = useMemo(() => inviteSrcDoc(html || "", css || ""), [html, css]);

  if (cover) {
    return (
      <div className={cn("relative h-full w-full overflow-hidden bg-[#ece7df]", className)}>
        <img src={cover} alt={title || ""} className="h-full w-full object-cover" loading="lazy" />
      </div>
    );
  }

  if (!html?.trim()) {
    return (
      <div
        className={cn(
          "flex h-full w-full items-center justify-center bg-[linear-gradient(145deg,#3f2e24,#8a6a3d)] p-4 text-center text-xs text-white/80",
          className,
        )}
      >
        {title || "Sin vista previa"}
      </div>
    );
  }

  // Render full phone viewport then scale down so typography/CSS look correct.
  const width = 390;
  const height = 844;

  return (
    <div className={cn("relative h-full w-full overflow-hidden bg-[#1c1917]", className)}>
      <iframe
        title={title || "Vista previa"}
        srcDoc={srcDoc}
        sandbox=""
        scrolling="no"
        className="pointer-events-none absolute top-0 left-0 origin-top-left border-0"
        style={{
          width,
          height,
          transform: `scale(${scale})`,
        }}
      />
    </div>
  );
}
