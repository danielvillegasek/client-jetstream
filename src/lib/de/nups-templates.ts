import type { InviteBlock, InviteDocument, InviteScreen } from "@/lib/de/invite-document";
import { INVITE_DOCUMENT_VERSION } from "@/lib/de/invite-document";
import { defaultVisualEffects } from "@/lib/invite-effects";

const openInvite = { kind: "scene" as const, scene: "invite" };

type Theme = {
  id: string;
  bg: string;
  paper: string;
  accent: string;
  ink: string;
  display?: string;
  body?: string;
};

type WeddingCopy = {
  names: string;
  title: string;
  welcome: string;
  when: string;
  place: string;
  iso: string;
  day: string;
  month: string;
  weekday: string;
};

const COPY: WeddingCopy = {
  names: "Valeria & Tomás",
  title: "Nuestra boda",
  welcome: "Nos casamos en el valle y queremos que estés.",
  when: "8 de mayo de 2027",
  place: "Valle de Guadalupe",
  iso: "2027-05-08T17:30:00-06:00",
  day: "08",
  month: "MAYO",
  weekday: "SÁBADO",
};

function weddingValues(copy: WeddingCopy = COPY): Record<string, unknown> {
  return {
    title: copy.title,
    honoreeName: copy.names,
    welcome: copy.welcome,
    eventDateISO: copy.iso,
    dateLabel: { weekday: copy.weekday, day: copy.day, month: copy.month, year: "2027" },
    initials: "VT",
    poster: { word: "LOVE", sub: "Queridos invitados" },
    flight: { origin: "CDMX", destination: "Valle de Guadalupe", when: "08 MAY 2027" },
    std: { kicker: "Aparta la fecha", when: copy.when, place: copy.place },
    envelope: { addressee: "Familia Herrera" },
    schedule: [
      { time: "17:30", label: "Ceremonia", place: "Entre los viñedos" },
      { time: "18:15", label: "Coctel", place: "Jardín" },
      { time: "19:30", label: "Cena", place: "Bajo la pérgola" },
      { time: "21:30", label: "Fiesta", place: "Terraza" },
    ],
    mapsUrl: "https://maps.google.com/?q=Valle+de+Guadalupe",
    ui: {
      location: "Cómo llegar",
      locationTitle: "Cómo llegar",
      locationName: "Viñedos, Valle de Guadalupe",
      giftTitle: "Mesa de regalos",
    },
    lodging: {
      title: "Hospedaje y traslados",
      hotel: "Hotel sede",
      code: "NUPS",
      shuttle: "Camionetas desde Ensenada",
    },
    dressSplit: {
      title: "Código de vestimenta",
      code: "Formal de verano",
      hers: "Vestido largo, lino o seda.",
      his: "Traje claro, sin corbata.",
      colors: "Terracota, lino y olivo",
    },
    gifts: [
      { name: "Juego de copas", store: "Amazon", status: "Disponible" },
      { name: "Cafetera", store: "Mercado Libre", status: "Apartado" },
      { name: "Batidora", store: "Liverpool", status: "Comprado" },
    ],
    giftsLink: { href: "#", linkLabel: "Vincular una mesa externa" },
    fund: {
      title: "Luna de miel",
      note: "Unos días en la Riviera Maya, sin itinerario.",
      raised: 24500,
      goal: 40000,
    },
    rsvpEvents: [
      { name: "Bienvenida", detail: "Terraza · 8:00 p.m." },
      { name: "Fiesta", detail: "Pérgola" },
      { name: "Tornaboda", detail: "Domingo" },
    ],
    rsvpCard: {
      title: "¿Nos acompañas?",
      yes: "Sí, ahí estaré",
      no: "No podré ir",
      note: "Dinos quién de la familia viene y si hay alguna alergia.",
      done: "¡Listo! Te esperamos.",
    },
    pass: {
      guest: "Familia Ibarra Méndez",
      table: "2",
      when: "7:30 p.m.",
      place: "Pérgola",
    },
    gate: { kicker: "Invitación privada" },
  };
}

function interior(extra: InviteBlock[] = []): InviteBlock[] {
  return [
    ...extra,
    { id: "n-title", type: "heading", bind: "honoreeName", props: { level: 2, className: "names" } },
    { id: "n-welcome", type: "text", bind: "welcome", props: { tag: "p" } },
    { id: "n-date", type: "date", props: { variant: "elegant" } },
    { id: "n-schedule", type: "schedule" },
    { id: "n-map", type: "map" },
    { id: "n-lodge", type: "lodging" },
    { id: "n-dress", type: "dressSplit" },
    { id: "n-gifts", type: "giftTable" },
    { id: "n-fund", type: "cashFund" },
    { id: "n-rsvp", type: "rsvpCard" },
  ];
}

function doc(opts: {
  kind: string;
  name: string;
  theme: Theme;
  cover: InviteScreen;
  copy?: WeddingCopy;
  extra?: InviteBlock[];
}): InviteDocument {
  const copy = opts.copy ?? { ...COPY, names: opts.name };
  return {
    version: INVITE_DOCUMENT_VERSION,
    kind: opts.kind,
    theme: {
      id: opts.theme.id,
      tokens: {
        bg: opts.theme.bg,
        paper: opts.theme.paper,
        accent: opts.theme.accent,
        ink: opts.theme.ink,
        fontDisplay: opts.theme.display ?? '"Cormorant Garamond", Georgia, serif',
        fontBody: opts.theme.body ?? '"Libre Baskerville", Georgia, serif',
      },
    },
    meta: {
      title: `${copy.names} · ${copy.title}`,
      description: copy.welcome,
      themeColor: opts.theme.accent,
      slots: {
        title: `${copy.names} · ${copy.title}`,
        description: copy.welcome,
        "theme-color": opts.theme.accent,
      },
    },
    variables: { schema: [], values: weddingValues(copy) },
    effects: defaultVisualEffects(),
    transition: { type: "fade", durationMs: 700, confettiOnOpen: false },
    screens: [
      opts.cover,
      {
        id: "screen-invite",
        role: "content",
        settings: { label: "Invitación", contentMood: "classic", audio: { enabled: false } },
        blocks: interior(opts.extra),
      },
    ],
    rsvp: {
      mode: "form",
      confirmLabel: "Sí, ahí estaré",
    },
  };
}

function cover(id: string, layout: InviteScreen["layout"], blocks: InviteBlock[]): InviteScreen {
  return {
    id,
    role: "cover",
    layout,
    settings: {
      label: "Portada",
      transition: { type: "fade", durationMs: 700, confettiOnOpen: false },
      audio: { enabled: false },
    },
    blocks,
  };
}

export type NupsTemplateSeed = {
  name: string;
  description: string;
  document: InviteDocument;
};

/** Public Nups wedding designs, as InviteDocument v1. */
export const NUPS_TEMPLATES: NupsTemplateSeed[] = [
  {
    name: "Hacienda",
    description: "Boda gratis. Foto al atardecer en arco de cantera, sobre papel crema.",
    document: doc({
      kind: "boda-hacienda",
      name: "Valeria & Tomás",
      theme: {
        id: "tierra-de-barro",
        bg: "#f3e6d4",
        paper: "#f7f1e6",
        accent: "#c4784a",
        ink: "#3a2418",
        display: '"Great Vibes", cursive',
      },
      cover: cover("cover-hacienda", "archFloral", [
        { id: "h-arch", type: "stoneArch", bind: "images.hero", action: openInvite },
        { id: "h-names", type: "heading", bind: "honoreeName", props: { level: 1, className: "de-script" } },
        { id: "h-date", type: "date", props: { variant: "pipes" } },
        { id: "h-seal", type: "seal", props: { label: "Abrir" }, action: openInvite },
      ]),
      extra: [
        { id: "h-std", type: "saveTheDate", bind: "honoreeName" },
        { id: "h-wax", type: "waxEnvelope", action: openInvite },
        { id: "h-pass", type: "guestPass" },
        { id: "h-gate", type: "privateGate", bind: "honoreeName" },
      ],
    }),
  },
  {
    name: "Vendimia",
    description: "Boda. Cartel tipográfico condensado, sello de fecha y cinta.",
    document: doc({
      kind: "boda-vendimia",
      name: "Camila & Andrés",
      theme: {
        id: "vendimia",
        bg: "#8c3b2a",
        paper: "#f3e2d4",
        accent: "#f3e2d4",
        ink: "#3d1c14",
        display: 'Impact, "Arial Narrow", sans-serif',
      },
      cover: cover("cover-vendimia", "festiveBanner", [
        { id: "v-ribbon", type: "frame", bind: "honoreeName", props: { variant: "ribbon", kicker: "Vendimia" } },
        { id: "v-date", type: "date", props: { variant: "pill" } },
        { id: "v-seal", type: "seal", props: { label: "Abrir" }, action: openInvite },
      ]),
    }),
  },
  {
    name: "Editorial",
    description: "Boda. Foto a sangre en sepia y nombres en mayúsculas grandes.",
    document: doc({
      kind: "boda-editorial",
      name: "Renata & Julián",
      theme: {
        id: "editorial",
        bg: "#2a2118",
        paper: "#f4efe6",
        accent: "#c4a574",
        ink: "#2a2118",
      },
      cover: cover("cover-editorial", "heroOverlay", [
        { id: "e-photo", type: "image", bind: "images.hero", props: { variant: "fullBleed" } },
        { id: "e-lead", type: "text", props: { tag: "p", text: "Nos casamos", className: "de-script-lead" } },
        { id: "e-names", type: "heading", bind: "honoreeName", props: { level: 1, className: "de-didot" } },
        { id: "e-seal", type: "seal", props: { label: "Abrir" }, action: openInvite },
      ]),
    }),
  },
  {
    name: "De revista",
    description: "Boda. Wordmark enorme sobre papel crema y un saludo a los invitados.",
    document: doc({
      kind: "boda-revista",
      name: "Camila & Andrés",
      theme: {
        id: "revista",
        bg: "#f7f1e6",
        paper: "#f7f1e6",
        accent: "#6e2430",
        ink: "#3a2418",
      },
      cover: cover("cover-revista", "festiveBanner", [
        { id: "r-word", type: "posterWord", props: { word: "LOVE", sub: "Queridos invitados" } },
        { id: "r-names", type: "heading", bind: "honoreeName", props: { level: 1 } },
        { id: "r-seal", type: "seal", props: { label: "Abrir" }, action: openInvite },
      ]),
    }),
  },
  {
    name: "Destino",
    description: "Boda. Boleto de avión con globo, fecha y destino.",
    document: doc({
      kind: "boda-destino",
      name: "Valentina & Sebastián",
      theme: {
        id: "destino",
        bg: "#0e2a43",
        paper: "#f4f7fb",
        accent: "#d4a017",
        ink: "#102033",
        display: '"Libre Baskerville", Georgia, serif',
      },
      cover: cover("cover-destino", "festiveBanner", [
        { id: "d-pass", type: "boardingPass", bind: "honoreeName", action: openInvite },
        { id: "d-hint", type: "text", props: { tag: "p", text: "Toca el boleto para abrir", className: "de-hint" } },
      ]),
    }),
  },
  {
    name: "Solemne",
    description: "Boda. Candelabro sobre verde esmeralda y nombres en caligrafía.",
    document: doc({
      kind: "boda-solemne",
      name: "Camila & Andrés",
      theme: {
        id: "solemne",
        bg: "#0e3b32",
        paper: "#f6f1e4",
        accent: "#d4b483",
        ink: "#10241f",
        display: '"Great Vibes", cursive',
      },
      cover: cover("cover-solemne", "festiveBanner", [
        { id: "s-candle", type: "heroMotif", props: { variant: "candelabra" } },
        { id: "s-names", type: "heading", bind: "honoreeName", props: { level: 1, className: "de-script" } },
        { id: "s-date", type: "date", props: { variant: "elegant" } },
        { id: "s-seal", type: "seal", props: { label: "Abrir" }, action: openInvite },
      ]),
    }),
  },
  {
    name: "De gala",
    description: "Boda. Marco barroco dorado, piso de rombos e iniciales.",
    document: doc({
      kind: "boda-gala",
      name: "Clara & Andrés",
      theme: {
        id: "gala",
        bg: "#111111",
        paper: "#f6f1e6",
        accent: "#c6a15b",
        ink: "#1a1a1a",
      },
      cover: cover("cover-gala", "festiveBanner", [
        {
          id: "g-floor",
          type: "container",
          props: { variant: "harlequin" },
          children: [
            { id: "g-frame", type: "frame", bind: "initials", props: { variant: "baroque", kicker: "De gala" } },
            { id: "g-names", type: "heading", bind: "honoreeName", props: { level: 1 } },
            { id: "g-seal", type: "seal", props: { label: "Abrir" }, action: openInvite },
          ],
        },
      ]),
    }),
  },
  {
    name: "Minimal",
    description: "Boda. Blanco y negro: la fecha enorme encima de la foto.",
    document: doc({
      kind: "boda-minimal",
      name: "Bruno & Marina",
      theme: {
        id: "minimal",
        bg: "#111111",
        paper: "#f5f5f5",
        accent: "#f5f5f5",
        ink: "#111111",
      },
      cover: cover("cover-minimal", "heroOverlay", [
        { id: "m-photo", type: "image", bind: "images.hero", props: { variant: "fullBleed" } },
        { id: "m-date", type: "posterWord", props: { word: "14 11 2026" } },
        { id: "m-names", type: "heading", bind: "honoreeName", props: { level: 1, className: "de-didot" } },
        { id: "m-seal", type: "seal", props: { label: "Abrir" }, action: openInvite },
      ]),
    }),
  },
  {
    name: "Villa del Lago",
    description: "Boda premium. Portada de óleo vivo: villa, lago y montañas.",
    document: doc({
      kind: "boda-villa",
      name: "Elena & Andrés",
      theme: {
        id: "villa-del-lago",
        bg: "#1d4e63",
        paper: "#f3efe4",
        accent: "#c4a574",
        ink: "#16303a",
      },
      cover: cover("cover-villa", "heroOverlay", [
        { id: "vl-oil", type: "heroMotif", props: { variant: "oil" }, action: openInvite },
        { id: "vl-names", type: "heading", bind: "honoreeName", props: { level: 1, className: "de-didot" } },
        { id: "vl-seal", type: "seal", props: { label: "Abrir" }, action: openInvite },
      ]),
    }),
  },
];
