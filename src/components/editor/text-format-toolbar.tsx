import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Strikethrough,
  Underline,
} from "lucide-react";
import { useMemo, type ReactNode } from "react";

import type { InviteBlock } from "@/lib/de/invite-document";
import type { DeElementStyle } from "@/lib/de/nairi-config";
import { cn } from "@/lib/utils";

const FONTS: { value: string; label: string }[] = [
  { value: "", label: "Fuente por defecto" },
  { value: '"Cormorant Garamond", Georgia, serif', label: "Cormorant" },
  { value: '"Great Vibes", cursive', label: "Great Vibes" },
  { value: '"Libre Baskerville", Georgia, serif', label: "Baskerville" },
  { value: '"Outfit", system-ui, sans-serif', label: "Outfit" },
  { value: "Georgia, serif", label: "Georgia" },
  { value: "Impact, \"Arial Black\", sans-serif", label: "Impact" },
];

const SIZE_PRESETS = ["12", "14", "16", "18", "20", "24", "28", "32", "40", "48", "56", "64", "72"];

type TextFormatToolbarProps = {
  block: InviteBlock;
  textValue: string;
  onTextChange: (value: string) => void;
  onStyleChange: (partial: Partial<DeElementStyle>) => void;
  onDuplicate?: () => void;
  onRemove?: () => void;
};

function parsePx(fontSize?: string): number {
  if (!fontSize) return 16;
  const n = parseFloat(String(fontSize).replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 16;
}

function formatPx(n: number): string {
  return `${Math.max(8, Math.min(200, Math.round(n * 10) / 10))}px`;
}

/** Canva-style contextual bar for text/heading/frame blocks. */
export function TextFormatToolbar({
  block,
  textValue,
  onTextChange,
  onStyleChange,
  onDuplicate,
  onRemove,
}: TextFormatToolbarProps) {
  const style: DeElementStyle = block.style ?? {};
  const textBlock = isTextFormatBlock(block);
  const sizePx = useMemo(() => parsePx(style.fontSize), [style.fontSize]);
  const widthPct = Math.max(20, Math.min(100, Math.round(parseFloat(String(style.maxWidth ?? "100")) || 100)));
  const bold = style.fontWeight === "700" || style.fontWeight === "bold";
  const italic = style.fontStyle === "italic";
  const underline = (style.textDecoration ?? "").includes("underline");
  const strike = (style.textDecoration ?? "").includes("line-through");

  function toggleDecoration(token: "underline" | "line-through") {
    const parts = new Set(
      String(style.textDecoration || "")
        .split(/\s+/)
        .map((p) => p.trim())
        .filter(Boolean)
        .filter((p) => p !== "none"),
    );
    if (parts.has(token)) parts.delete(token);
    else parts.add(token);
    onStyleChange({ textDecoration: parts.size ? [...parts].join(" ") : "" });
  }

  return (
    <div className="editor-type-bar" role="group" aria-label="Formato de texto">
      {textBlock ? (
        <>
      <input
        value={textValue}
        onChange={(e) => onTextChange(e.target.value)}
        placeholder="Editar texto…"
        className="h-8 min-w-[10rem] flex-1 border border-[var(--color-line)] bg-[var(--color-ivory)] px-2 text-xs outline-none focus:border-[var(--color-gold)] sm:max-w-[18rem]"
      />

      <select
        value={style.fontFamily ?? ""}
        onChange={(e) => onStyleChange({ fontFamily: e.target.value })}
        className="h-8 max-w-[9.5rem] border border-[var(--color-line)] bg-white px-1.5 text-xs outline-none focus:border-[var(--color-gold)]"
        title="Fuente"
      >
        {FONTS.map((f) => (
          <option key={f.label} value={f.value}>
            {f.label}
          </option>
        ))}
      </select>
        </>
      ) : (
        <span className="px-1 text-xs font-semibold text-[var(--shell-ink)]">Bloque</span>
      )}

      <div className="editor-type-group inline-flex h-8 items-center border border-[var(--color-line)] bg-white">
        <button
          type="button"
          className="px-2 text-sm font-semibold text-[var(--color-muted)] hover:bg-[var(--color-champagne)]"
          onClick={() => onStyleChange(textBlock
            ? { fontSize: formatPx(sizePx - 2) }
            : { maxWidth: `${Math.max(20, widthPct - 5)}%`, width: "100%" })}
          aria-label="Reducir tamaño"
        >
          −
        </button>
        {textBlock ? (
        <select
          value={String(Math.round(sizePx))}
          onChange={(e) => onStyleChange({ fontSize: formatPx(Number(e.target.value)) })}
          className="h-full w-[3.4rem] border-x border-[var(--color-line)] bg-transparent text-center text-xs outline-none"
        >
          {!SIZE_PRESETS.includes(String(Math.round(sizePx))) ? (
            <option value={String(Math.round(sizePx))}>{Math.round(sizePx)}</option>
          ) : null}
          {SIZE_PRESETS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        ) : (
          <span className="w-[3.4rem] border-x border-[var(--color-line)] text-center text-xs tabular-nums">{widthPct}%</span>
        )}
        <button
          type="button"
          className="px-2 text-sm font-semibold text-[var(--color-muted)] hover:bg-[var(--color-champagne)]"
          onClick={() => onStyleChange(textBlock
            ? { fontSize: formatPx(sizePx + 2) }
            : { maxWidth: `${Math.min(100, widthPct + 5)}%`, width: "100%" })}
          aria-label="Aumentar tamaño"
        >
          +
        </button>
      </div>

      <label
        className="inline-flex h-8 items-center gap-1 border border-[var(--color-line)] bg-white px-1.5"
        title="Color de texto"
      >
        <span className="text-xs font-bold text-[var(--color-ink)]">A</span>
        <input
          type="color"
          value={/^#[0-9A-Fa-f]{6}$/.test(style.color ?? "") ? style.color! : "#3d2f5c"}
          onChange={(e) => onStyleChange({ color: e.target.value })}
          className="size-5 cursor-pointer border-0 bg-transparent p-0"
        />
      </label>

      {textBlock && (
      <div className="editor-type-group inline-flex h-8 items-center border border-[var(--color-line)] bg-white">
        <ToggleBtn
          active={bold}
          title="Negrita"
          onClick={() => onStyleChange({ fontWeight: bold ? "" : "700" })}
        >
          <Bold className="size-3.5" />
        </ToggleBtn>
        <ToggleBtn
          active={italic}
          title="Cursiva"
          onClick={() => onStyleChange({ fontStyle: italic ? "" : "italic" })}
        >
          <Italic className="size-3.5" />
        </ToggleBtn>
        <ToggleBtn active={underline} title="Subrayado" onClick={() => toggleDecoration("underline")}>
          <Underline className="size-3.5" />
        </ToggleBtn>
        <ToggleBtn
          active={strike}
          title="Tachado"
          onClick={() => toggleDecoration("line-through")}
        >
          <Strikethrough className="size-3.5" />
        </ToggleBtn>
      </div>
      )}

      <div className="editor-type-group inline-flex h-8 items-center border border-[var(--color-line)] bg-white">
        {(
          [
            ["left", AlignLeft, "Izquierda"],
            ["center", AlignCenter, "Centro"],
            ["right", AlignRight, "Derecha"],
          ] as const
        ).map(([val, Icon, lbl]) => (
          <ToggleBtn
            key={val}
            active={style.textAlign === val}
            title={lbl}
            onClick={() => onStyleChange({ textAlign: style.textAlign === val ? "" : val })}
          >
            <Icon className="size-3.5" />
          </ToggleBtn>
        ))}
      </div>

      <div className="ml-auto inline-flex h-8 items-center gap-0.5">
        {onDuplicate ? (
          <button
            type="button"
            title="Duplicar"
            onClick={onDuplicate}
            className="px-2 py-1 text-[var(--color-muted)] hover:bg-[var(--color-champagne)] hover:text-[var(--color-ink)]"
          >
            <i className="ri-file-copy-line text-sm" />
          </button>
        ) : null}
        {onRemove ? (
          <button
            type="button"
            title="Eliminar"
            onClick={onRemove}
            className="px-2 py-1 text-[var(--color-coral)] hover:bg-[var(--color-coral)]/10"
          >
            <i className="ri-delete-bin-line text-sm" />
          </button>
        ) : null}
      </div>
    </div>
  );
}

function ToggleBtn({
  active,
  title,
  onClick,
  children,
}: {
  active: boolean;
  title: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex size-7 items-center justify-center transition",
        active
          ? "bg-[var(--color-gold)] text-white"
          : "text-[var(--color-ink)] hover:bg-[var(--color-champagne)]",
      )}
    >
      {children}
    </button>
  );
}

export function isTextFormatBlock(block: InviteBlock | null | undefined): boolean {
  if (!block) return false;
  return (
    block.type === "heading" ||
    block.type === "text" ||
    block.type === "frame" ||
    block.type === "button" ||
    block.type === "seal" ||
    block.type === "eventMark" ||
    block.type === "ageMark" ||
    block.type === "xvMark"
  );
}
