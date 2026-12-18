import { MediaPicker } from "@/components/editor/media-picker";
import {
  EFFECT_PRESET_META,
  applyEffectPreset,
  normalizeVisualEffects,
  type DeEffectPresetId,
  type DeFxAttach,
  type DeFxCursorStyle,
  type DeParticleShape,
  type DeVisualEffects,
} from "@/lib/invite-effects";
import { cn } from "@/lib/utils";

type EffectsPanelProps = {
  value: DeVisualEffects;
  onChange: (next: DeVisualEffects) => void;
  onClose?: () => void;
};

/** Full effects inspector — presets + particle knobs + custom cursor. */
export function EffectsPanel({ value, onChange, onClose }: EffectsPanelProps) {
  const draft = normalizeVisualEffects(value);
  const p = draft.particles;
  const c = draft.cursor;

  function patchParticles(partial: Partial<DeVisualEffects["particles"]>) {
    onChange({
      ...draft,
      preset: "custom",
      particles: { ...draft.particles, ...partial },
    });
  }

  function patchCursor(partial: Partial<DeVisualEffects["cursor"]>) {
    onChange({
      ...draft,
      cursor: { ...draft.cursor, ...partial },
    });
  }

  function pickPreset(id: DeEffectPresetId) {
    onChange(applyEffectPreset(id, draft));
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-start justify-between gap-2 border-b border-[var(--color-line)] px-3 py-2.5">
        <div>
          <p className="text-sm font-semibold">Efectos visuales</p>
          <p className="text-[11px] text-[var(--color-muted)]">En vivo en el lienzo.</p>
        </div>
        {onClose ? (
          <button
            type="button"
            className="text-xs text-[var(--color-muted)] hover:underline"
            onClick={onClose}
          >
            Cerrar
          </button>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-3">
        <section className="space-y-2">
          <p className="text-xs font-semibold tracking-wider text-[var(--color-muted)] uppercase">
            Preset
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {EFFECT_PRESET_META.map((meta) => (
              <button
                key={meta.id}
                type="button"
                onClick={() => pickPreset(meta.id)}
                className={cn(
                  "rounded-xl border px-2.5 py-2 text-left text-xs transition",
                  draft.preset === meta.id
                    ? "border-[var(--color-gold)] bg-white shadow-sm"
                    : "border-[var(--color-line)] bg-[var(--shell-field)] hover:bg-[var(--shell-fill)]",
                )}
              >
                <span className="block font-semibold text-[var(--color-ink)]">{meta.label}</span>
                <span className="mt-0.5 block truncate text-[10px] text-[var(--color-muted)]">
                  {meta.hint}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-3 border-t border-[var(--color-line)] pt-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wider text-[var(--color-muted)] uppercase">
              Partículas / confeti
            </p>
            <label className="flex items-center gap-1.5 text-xs font-medium">
              <input
                type="checkbox"
                checked={p.enabled}
                onChange={(e) => patchParticles({ enabled: e.target.checked })}
                className="accent-[var(--color-gold)]"
              />
              Activo
            </label>
          </div>

          <div className="flex flex-wrap gap-3 text-xs">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={p.ambient}
                disabled={!p.enabled}
                onChange={(e) => patchParticles({ ambient: e.target.checked })}
                className="accent-[var(--color-gold)]"
              />
              Fondo continuo
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={p.burstOnOpen}
                disabled={!p.enabled}
                onChange={(e) => patchParticles({ burstOnOpen: e.target.checked })}
                className="accent-[var(--color-gold)]"
              />
              Ráfaga al abrir
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="text-[var(--color-muted)]">Anclar a</span>
            <select
              className="h-8 w-full rounded-md border border-[var(--color-line)] bg-white px-2 text-xs outline-none focus:border-[var(--color-gold)]"
              value={p.attach}
              disabled={!p.enabled}
              onChange={(e) => patchParticles({ attach: e.target.value as DeFxAttach })}
            >
              <option value="document">Contenido — confeti con scroll</option>
              <option value="viewport">Pantalla — confeti fijo</option>
            </select>
          </label>

          <label className="block space-y-1 text-xs">
            <span className="text-[var(--color-muted)]">Forma</span>
            <select
              className="h-8 w-full rounded-md border border-[var(--color-line)] bg-white px-2 text-xs outline-none focus:border-[var(--color-gold)]"
              value={p.shape}
              disabled={!p.enabled}
              onChange={(e) => patchParticles({ shape: e.target.value as DeParticleShape })}
            >
              <option value="gold">Dorado (foil + destellos)</option>
              <option value="rect">Confeti (rectángulos)</option>
              <option value="circle">Círculos / nieve</option>
              <option value="emoji">Emojis</option>
            </select>
          </label>

          {p.shape === "emoji" ? (
            <label className="block space-y-1 text-xs">
              <span className="text-[var(--color-muted)]">Emojis (separados por espacio o coma)</span>
              <input
                className="h-8 w-full rounded-md border border-[var(--color-line)] bg-white px-2 text-xs outline-none focus:border-[var(--color-gold)]"
                value={p.emojis.join(" ")}
                disabled={!p.enabled}
                onChange={(e) =>
                  patchParticles({
                    emojis: e.target.value
                      .split(/[\s,]+/)
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </label>
          ) : (
            <label className="block space-y-1 text-xs">
              <span className="text-[var(--color-muted)]">Colores (hex, separados por coma)</span>
              <input
                className="h-8 w-full rounded-md border border-[var(--color-line)] bg-white px-2 font-mono text-xs outline-none focus:border-[var(--color-gold)]"
                value={p.colors.join(", ")}
                disabled={!p.enabled}
                onChange={(e) =>
                  patchParticles({
                    colors: e.target.value
                      .split(",")
                      .map((x) => x.trim())
                      .filter(Boolean),
                  })
                }
              />
            </label>
          )}

          <div className="grid grid-cols-2 gap-3">
            <SliderField
              label="Cantidad"
              value={p.count}
              min={8}
              max={200}
              step={1}
              disabled={!p.enabled}
              onChange={(v) => patchParticles({ count: v })}
            />
            <SliderField
              label="Velocidad"
              value={p.speed}
              min={0.2}
              max={3}
              step={0.05}
              disabled={!p.enabled}
              onChange={(v) => patchParticles({ speed: v })}
            />
            <SliderField
              label="Tamaño"
              value={p.size}
              min={0.4}
              max={3}
              step={0.05}
              disabled={!p.enabled}
              onChange={(v) => patchParticles({ size: v })}
            />
            <SliderField
              label="Opacidad"
              value={p.opacity}
              min={0.15}
              max={1}
              step={0.05}
              disabled={!p.enabled}
              onChange={(v) => patchParticles({ opacity: v })}
            />
            <SliderField
              label="Deriva"
              value={p.drift}
              min={0}
              max={3}
              step={0.05}
              disabled={!p.enabled}
              onChange={(v) => patchParticles({ drift: v })}
            />
            <SliderField
              label="Ráfaga frames"
              value={p.burstFrames}
              min={60}
              max={900}
              step={10}
              disabled={!p.enabled}
              onChange={(v) => patchParticles({ burstFrames: v })}
            />
          </div>
        </section>

        <section className="space-y-3 border-t border-[var(--color-line)] pt-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wider text-[var(--color-muted)] uppercase">
              Cursor personalizado
            </p>
            <label className="flex items-center gap-1.5 text-xs font-medium">
              <input
                type="checkbox"
                checked={c.enabled}
                onChange={(e) => patchCursor({ enabled: e.target.checked })}
                className="accent-[var(--color-gold)]"
              />
              Activo
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="text-[var(--color-muted)]">Estilo</span>
            <select
              className="h-8 w-full rounded-md border border-[var(--color-line)] bg-white px-2 text-xs outline-none focus:border-[var(--color-gold)]"
              value={c.style}
              disabled={!c.enabled}
              onChange={(e) => patchCursor({ style: e.target.value as DeFxCursorStyle })}
            >
              <option value="emoji">Emoji</option>
              <option value="sparkle">Destello ✦</option>
              <option value="ring">Anillo</option>
              <option value="dot">Punto</option>
              <option value="image">Imagen / Sticker</option>
              <option value="default">Default del sistema</option>
            </select>
          </label>

          {c.style === "emoji" ? (
            <label className="block space-y-1 text-xs">
              <span className="text-[var(--color-muted)]">Emoji</span>
              <input
                className="h-8 w-full rounded-md border border-[var(--color-line)] bg-white px-2 text-xs outline-none focus:border-[var(--color-gold)]"
                value={c.emoji}
                disabled={!c.enabled}
                onChange={(e) => patchCursor({ emoji: e.target.value })}
              />
            </label>
          ) : null}

          {c.style === "image" ? (
            <MediaPicker
              label="Imagen del cursor"
              compact
              value={c.imageUrl}
              onChange={(url) => patchCursor({ imageUrl: url })}
            />
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <SliderField
              label="Tamaño px"
              value={c.size}
              min={12}
              max={64}
              step={2}
              disabled={!c.enabled}
              onChange={(v) => patchCursor({ size: v })}
            />
            <label className="block space-y-1 text-xs">
              <span className="text-[var(--color-muted)]">Color</span>
              <div className="flex items-center gap-1">
                <input
                  type="color"
                  disabled={!c.enabled}
                  className="editor-color-swatch h-8 w-9 shrink-0 cursor-pointer border border-[var(--color-line)] bg-transparent"
                  value={/^#[0-9A-Fa-f]{6}$/.test(c.color) ? c.color : "#E8C872"}
                  onChange={(e) => patchCursor({ color: e.target.value })}
                />
                <input
                  disabled={!c.enabled}
                  className="h-8 min-w-0 flex-1 rounded-md border border-[var(--color-line)] bg-white px-2 font-mono text-xs"
                  value={c.color}
                  onChange={(e) => patchCursor({ color: e.target.value })}
                />
              </div>
            </label>
          </div>

          <div className="flex flex-wrap gap-3 text-xs">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={c.trail}
                disabled={!c.enabled}
                onChange={(e) => patchCursor({ trail: e.target.checked })}
                className="accent-[var(--color-gold)]"
              />
              Estela
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={c.hideNative}
                disabled={!c.enabled}
                onChange={(e) => patchCursor({ hideNative: e.target.checked })}
                className="accent-[var(--color-gold)]"
              />
              Ocultar flecha nativa
            </label>
          </div>

          {c.trail ? (
            <SliderField
              label="Largo de estela"
              value={c.trailLength}
              min={2}
              max={24}
              step={1}
              disabled={!c.enabled}
              onChange={(v) => patchCursor({ trailLength: v })}
            />
          ) : null}
        </section>
      </div>
    </div>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block space-y-1 text-xs">
      <span className="text-[var(--color-muted)]">
        {label} ({Number.isInteger(step) ? value : value.toFixed(2)})
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--color-gold)]"
      />
    </label>
  );
}
