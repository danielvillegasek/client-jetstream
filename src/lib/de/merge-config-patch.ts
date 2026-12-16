import type { NairiConfig } from "@/lib/de/nairi-config";

/** Shallow+known nested merge of AI config_patch onto Nairi CONFIG. */
export function mergeNairiConfigPatch(
  base: NairiConfig | null,
  patch: Record<string, unknown> | null | undefined,
): NairiConfig | null {
  if (!patch || Object.keys(patch).length === 0) return base;
  const seed: NairiConfig = base ?? {
    honoreeName: "",
    title: "",
    eventDateISO: "",
    dateLabel: { weekday: "", day: "", month: "" },
    welcome: "",
    schedule: [],
    padrinos: [],
    dressCode: "",
    dressNote: "",
    giftNote: "",
    mapsUrl: "",
    whatsapp: { phone: "", message: "" },
    images: { hero: "", gallery: [] },
    ui: {},
  };

  const next: NairiConfig = structuredClone(seed);

  if (typeof patch.honoreeName === "string") next.honoreeName = patch.honoreeName;
  if (typeof patch.title === "string") next.title = patch.title;
  if (typeof patch.welcome === "string") next.welcome = patch.welcome;
  if (typeof patch.eventDateISO === "string") next.eventDateISO = patch.eventDateISO;
  if (typeof patch.dressCode === "string") next.dressCode = patch.dressCode;
  if (typeof patch.dressNote === "string") next.dressNote = patch.dressNote;
  if (typeof patch.giftNote === "string") next.giftNote = patch.giftNote;
  if (typeof patch.mapsUrl === "string") next.mapsUrl = patch.mapsUrl;

  if (patch.dateLabel && typeof patch.dateLabel === "object") {
    const d = patch.dateLabel as Record<string, unknown>;
    next.dateLabel = {
      weekday:
        typeof d.weekday === "string" ? d.weekday : next.dateLabel.weekday,
      day: typeof d.day === "string" ? d.day : next.dateLabel.day,
      month: typeof d.month === "string" ? d.month : next.dateLabel.month,
    };
  }

  if (Array.isArray(patch.schedule)) {
    next.schedule = patch.schedule
      .filter((item): item is { label: string; time: string } => {
        return (
          !!item &&
          typeof item === "object" &&
          typeof (item as { label?: unknown }).label === "string" &&
          typeof (item as { time?: unknown }).time === "string"
        );
      })
      .map((item) => ({ label: item.label, time: item.time }));
  }

  if (Array.isArray(patch.padrinos)) {
    next.padrinos = patch.padrinos.filter((n): n is string => typeof n === "string");
  }

  if (patch.whatsapp && typeof patch.whatsapp === "object") {
    const w = patch.whatsapp as Record<string, unknown>;
    next.whatsapp = {
      phone: typeof w.phone === "string" ? w.phone : next.whatsapp.phone,
      message: typeof w.message === "string" ? w.message : next.whatsapp.message,
    };
  }

  if (patch.images && typeof patch.images === "object") {
    const img = patch.images as Record<string, unknown>;
    const gallery = Array.isArray(img.gallery)
      ? img.gallery.filter((u): u is string => typeof u === "string")
      : next.images.gallery;
    const merged: NairiConfig["images"] = { ...next.images, gallery };
    for (const [key, value] of Object.entries(img)) {
      if (key === "gallery") continue;
      if (typeof value === "string") {
        (merged as Record<string, string | string[]>)[key] = value;
      }
    }
    next.images = merged;
  }

  if (patch.ui && typeof patch.ui === "object") {
    const ui = patch.ui as Record<string, unknown>;
    const merged: Record<string, string> = { ...next.ui };
    for (const [key, value] of Object.entries(ui)) {
      if (typeof value === "string") merged[key] = value;
    }
    next.ui = merged;
  }

  return next;
}
