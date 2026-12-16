import { INVITE_COMPONENT_CATALOG } from "@/lib/de/invite-block-catalog";
import { EFFECT_PRESET_META } from "@/lib/invite-effects";

/** Compact catalog sent to compose-invite so the model can use real components. */
export function inviteComposeCatalog() {
  return {
    blockTypes: INVITE_COMPONENT_CATALOG.map((c) => ({
      type: c.type,
      id: c.id,
      label: c.label,
      hint: c.hint,
      group: c.group,
      defaults: c.defaults ?? null,
    })),
    coverLayouts: [
      "envelope",
      "heroOverlay",
      "letterCard",
      "archFloral",
      "partySplash",
      "comicBurst",
      "ageSpotlight",
      "softPastel",
      "yearsPortal",
      "festiveBanner",
    ],
    transitions: ["envelope", "fade", "slide-up", "none"],
    effectPresets: EFFECT_PRESET_META.map((p) => ({ id: p.id, label: p.label, hint: p.hint })),
    screenSettingsKeys: [
      "label",
      "transition.type",
      "transition.durationMs",
      "transition.confettiOnOpen",
      "audio.enabled",
      "audio.volume",
      "onLeave.fadeOutMs",
      "onLeave.nextVolume",
      "background.color",
      "background.image",
      "overlay.color",
      "overlay.strength",
      "overlay.fade",
    ],
  };
}
