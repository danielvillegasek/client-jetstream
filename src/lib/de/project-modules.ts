/** Keep aligned with `crates/jetstream-digital-events/src/models/festivity.rs`. */

export const FESTIVITIES = ["boda", "xv", "cumple", "baby", "corp", "grad", "otros"] as const;

export type FestivityId = (typeof FESTIVITIES)[number];

export const MODULE_KEYS = [
  "invitation",
  "guests",
  "seating",
  "budget",
  "tasks",
  "gifts",
  "album",
] as const;

export type ProjectModuleKey = (typeof MODULE_KEYS)[number];

export type ProjectModules = Record<ProjectModuleKey, boolean>;

export type ProjectNavKey = ProjectModuleKey | "home" | "details";

export type ProjectNavGroup = "home" | "event" | "plan" | "celebrate";

export type ProjectNavItem = {
  key: ProjectNavKey;
  /** Path segment under `/app/design/:pid`. Empty is the project home. */
  segment: string;
  label: string;
  icon: string;
  group: ProjectNavGroup;
};

export const PROJECT_NAV: ProjectNavItem[] = [
  { key: "home", segment: "", label: "Inicio", icon: "ri-home-5-line", group: "home" },
  { key: "details", segment: "detalles", label: "Detalles", icon: "ri-heart-line", group: "event" },
  {
    key: "invitation",
    segment: "invitacion",
    label: "Invitación",
    icon: "ri-quill-pen-line",
    group: "event",
  },
  { key: "guests", segment: "invitados", label: "Invitados", icon: "ri-group-line", group: "event" },
  {
    key: "tasks",
    segment: "pendientes",
    label: "Pendientes",
    icon: "ri-list-check-2",
    group: "plan",
  },
  {
    key: "budget",
    segment: "presupuesto",
    label: "Presupuesto",
    icon: "ri-file-list-3-line",
    group: "plan",
  },
  { key: "seating", segment: "mesas", label: "Mesas", icon: "ri-layout-grid-line", group: "plan" },
  {
    key: "gifts",
    segment: "regalos",
    label: "Mesa de regalos",
    icon: "ri-gift-line",
    group: "celebrate",
  },
  { key: "album", segment: "momentos", label: "Momentos", icon: "ri-camera-line", group: "celebrate" },
];

export function allModulesOn(): ProjectModules {
  return {
    invitation: true,
    guests: true,
    seating: true,
    budget: true,
    tasks: true,
    gifts: true,
    album: true,
  };
}

/** Preset applied when the festivity changes. Empty festivity is not a preset. */
export function presetFor(festivity: FestivityId): ProjectModules {
  switch (festivity) {
    case "boda":
    case "xv":
      return allModulesOn();
    case "baby":
      return {
        invitation: true,
        guests: true,
        seating: false,
        budget: false,
        tasks: true,
        gifts: true,
        album: true,
      };
    case "corp":
      return {
        invitation: true,
        guests: true,
        seating: true,
        budget: true,
        tasks: true,
        gifts: false,
        album: false,
      };
    case "cumple":
    case "grad":
    case "otros":
      return {
        invitation: true,
        guests: true,
        seating: false,
        budget: false,
        tasks: true,
        gifts: false,
        album: true,
      };
  }
}

export function normalizeModules(raw: unknown): ProjectModules {
  const base = allModulesOn();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  const record = raw as Record<string, unknown>;
  for (const key of MODULE_KEYS) {
    if (typeof record[key] === "boolean") base[key] = record[key];
  }
  return base;
}

export function isFestivityId(value: string): value is FestivityId {
  return (FESTIVITIES as readonly string[]).includes(value);
}

export function festivityLabel(id: string): string {
  switch (id) {
    case "boda":
      return "Boda";
    case "xv":
      return "XV años";
    case "cumple":
      return "Cumpleaños";
    case "baby":
      return "Baby shower";
    case "corp":
      return "Corp / Posada";
    case "grad":
      return "Graduación";
    case "otros":
      return "Otros";
    default:
      return "Evento";
  }
}

/** Sidebar group title. Unclassified projects stay generic. */
export function festivityGroupLabel(id: string): string {
  if (!isFestivityId(id)) return "EVENTO";
  return festivityLabel(id).toUpperCase();
}

function containsAny(haystack: string, needles: string[]): boolean {
  return needles.some((n) => haystack.includes(n));
}

/** Same order as the studio categories. A blank canvas is `otros`. */
export function festivityForTemplate(name: string, description?: string | null): FestivityId {
  const s = `${name} ${description ?? ""}`.toLowerCase();
  if (containsAny(s, ["blanco", "blank", "lienzo vacío", "lienzo vacio", "html en blanco"])) {
    return "otros";
  }
  if (containsAny(s, ["boda", "wedding", "novia", "novio"])) return "boda";
  if (
    /(?:^|[^a-z0-9])xv(?:[^a-z0-9]|$)/.test(s) ||
    containsAny(s, ["15 anos", "15 años", "quince", "ximena", "valeria"])
  ) {
    return "xv";
  }
  if (containsAny(s, ["baby", "shower", "bautizo"])) return "baby";
  if (containsAny(s, ["gradu", "egreso"])) return "grad";
  if (
    containsAny(s, [
      "cumple",
      "aniversario",
      "spiderman",
      "hello kitty",
      "teen",
      "edad",
      "fiesta",
      "celebración",
      "celebracion",
    ])
  ) {
    return "cumple";
  }
  if (containsAny(s, ["posada", "empresarial", "corp", "despedida", "oficina"])) return "corp";
  return "otros";
}

export function isModuleEnabled(modules: ProjectModules, key: ProjectNavKey): boolean {
  if (key === "home" || key === "details") return true;
  return modules[key];
}
