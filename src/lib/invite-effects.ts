/**
 * Visual effects for invite runtime (particles / confetti / cursor).
 * No third-party particle lib — presets drive our canvas engine.
 */

export type DeEffectPresetId =
  | "celebration"
  | "snow"
  | "carnival"
  | "money"
  | "kids"
  | "pink"
  | "blue"
  | "halloween_bats"
  | "skulls"
  | "custom";

export type DeParticleShape = "rect" | "circle" | "emoji" | "gold";

/** viewport = fixed to screen; document = full page height (scrolls with content). */
export type DeFxAttach = "viewport" | "document";

export type DeFxParticles = {
  enabled: boolean;
  /** Continuous background fall. */
  ambient: boolean;
  /** Burst when the envelope / scenes open. */
  burstOnOpen: boolean;
  /** Where the layer is anchored. */
  attach: DeFxAttach;
  count: number;
  /** Speed multiplier (0.25–3). */
  speed: number;
  /** Size multiplier (0.5–3). */
  size: number;
  opacity: number;
  /** Horizontal sway. */
  drift: number;
  /** Burst length in frames (~60/s). Ambient ignores this. */
  burstFrames: number;
  shape: DeParticleShape;
  colors: string[];
  emojis: string[];
};

export type DeFxCursorStyle = "default" | "emoji" | "ring" | "dot" | "sparkle" | "image";

export type DeFxCursor = {
  enabled: boolean;
  style: DeFxCursorStyle;
  emoji: string;
  /** Absolute /media or https URL when style=image. */
  imageUrl: string;
  size: number;
  color: string;
  trail: boolean;
  trailLength: number;
  hideNative: boolean;
};

export type DeVisualEffects = {
  preset: DeEffectPresetId;
  particles: DeFxParticles;
  cursor: DeFxCursor;
};

export type DeEffectPresetMeta = {
  id: DeEffectPresetId;
  label: string;
  hint: string;
};

export const EFFECT_PRESET_META: DeEffectPresetMeta[] = [
  { id: "celebration", label: "Dorado elegante", hint: "Foil + destellos + brillo (estilo XV)" },
  { id: "snow", label: "Copos de nieve", hint: "Blanco suave, lento" },
  { id: "carnival", label: "Carnaval", hint: "Colores vivos" },
  { id: "money", label: "Dinero", hint: "Billetes / monedas" },
  { id: "kids", label: "Confeti infantil", hint: "Dulces y estrellas" },
  { id: "pink", label: "Confeti rosa", hint: "Rosas y fucsias" },
  { id: "blue", label: "Confeti azul", hint: "Azules y celestes" },
  { id: "halloween_bats", label: "Murciélagos", hint: "Halloween" },
  { id: "skulls", label: "Calaveras", hint: "Halloween / Día de muertos" },
  { id: "custom", label: "Personalizado", hint: "Tus colores / emojis" },
];

const BASE_PARTICLES: DeFxParticles = {
  enabled: true,
  ambient: true,
  burstOnOpen: true,
  /** Default like classic invite HTML: fall through whole page. */
  attach: "document",
  count: 60,
  speed: 1,
  size: 1,
  opacity: 0.9,
  drift: 1,
  burstFrames: 240,
  shape: "gold",
  colors: ["#E8C872", "#D4AF37", "#F5E6A3", "#FFF8E7", "#FFFFFF"],
  emojis: ["✨"],
};

const BASE_CURSOR: DeFxCursor = {
  enabled: false,
  style: "emoji",
  emoji: "✨",
  imageUrl: "",
  size: 28,
  color: "#E8C872",
  trail: false,
  trailLength: 8,
  hideNative: true,
};

type PresetBake = Partial<DeFxParticles> & { cursorEmoji?: string };

const PRESET_BAKE: Record<Exclude<DeEffectPresetId, "custom">, PresetBake> = {
  celebration: {
    shape: "gold",
    colors: ["#E8C872", "#D4AF37", "#F0D78C", "#F5E6A3", "#FFF8E7", "#FFFFFF"],
    count: 80,
    speed: 0.85,
    size: 1.15,
    drift: 1.15,
    opacity: 0.95,
    ambient: true,
    burstOnOpen: true,
    attach: "document",
    cursorEmoji: "✨",
  },
  snow: {
    shape: "circle",
    colors: ["#ffffff", "#e2e8f0", "#cbd5e1"],
    count: 55,
    speed: 0.45,
    size: 0.85,
    drift: 1.4,
    opacity: 0.75,
    burstOnOpen: false,
    ambient: true,
    attach: "document",
    cursorEmoji: "❄️",
  },
  carnival: {
    shape: "rect",
    colors: ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#ec4899"],
    count: 90,
    speed: 1.35,
    size: 1.15,
    cursorEmoji: "🎉",
  },
  money: {
    shape: "emoji",
    emojis: ["💵", "💸", "🪙", "💰"],
    colors: ["#22c55e", "#eab308"],
    count: 40,
    speed: 0.9,
    size: 1.2,
    cursorEmoji: "💰",
  },
  kids: {
    shape: "emoji",
    emojis: ["🍬", "⭐", "🎈", "🍭", "🧸"],
    colors: ["#fb7185", "#38bdf8", "#fde047"],
    count: 45,
    speed: 0.85,
    size: 1.1,
    cursorEmoji: "🎈",
  },
  pink: {
    shape: "rect",
    colors: ["#fb7185", "#f472b6", "#f9a8d4", "#fda4af", "#fff1f2"],
    count: 75,
    speed: 1,
    cursorEmoji: "💖",
  },
  blue: {
    shape: "rect",
    colors: ["#38bdf8", "#60a5fa", "#818cf8", "#e0f2fe", "#1d4ed8"],
    count: 75,
    speed: 1,
    cursorEmoji: "💎",
  },
  halloween_bats: {
    shape: "emoji",
    emojis: ["🦇", "🦇", "🌙", "🖤"],
    colors: ["#111827", "#4b5563"],
    count: 35,
    speed: 0.7,
    size: 1.25,
    drift: 1.6,
    ambient: true,
    burstOnOpen: true,
    cursorEmoji: "🦇",
  },
  skulls: {
    shape: "emoji",
    emojis: ["💀", "☠️", "🪦", "🎃"],
    colors: ["#f8fafc", "#a3a3a3"],
    count: 32,
    speed: 0.65,
    size: 1.3,
    cursorEmoji: "💀",
  },
};

export function defaultVisualEffects(): DeVisualEffects {
  return applyEffectPreset("celebration", {
    preset: "celebration",
    particles: { ...BASE_PARTICLES },
    cursor: { ...BASE_CURSOR },
  });
}

/** Apply a named preset onto existing effects (keeps cursor enabled flag). */
export function applyEffectPreset(
  preset: DeEffectPresetId,
  current?: DeVisualEffects | null,
): DeVisualEffects {
  const base = current ?? {
    preset: "celebration",
    particles: { ...BASE_PARTICLES },
    cursor: { ...BASE_CURSOR },
  };
  if (preset === "custom") {
    return { ...base, preset: "custom", particles: { ...base.particles }, cursor: { ...base.cursor } };
  }
  const bake = PRESET_BAKE[preset];
  const { cursorEmoji, ...particlePatch } = bake;
  const keepAttach = base.particles.attach === "viewport" ? "viewport" : "document";
  return {
    preset,
    particles: {
      ...BASE_PARTICLES,
      ...particlePatch,
      enabled: base.particles.enabled,
      attach: particlePatch.attach ?? keepAttach,
      colors: particlePatch.colors ? [...particlePatch.colors] : [...BASE_PARTICLES.colors],
      emojis: particlePatch.emojis ? [...particlePatch.emojis] : [...BASE_PARTICLES.emojis],
    },
    cursor: {
      ...base.cursor,
      emoji: cursorEmoji || base.cursor.emoji,
      color: particlePatch.colors?.[0] || base.cursor.color,
    },
  };
}

export function normalizeVisualEffects(raw: unknown): DeVisualEffects {
  if (!raw || typeof raw !== "object") return defaultVisualEffects();
  const o = raw as Partial<DeVisualEffects>;
  const preset = (o.preset && EFFECT_PRESET_META.some((p) => p.id === o.preset)
    ? o.preset
    : "celebration") as DeEffectPresetId;
  const baked = applyEffectPreset(preset === "custom" ? "celebration" : preset, null);
  const p: Partial<DeFxParticles> = o.particles ?? {};
  const c: Partial<DeFxCursor> = o.cursor ?? {};
  return {
    preset,
    particles: {
      ...baked.particles,
      ...p,
      colors: Array.isArray(p.colors) && p.colors.length ? p.colors.map(String) : baked.particles.colors,
      emojis: Array.isArray(p.emojis) && p.emojis.length ? p.emojis.map(String) : baked.particles.emojis,
      count: clampNum(p.count ?? baked.particles.count, 8, 200),
      speed: clampNum(p.speed ?? baked.particles.speed, 0.2, 3),
      size: clampNum(p.size ?? baked.particles.size, 0.4, 3),
      opacity: clampNum(p.opacity ?? baked.particles.opacity, 0.15, 1),
      drift: clampNum(p.drift ?? baked.particles.drift, 0, 3),
      burstFrames: clampNum(p.burstFrames ?? baked.particles.burstFrames, 60, 900),
      shape:
        p.shape === "circle" || p.shape === "emoji" || p.shape === "rect" || p.shape === "gold"
          ? p.shape
          : baked.particles.shape,
      attach: p.attach === "viewport" ? "viewport" : "document",
      enabled: p.enabled !== false,
      ambient: p.ambient !== false,
      burstOnOpen: p.burstOnOpen !== false,
    },
    cursor: {
      ...baked.cursor,
      ...c,
      style:
        c.style === "emoji" ||
        c.style === "ring" ||
        c.style === "dot" ||
        c.style === "sparkle" ||
        c.style === "image" ||
        c.style === "default"
          ? c.style
          : baked.cursor.style,
      emoji: String(c.emoji ?? baked.cursor.emoji),
      imageUrl: String(c.imageUrl ?? ""),
      size: clampNum(c.size ?? baked.cursor.size, 12, 64),
      color: String(c.color ?? baked.cursor.color),
      trailLength: clampNum(c.trailLength ?? baked.cursor.trailLength, 2, 24),
      enabled: Boolean(c.enabled),
      trail: Boolean(c.trail),
      hideNative: c.hideNative !== false,
    },
  };
}

function clampNum(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}
