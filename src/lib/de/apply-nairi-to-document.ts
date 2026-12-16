import type { InviteBlock, InviteDocument } from "@/lib/de/invite-document";
import type { DeElementStyle, NairiConfig } from "@/lib/de/nairi-config";

function styleKeyForBlock(block: InviteBlock): string | null {
  if (block.bind?.trim()) return block.bind.trim();
  switch (block.type) {
    case "countdown":
      return "countdown";
    case "gallery":
      return "gallery";
    case "schedule":
      return "schedule";
    case "padrinos":
      return "padrinos";
    case "map":
      return "location";
    case "button":
      return "confirm";
    case "player":
      return "player";
    case "date":
      return "date";
    default:
      return block.id;
  }
}

/** Merge live Nairi CONFIG edits back into InviteDocument values/effects/rsvp/block styles. */
export function applyNairiToInviteDocument(
  doc: InviteDocument,
  nairi: NairiConfig,
  rsvp?: {
    mode: string;
    confirmLabel?: string;
    whatsappPhone?: string;
    whatsappMessage?: string;
  },
): InviteDocument {
  const next = structuredClone(doc);
  next.variables.values = {
    ...next.variables.values,
    honoreeName: nairi.honoreeName,
    title: nairi.title,
    eventDateISO: nairi.eventDateISO,
    dateLabel: nairi.dateLabel,
    welcome: nairi.welcome,
    schedule: nairi.schedule,
    padrinos: nairi.padrinos,
    dressCode: nairi.dressCode,
    dressNote: nairi.dressNote,
    giftNote: nairi.giftNote,
    mapsUrl: nairi.mapsUrl,
    whatsapp: nairi.whatsapp,
    /* Merge so optional keys (mascot, floral…) survive when CONFIG omit them. */
    images: {
      ...(typeof next.variables.values.images === "object" &&
      next.variables.values.images &&
      !Array.isArray(next.variables.values.images)
        ? (next.variables.values.images as Record<string, unknown>)
        : {}),
      ...nairi.images,
    },
    ui: nairi.ui,
  };
  if (nairi.effects) next.effects = nairi.effects;
  if (nairi.audio) next.audio = nairi.audio;
  if (nairi.styles) {
    const map = nairi.styles;
    function applyStyles(block: InviteBlock): InviteBlock {
      const key = styleKeyForBlock(block);
      let nextBlock = block;
      if (key) {
        const st = map[key] as DeElementStyle | undefined;
        if (st && Object.keys(st).length > 0) {
          nextBlock = { ...block, style: { ...st } };
        } else if (block.style) {
          const cleared = { ...block };
          delete cleared.style;
          nextBlock = cleared;
        }
      }
      if (nextBlock.children?.length) {
        return { ...nextBlock, children: nextBlock.children.map(applyStyles) };
      }
      return nextBlock;
    }
    next.screens = next.screens.map((screen) => ({
      ...screen,
      blocks: screen.blocks.map(applyStyles),
    }));
  }
  if (rsvp) {
    next.rsvp = {
      mode: rsvp.mode,
      confirmLabel: rsvp.confirmLabel,
      whatsapp: {
        phone: rsvp.whatsappPhone ?? nairi.whatsapp.phone,
        message: rsvp.whatsappMessage ?? nairi.whatsapp.message,
      },
    };
  }
  return next;
}
