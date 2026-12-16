import type {
  InviteBlock,
  InviteDocument,
  InviteScreen,
  InviteScreenSettings,
} from "@/lib/de/invite-document";
import { INVITE_DOCUMENT_VERSION } from "@/lib/de/invite-document";

export type InviteDocumentPatchResult = {
  doc: InviteDocument;
  /** Short human lines describing what changed (for UI). */
  changes: string[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function mergeValues(
  base: Record<string, unknown>,
  patch: Record<string, unknown>,
  changes: string[],
  prefix: string,
): Record<string, unknown> {
  const next = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    if (isRecord(value) && isRecord(next[key])) {
      next[key] = mergeValues(
        next[key] as Record<string, unknown>,
        value,
        changes,
        `${prefix}${key}.`,
      );
      continue;
    }
    next[key] = value;
    changes.push(`${prefix}${key}`);
  }
  return next;
}

function mergeScreenSettings(
  base: InviteScreenSettings | undefined,
  patch: unknown,
  changes: string[],
  label: string,
): InviteScreenSettings | undefined {
  if (!isRecord(patch)) return base;
  const next: InviteScreenSettings = { ...(base ?? {}) };
  if (typeof patch.label === "string") {
    next.label = patch.label;
    changes.push(`${label}.label`);
  }
  if (isRecord(patch.transition)) {
    next.transition = {
      type:
        patch.transition.type === "fade" ||
        patch.transition.type === "slide-up" ||
        patch.transition.type === "none" ||
        patch.transition.type === "envelope"
          ? patch.transition.type
          : (next.transition?.type ?? "envelope"),
      durationMs:
        typeof patch.transition.durationMs === "number"
          ? patch.transition.durationMs
          : (next.transition?.durationMs ?? 850),
      confettiOnOpen:
        typeof patch.transition.confettiOnOpen === "boolean"
          ? patch.transition.confettiOnOpen
          : (next.transition?.confettiOnOpen ?? true),
    };
    changes.push(`${label}.transition`);
  }
  if (isRecord(patch.audio)) {
    next.audio = {
      enabled:
        typeof patch.audio.enabled === "boolean"
          ? patch.audio.enabled
          : (next.audio?.enabled ?? true),
      volume:
        typeof patch.audio.volume === "number" ? patch.audio.volume : next.audio?.volume,
    };
    changes.push(`${label}.audio`);
  }
  if (isRecord(patch.onLeave)) {
    next.onLeave = {
      ...(next.onLeave ?? {}),
      ...(typeof patch.onLeave.fadeOutMs === "number"
        ? { fadeOutMs: patch.onLeave.fadeOutMs }
        : {}),
      ...(typeof patch.onLeave.nextVolume === "number"
        ? { nextVolume: patch.onLeave.nextVolume }
        : {}),
    };
    changes.push(`${label}.onLeave`);
  }
  if (isRecord(patch.background)) {
    next.background = {
      ...(next.background ?? {}),
      ...(typeof patch.background.color === "string"
        ? { color: patch.background.color }
        : {}),
      ...(typeof patch.background.image === "string"
        ? { image: patch.background.image }
        : {}),
      ...(typeof patch.background.size === "string"
        ? { size: patch.background.size as NonNullable<InviteScreenSettings["background"]>["size"] }
        : {}),
      ...(typeof patch.background.position === "string"
        ? { position: patch.background.position }
        : {}),
    };
    changes.push(`${label}.background`);
  }
  if (isRecord(patch.overlay)) {
    next.overlay = {
      color:
        typeof patch.overlay.color === "string"
          ? patch.overlay.color
          : (next.overlay?.color ?? "#000000"),
      strength:
        typeof patch.overlay.strength === "number"
          ? patch.overlay.strength
          : (next.overlay?.strength ?? 70),
      fade:
        patch.overlay.fade === "short" ||
        patch.overlay.fade === "tall" ||
        patch.overlay.fade === "medium"
          ? patch.overlay.fade
          : (next.overlay?.fade ?? "medium"),
    };
    changes.push(`${label}.overlay`);
  }
  return next;
}

function mergeBlocks(
  base: InviteBlock[],
  patchBlocks: unknown,
  changes: string[],
  screenLabel: string,
): InviteBlock[] {
  if (!Array.isArray(patchBlocks)) return base;
  let next = [...base];
  for (const raw of patchBlocks) {
    if (!isRecord(raw) || typeof raw.id !== "string" || typeof raw.type !== "string") continue;
    const idx = next.findIndex((b) => b.id === raw.id);
    if (idx >= 0) {
      const prev = next[idx]!;
      const mergedChildren =
        Array.isArray(raw.children) && prev.children
          ? mergeBlocks(prev.children, raw.children, changes, `${screenLabel}/${raw.id}`)
          : Array.isArray(raw.children)
            ? (raw.children as InviteBlock[])
            : prev.children;
      next[idx] = {
        ...prev,
        ...raw,
        id: prev.id,
        type: (raw.type as InviteBlock["type"]) || prev.type,
        props: isRecord(raw.props)
          ? { ...(prev.props ?? {}), ...raw.props }
          : prev.props,
        style: isRecord(raw.style)
          ? { ...(prev.style ?? {}), ...(raw.style as Record<string, string>) }
          : prev.style,
        action: isRecord(raw.action)
          ? { ...(prev.action ?? { kind: "none" }), ...(raw.action as InviteBlock["action"]) }
          : prev.action,
        animation: isRecord(raw.animation)
          ? { ...(prev.animation ?? {}), ...(raw.animation as InviteBlock["animation"]) }
          : prev.animation,
        children: mergedChildren,
      } as InviteBlock;
      changes.push(`${screenLabel}.block:${raw.id}`);
    } else {
      next.push(raw as unknown as InviteBlock);
      changes.push(`${screenLabel}.add:${raw.id}`);
    }
  }
  // Optional remove via { id, remove: true } — also strip nested children.
  for (const raw of patchBlocks) {
    if (!isRecord(raw) || raw.remove !== true || typeof raw.id !== "string") continue;
    const before = next.length;
    const strip = (list: InviteBlock[]): InviteBlock[] =>
      list
        .filter((b) => b.id !== raw.id)
        .map((b) => (b.children ? { ...b, children: strip(b.children) } : b));
    next = strip(next);
    if (next.length !== before || before > 0) changes.push(`${screenLabel}.remove:${raw.id}`);
  }
  return next;
}

function mergeScreens(
  base: InviteScreen[],
  patchScreens: unknown,
  changes: string[],
): InviteScreen[] {
  if (!Array.isArray(patchScreens)) return base;
  return base.map((screen) => {
    const hit = patchScreens.find(
      (s) =>
        isRecord(s) &&
        ((typeof s.id === "string" && s.id === screen.id) ||
          (typeof s.role === "string" && s.role === screen.role)),
    );
    if (!isRecord(hit)) return screen;
    const label = `screens.${screen.role}`;
    const next: InviteScreen = { ...screen };
    if (typeof hit.layout === "string") {
      next.layout = hit.layout as InviteScreen["layout"];
      changes.push(`${label}.layout`);
    }
    if (hit.settings !== undefined) {
      next.settings = mergeScreenSettings(screen.settings, hit.settings, changes, label);
    }
    if (hit.blocks !== undefined) {
      next.blocks = mergeBlocks(screen.blocks, hit.blocks, changes, label);
    }
    return next;
  });
}

/**
 * Apply AI `document_patch` onto InviteDocument.
 * Patch may include: meta, theme, variables.values, effects, transition, audio, rsvp, screens[].
 */
export function applyInviteDocumentPatch(
  base: InviteDocument,
  patch: Record<string, unknown> | null | undefined,
): InviteDocumentPatchResult | null {
  if (!patch || Object.keys(patch).length === 0) return null;
  const changes: string[] = [];
  let doc: InviteDocument = structuredClone(base);
  doc.version = INVITE_DOCUMENT_VERSION;

  if (typeof patch.kind === "string" && patch.kind.trim()) {
    doc.kind = patch.kind.trim();
    changes.push("kind");
  }

  if (isRecord(patch.meta)) {
    doc.meta = {
      ...doc.meta,
      ...(typeof patch.meta.title === "string" ? { title: patch.meta.title } : {}),
      ...(typeof patch.meta.description === "string"
        ? { description: patch.meta.description }
        : {}),
      ...(typeof patch.meta.ogImage === "string" ? { ogImage: patch.meta.ogImage } : {}),
      ...(typeof patch.meta.themeColor === "string"
        ? { themeColor: patch.meta.themeColor }
        : {}),
      ...(isRecord(patch.meta.slots)
        ? { slots: { ...(doc.meta.slots ?? {}), ...(patch.meta.slots as Record<string, string>) } }
        : {}),
    };
    changes.push("meta");
  }

  if (isRecord(patch.theme)) {
    const tokens = isRecord(patch.theme.tokens) ? patch.theme.tokens : null;
    const prevBg = doc.theme.tokens.bg;
    doc.theme = {
      id: typeof patch.theme.id === "string" ? patch.theme.id : doc.theme.id,
      tokens: tokens
        ? {
            ...doc.theme.tokens,
            ...(typeof tokens.bg === "string" ? { bg: tokens.bg } : {}),
            ...(typeof tokens.paper === "string" ? { paper: tokens.paper } : {}),
            ...(typeof tokens.accent === "string" ? { accent: tokens.accent } : {}),
            ...(typeof tokens.ink === "string" ? { ink: tokens.ink } : {}),
            ...(typeof tokens.fontDisplay === "string"
              ? { fontDisplay: tokens.fontDisplay }
              : {}),
            ...(typeof tokens.fontBody === "string" ? { fontBody: tokens.fontBody } : {}),
          }
        : doc.theme.tokens,
    };
    changes.push("theme");
    // Inline screen background-color beats CSS --de-bg — keep both in sync on fondeo.
    const nextBg = doc.theme.tokens.bg;
    if (typeof nextBg === "string" && nextBg.trim() && nextBg !== prevBg) {
      doc.meta = { ...doc.meta, themeColor: nextBg };
      changes.push("meta.themeColor");
      doc.screens = doc.screens.map((screen) => {
        const color = screen.settings?.background?.color;
        if (color === nextBg) return screen;
        changes.push(`screens.${screen.role}.background.color`);
        return {
          ...screen,
          settings: {
            ...screen.settings,
            background: { ...screen.settings?.background, color: nextBg },
          },
        };
      });
    }
  }

  if (isRecord(patch.variables)) {
    const values = isRecord(patch.variables.values) ? patch.variables.values : null;
    if (values) {
      doc.variables = {
        ...doc.variables,
        values: mergeValues(doc.variables.values, values, changes, "variables."),
      };
    }
  }

  if (isRecord(patch.effects)) {
    doc.effects = {
      ...doc.effects,
      ...patch.effects,
      particles: isRecord(patch.effects.particles)
        ? { ...doc.effects.particles, ...patch.effects.particles }
        : doc.effects.particles,
      cursor: isRecord(patch.effects.cursor)
        ? { ...doc.effects.cursor, ...patch.effects.cursor }
        : doc.effects.cursor,
    } as InviteDocument["effects"];
    changes.push("effects");
  }

  if (isRecord(patch.transition)) {
    doc.transition = {
      type:
        patch.transition.type === "fade" ||
        patch.transition.type === "slide-up" ||
        patch.transition.type === "envelope"
          ? patch.transition.type
          : doc.transition.type,
      durationMs:
        typeof patch.transition.durationMs === "number"
          ? patch.transition.durationMs
          : doc.transition.durationMs,
      confettiOnOpen:
        typeof patch.transition.confettiOnOpen === "boolean"
          ? patch.transition.confettiOnOpen
          : doc.transition.confettiOnOpen,
    };
    changes.push("transition");
  }

  if (isRecord(patch.audio)) {
    doc.audio = { ...(doc.audio ?? { tracks: [] }), ...patch.audio } as InviteDocument["audio"];
    changes.push("audio");
  }

  if (isRecord(patch.rsvp)) {
    doc.rsvp = { ...(doc.rsvp ?? { mode: "whatsapp" }), ...patch.rsvp } as InviteDocument["rsvp"];
    changes.push("rsvp");
  }

  if (Array.isArray(patch.screens)) {
    doc.screens = mergeScreens(doc.screens, patch.screens, changes);
  }

  if (changes.length === 0) return null;
  return { doc, changes };
}
