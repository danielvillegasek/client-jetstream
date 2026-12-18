import type { DragEvent } from "react";

import { type SharedResourceItem } from "@/lib/api";
import { writeSharedDrag, type SharedResourceDrag } from "@/lib/de/invite-dnd";
import { cn } from "@/lib/utils";

export function toSharedDrag(item: SharedResourceItem): SharedResourceDrag {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return {
    pid: item.pid,
    title: item.title,
    media_pid: item.media_pid,
    url: new URL(item.url, origin || "http://localhost").href,
  };
}

export function SharedResourceGrid({
  items,
  disabled,
  onPick,
  onDragStartResource,
  onDragEndResource,
  layout = "grid",
}: {
  items: SharedResourceItem[];
  disabled?: boolean;
  onPick: (item: SharedResourceItem) => void;
  onDragStartResource?: (item: SharedResourceItem) => void;
  onDragEndResource?: () => void;
  layout?: "grid" | "row";
}) {
  if (items.length === 0) return null;
  return (
    <div
      className={
        layout === "row"
          ? "flex gap-2 overflow-x-auto overflow-y-hidden overscroll-x-contain pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          : "grid grid-cols-3 gap-2"
      }
    >
      {items.map((item) => (
        <SharedResourceCard
          key={item.pid}
          item={item}
          disabled={disabled}
          row={layout === "row"}
          onPick={onPick}
          onDragStartResource={onDragStartResource}
          onDragEndResource={onDragEndResource}
        />
      ))}
    </div>
  );
}

export function SharedResourceCard({
  item,
  disabled,
  row = false,
  onPick,
  onDragStartResource,
  onDragEndResource,
}: {
  item: SharedResourceItem;
  disabled?: boolean;
  row?: boolean;
  onPick: (item: SharedResourceItem) => void;
  onDragStartResource?: (item: SharedResourceItem) => void;
  onDragEndResource?: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      draggable={!disabled}
      title={`${item.title} · clic o arrastra`}
      onClick={() => onPick(item)}
      onDragStart={(e: DragEvent) => {
        if (disabled) {
          e.preventDefault();
          return;
        }
        writeSharedDrag(e.dataTransfer, toSharedDrag(item));
        onDragStartResource?.(item);
      }}
      onDragEnd={() => onDragEndResource?.()}
      className={cn(
        "editor-image-card flex h-full w-full min-w-0 flex-col gap-1 overflow-hidden border border-[var(--color-line)] bg-[var(--shell-field)] text-left transition",
        row && "w-[6.25rem] shrink-0",
        disabled ? "opacity-50" : "cursor-grab hover:border-[var(--color-gold)]/60 active:cursor-grabbing",
      )}
    >
      <span className="editor-image-thumb bg-[var(--color-ivory)]">
        <img src={item.thumb_url} alt="" draggable={false} />
      </span>
      <span className="truncate px-0.5 text-[10px] font-medium text-[var(--color-ink)]">
        {item.title}
      </span>
    </button>
  );
}

export function sharedImageUrl(item: SharedResourceItem): string {
  return toSharedDrag(item).url;
}
