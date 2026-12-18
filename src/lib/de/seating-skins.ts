import type { DeSeatingItemType, DeSeatingSkinId } from "@/lib/de/types";

export type DeSeatingSkin = {
  id: DeSeatingSkinId;
  label: string;
  /** Public URL under /digital-events/seating/ */
  src: string;
  /** Furniture kinds this skin fits best (still selectable on others). */
  forTypes: DeSeatingItemType[];
};

const BASE = "/digital-events/seating";

/** Visual table tops for the floor plan (PNG). */
export const SEATING_SKINS: DeSeatingSkin[] = [
  {
    id: "round-wood",
    label: "Redonda madera",
    src: `${BASE}/round-wood.png`,
    forTypes: ["round"],
  },
  {
    id: "round-marble",
    label: "Redonda mármol",
    src: `${BASE}/round-marble.png`,
    forTypes: ["round"],
  },
  {
    id: "round-linen",
    label: "Redonda mantel",
    src: `${BASE}/round-linen.png`,
    forTypes: ["round", "bride"],
  },
  {
    id: "round-glass",
    label: "Redonda cristal",
    src: `${BASE}/round-glass.png`,
    forTypes: ["round"],
  },
  {
    id: "rect-oak",
    label: "Rectangular roble",
    src: `${BASE}/rect-oak.png`,
    forTypes: ["rect", "head"],
  },
  {
    id: "rect-banquet",
    label: "Banquete mantel",
    src: `${BASE}/rect-banquet.png`,
    forTypes: ["rect", "head", "bride"],
  },
  {
    id: "bride-sweetheart",
    label: "Novios sweetheart",
    src: `${BASE}/bride-sweetheart.png`,
    forTypes: ["bride", "head"],
  },
];

const BY_ID = new Map(SEATING_SKINS.map((s) => [s.id, s]));

export function skinById(id: DeSeatingSkinId | null | undefined) {
  if (!id) return null;
  return BY_ID.get(id) ?? null;
}

/** Default PNG for a newly placed furniture kind. */
export function defaultSkinFor(type: DeSeatingItemType): DeSeatingSkinId | null {
  if (type === "zone") return null;
  if (type === "bride") return "bride-sweetheart";
  if (type === "head") return "rect-banquet";
  if (type === "rect") return "rect-oak";
  return "round-wood";
}

export function skinsForType(type: DeSeatingItemType): DeSeatingSkin[] {
  if (type === "zone") return [];
  const preferred = SEATING_SKINS.filter((s) => s.forTypes.includes(type));
  const rest = SEATING_SKINS.filter((s) => !s.forTypes.includes(type));
  return [...preferred, ...rest];
}
