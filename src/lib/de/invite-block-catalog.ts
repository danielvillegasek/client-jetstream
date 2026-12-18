import type { InviteBlock, InviteBlockType } from "@/lib/de/invite-document";

export type InviteComponentDef = {
  id: string;
  type: InviteBlockType;
  label: string;
  hint: string;
  group: "ornamento" | "fecha" | "contenido" | "media" | "accion";
  /** Canva-style browse categories (an element can appear in one primary category). */
  category?: ElementCategoryId;
  section?: string;
  defaults?: Partial<Pick<InviteBlock, "bind" | "props">>;
};

/** Top-level Elementos browse tiles (Canva-like). */
export type ElementCategoryId =
  | "formas"
  | "marcos"
  | "graficos"
  | "animaciones"
  | "fotos"
  | "audio"
  | "graficas"
  | "texto"
  | "fechas"
  | "acciones"
  | "contenido";

export type ElementCategoryMeta = {
  id: ElementCategoryId;
  label: string;
  hint: string;
  icon: string;
  tint: string;
};

export const ELEMENT_CATEGORIES: ElementCategoryMeta[] = [
  {
    id: "formas",
    label: "Formas",
    hint: "Espacios, contenedores y bandas",
    icon: "ri-shape-line",
    tint: "from-[#5b8def] to-[#3d6fd8]",
  },
  {
    id: "marcos",
    label: "Marcos",
    hint: "Óvalo, barroco, ticket",
    icon: "ri-checkbox-blank-circle-line",
    tint: "from-[#34c759] to-[#1f9d45]",
  },
  {
    id: "graficos",
    label: "Elementos gráficos",
    hint: "Sobres, grecas, marcas",
    icon: "ri-sparkling-2-line",
    tint: "from-[#ff9f0a] to-[#e67e00]",
  },
  {
    id: "animaciones",
    label: "Animaciones",
    hint: "Contador y aperturas",
    icon: "ri-emotion-laugh-line",
    tint: "from-[#30d158] to-[#1aad3f]",
  },
  {
    id: "fotos",
    label: "Fotos",
    hint: "Imágenes, galería, mascota",
    icon: "ri-image-line",
    tint: "from-[#64d2ff] to-[#2a9fd6]",
  },
  {
    id: "audio",
    label: "Audio",
    hint: "Reproductores de música",
    icon: "ri-music-2-line",
    tint: "from-[#ff453a] to-[#d70015]",
  },
  {
    id: "graficas",
    label: "Gráficas",
    hint: "Contador y calendario",
    icon: "ri-line-chart-line",
    tint: "from-[#bf5af2] to-[#8944c6]",
  },
  {
    id: "texto",
    label: "Texto",
    hint: "Títulos y párrafos",
    icon: "ri-text",
    tint: "from-[#7c5cbf] to-[#5b3d9e]",
  },
  {
    id: "fechas",
    label: "Fechas",
    hint: "Fecha, pipes, calendario",
    icon: "ri-calendar-line",
    tint: "from-[#ffd60a] to-[#c9a000]",
  },
  {
    id: "acciones",
    label: "Acciones",
    hint: "RSVP, sello, mapa",
    icon: "ri-cursor-line",
    tint: "from-[#ff375f] to-[#c41e3a]",
  },
  {
    id: "contenido",
    label: "Contenido",
    hint: "Agenda, padrinos, regalos",
    icon: "ri-file-list-3-line",
    tint: "from-[#ac8e68] to-[#8a6a3d]",
  },
];

/** Palette for the Components inspector — click adds a block to the active screen. */
export const INVITE_COMPONENT_CATALOG: InviteComponentDef[] = [
  // —— Marcos (texto ornamental) ——
  {
    id: "frame-oval",
    type: "frame",
    label: "Óvalo clásico",
    hint: "Nombre en óvalo suave",
    group: "ornamento",
    section: "Formas básicas",
    defaults: { bind: "honoreeName", props: { variant: "oval", kickerBind: "title" } },
  },
  {
    id: "frame-circle",
    type: "frame",
    label: "Círculo",
    hint: "Marco circular con doble borde",
    group: "ornamento",
    section: "Formas básicas",
    defaults: { bind: "honoreeName", props: { variant: "circle", kickerBind: "title" } },
  },
  {
    id: "frame-soft",
    type: "frame",
    label: "Suave redondeado",
    hint: "Rectángulo con esquinas grandes",
    group: "ornamento",
    section: "Formas básicas",
    defaults: { bind: "honoreeName", props: { variant: "soft", kickerBind: "title" } },
  },
  {
    id: "frame-baroque",
    type: "frame",
    label: "Barroco",
    hint: "Esquinas doradas ornamentales",
    group: "ornamento",
    section: "Ornamentales",
    defaults: { bind: "honoreeName", props: { variant: "baroque", kickerBind: "title" } },
  },
  {
    id: "frame-crest",
    type: "frame",
    label: "Escudo",
    hint: "Marco tipo crest / medallón",
    group: "ornamento",
    section: "Ornamentales",
    defaults: { bind: "honoreeName", props: { variant: "crest", kickerBind: "title" } },
  },
  {
    id: "frame-ribbon",
    type: "frame",
    label: "Cinta",
    hint: "Banner con extremos en cinta",
    group: "ornamento",
    section: "Ornamentales",
    defaults: { bind: "honoreeName", props: { variant: "ribbon", kickerBind: "title" } },
  },
  {
    id: "frame-ticket",
    type: "frame",
    label: "Ticket",
    hint: "Tarjeta tipo boleto perforado",
    group: "ornamento",
    section: "Película y foto",
    defaults: { bind: "honoreeName", props: { variant: "ticket", kickerBind: "title" } },
  },
  {
    id: "frame-double",
    type: "frame",
    label: "Doble línea",
    hint: "Marco editorial de dos trazos",
    group: "ornamento",
    section: "Formas básicas",
    defaults: { bind: "honoreeName", props: { variant: "double", kickerBind: "title" } },
  },
  // —— Grecas / divisores ——
  {
    id: "greca-flourish",
    type: "greca",
    label: "Floritura",
    hint: "Divisor con joya central",
    group: "ornamento",
    section: "Divisores y grecas",
    defaults: { props: { variant: "flourish" } },
  },
  {
    id: "greca-line",
    type: "greca",
    label: "Línea diamante",
    hint: "Línea con diamante",
    group: "ornamento",
    section: "Divisores y grecas",
    defaults: { props: { variant: "line" } },
  },
  {
    id: "greca-lace",
    type: "greca",
    label: "Encaje",
    hint: "Borde tipo encaje",
    group: "ornamento",
    section: "Divisores y grecas",
    defaults: { props: { variant: "lace" } },
  },
  {
    id: "greca-dots",
    type: "greca",
    label: "Puntos",
    hint: "Cadena de puntos elegantes",
    group: "ornamento",
    section: "Divisores y grecas",
    defaults: { props: { variant: "dots" } },
  },
  {
    id: "greca-wave",
    type: "greca",
    label: "Onda",
    hint: "Divisor ondulado suave",
    group: "ornamento",
    section: "Divisores y grecas",
    defaults: { props: { variant: "wave" } },
  },
  {
    id: "greca-leaves",
    type: "greca",
    label: "Hojas",
    hint: "Divisor botánico",
    group: "ornamento",
    section: "Divisores y grecas",
    defaults: { props: { variant: "leaves" } },
  },
  {
    id: "greca-double",
    type: "greca",
    label: "Doble trazo",
    hint: "Dos líneas paralelas",
    group: "ornamento",
    section: "Divisores y grecas",
    defaults: { props: { variant: "double" } },
  },
  {
    id: "date-elegant",
    type: "date",
    label: "Fecha elegante",
    hint: "Día grande + mes/año",
    group: "fecha",
    defaults: { props: { variant: "elegant" } },
  },
  {
    id: "date-pill",
    type: "date",
    label: "Fecha píldora",
    hint: "Chip redondeado",
    group: "fecha",
    defaults: { props: { variant: "pill" } },
  },
  {
    id: "date-split",
    type: "date",
    label: "Fecha split",
    hint: "Semana | día | mes",
    group: "fecha",
    defaults: { props: { variant: "split" } },
  },
  {
    id: "date-stack",
    type: "date",
    label: "Fecha stack",
    hint: "Apilada vertical",
    group: "fecha",
    defaults: { props: { variant: "stack" } },
  },
  {
    id: "date-pipes",
    type: "date",
    label: "Fecha pipes",
    hint: "30 | 11 | 25",
    group: "fecha",
    defaults: { props: { variant: "pipes" } },
  },
  {
    id: "date-board",
    type: "date",
    label: "Fecha board",
    hint: "Tarjeta con día grande",
    group: "fecha",
    section: "Estilos de fecha",
    defaults: { props: { variant: "board" } },
  },
  {
    id: "date-strip",
    type: "date",
    label: "Fecha franja",
    hint: "Banda horizontal",
    group: "fecha",
    section: "Estilos de fecha",
    defaults: { props: { variant: "strip" } },
  },
  {
    id: "date-bubble",
    type: "date",
    label: "Fecha cómic",
    hint: "Bocadillo estilo cómic",
    group: "fecha",
    section: "Estilos de fecha",
    defaults: { props: { variant: "bubble" } },
  },
  {
    id: "calendar",
    type: "calendar",
    label: "Calendario",
    hint: "Mini mes con día marcado",
    group: "fecha",
  },
  {
    id: "envelope-art",
    type: "envelopeArt",
    label: "Sobre acuarela",
    hint: "Portada Lirio diseño-3 · sello abre",
    group: "ornamento",
    defaults: { props: { tint: "blush", sealLabel: "" } },
  },
  {
    id: "xv-mark",
    type: "xvMark",
    label: "Mis · XV",
    hint: "Marca con barras verticales",
    group: "ornamento",
    defaults: { props: { mis: "Mis", mark: "XV" } },
  },
  {
    id: "event-mark",
    type: "eventMark",
    label: "Marca evento",
    hint: "Dos líneas (MI / CUMPLEAÑOS)",
    group: "ornamento",
    defaults: { props: { line1: "MI", line2: "CUMPLEAÑOS" } },
  },
  {
    id: "age-mark",
    type: "ageMark",
    label: "Edad grande",
    hint: "Número + años (elegante / comic / stamp)",
    group: "ornamento",
    defaults: { bind: "age", props: { variant: "elegant", unit: "años", kicker: "FELIZ" } },
  },
  {
    id: "age-mark-comic",
    type: "ageMark",
    label: "Edad comic",
    hint: "Estilo cómic / súper héroe",
    group: "ornamento",
    defaults: { bind: "age", props: { variant: "comic", unit: "AÑOS", kicker: "FELIZ" } },
  },
  {
    id: "mascot",
    type: "mascot",
    label: "Mascota circular",
    hint: "Foto/personaje redondo que abre",
    group: "media",
    defaults: { bind: "images.mascot", props: { ring: "accent" } },
  },
  {
    id: "portal-open",
    type: "portalOpen",
    label: "Portal oval",
    hint: "Foto circular + presiona para ingresar",
    group: "accion",
    defaults: { bind: "images.hero", props: { hint: "Presiona para ingresar" } },
  },
  {
    id: "heading",
    type: "heading",
    label: "Título",
    hint: "Heading ligado a variable",
    group: "contenido",
    defaults: { bind: "title", props: { level: 2 } },
  },
  {
    id: "text",
    type: "text",
    label: "Texto",
    hint: "Párrafo / lead",
    group: "contenido",
    defaults: { bind: "welcome", props: { tag: "p" } },
  },
  {
    id: "schedule",
    type: "schedule",
    label: "Agenda",
    hint: "Lista hora · evento",
    group: "contenido",
  },
  {
    id: "padrinos",
    type: "padrinos",
    label: "Padrinos",
    hint: "Lista de nombres",
    group: "contenido",
  },
  {
    id: "dress",
    type: "dress",
    label: "Dress code",
    hint: "Código + nota",
    group: "contenido",
  },
  {
    id: "gift",
    type: "gift",
    label: "Regalos",
    hint: "Mesa de regalos",
    group: "contenido",
  },
  {
    id: "countdown",
    type: "countdown",
    label: "Contador",
    hint: "Cuenta regresiva",
    group: "contenido",
  },
  {
    id: "gallery",
    type: "gallery",
    label: "Galería",
    hint: "Stack de fotos",
    group: "media",
  },
  {
    id: "image",
    type: "image",
    label: "Foto rectangular",
    hint: "Foto clásica con borde",
    group: "media",
    section: "Formas básicas",
    defaults: { bind: "images.hero", props: { variant: "photo" } },
  },
  {
    id: "image-rounded",
    type: "image",
    label: "Foto redondeada",
    hint: "Esquinas suaves",
    group: "media",
    category: "marcos",
    section: "Formas básicas",
    defaults: { bind: "images.hero", props: { variant: "rounded" } },
  },
  {
    id: "image-card",
    type: "image",
    label: "Foto circular",
    hint: "Máscara redonda",
    group: "media",
    category: "marcos",
    section: "Formas básicas",
    defaults: { bind: "images.hero", props: { variant: "card" } },
  },
  {
    id: "image-hex",
    type: "image",
    label: "Foto hexágono",
    hint: "Máscara hexagonal",
    group: "media",
    category: "marcos",
    section: "Formas básicas",
    defaults: { bind: "images.hero", props: { variant: "hex" } },
  },
  {
    id: "image-polaroid",
    type: "image",
    label: "Polaroid",
    hint: "Marco instantáneo con margen inferior",
    group: "media",
    category: "marcos",
    section: "Película y foto",
    defaults: { bind: "images.hero", props: { variant: "polaroid" } },
  },
  {
    id: "image-film",
    type: "image",
    label: "Tira de película",
    hint: "Marco tipo film strip",
    group: "media",
    category: "marcos",
    section: "Película y foto",
    defaults: { bind: "images.hero", props: { variant: "film" } },
  },
  {
    id: "image-phone",
    type: "image",
    label: "Smartphone",
    hint: "Marco dispositivo móvil",
    group: "media",
    category: "marcos",
    section: "Dispositivos",
    defaults: { bind: "images.hero", props: { variant: "phone" } },
  },
  {
    id: "image-arch",
    type: "image",
    label: "Arco floral",
    hint: "Máscara arco + flores",
    group: "media",
    category: "marcos",
    section: "Orgánicos",
    defaults: { bind: "images.hero", props: { variant: "arch" } },
  },
  {
    id: "image-blob",
    type: "image",
    label: "Mancha orgánica",
    hint: "Máscara blob irregular",
    group: "media",
    category: "marcos",
    section: "Orgánicos",
    defaults: { bind: "images.hero", props: { variant: "blob" } },
  },
  {
    id: "image-bleed",
    type: "image",
    label: "Foto full-bleed",
    hint: "Portada a pantalla completa",
    group: "media",
    section: "Portada full-bleed",
    defaults: { bind: "images.hero", props: { variant: "fullBleed" } },
  },
  {
    id: "player-pill",
    type: "player",
    label: "Player píldora",
    hint: "Reproductor compacto",
    group: "media",
    defaults: { props: { variant: "pill" } },
  },
  {
    id: "player-card",
    type: "player",
    label: "Player tarjeta",
    hint: "Reproductor con card",
    group: "media",
    defaults: { props: { variant: "card" } },
  },
  {
    id: "player-vinyl",
    type: "player",
    label: "Player vinilo",
    hint: "Estilo disco",
    group: "media",
    defaults: { props: { variant: "vinyl" } },
  },
  {
    id: "map",
    type: "map",
    label: "Mapa / ubicación",
    hint: "Botón Maps",
    group: "accion",
  },
  {
    id: "button",
    type: "button",
    label: "RSVP",
    hint: "Confirmar asistencia",
    group: "accion",
    defaults: { bind: "ui.confirm", props: { label: "CONFIRMAR ASISTENCIA" } },
  },
  {
    id: "seal",
    type: "seal",
    label: "Sello abrir",
    hint: "Botón portada",
    group: "accion",
    defaults: { props: { label: "Abrir" } },
  },
  {
    id: "spacer",
    type: "spacer",
    label: "Espacio",
    hint: "Separador vertical (altura editable)",
    group: "ornamento",
    defaults: { props: { height: "2rem" } },
  },
  {
    id: "html",
    type: "html",
    label: "HTML",
    hint: "Escape hatch — preferí componentes. Markup crudo en el lienzo.",
    group: "ornamento",
    defaults: { props: { html: "<div><!-- HTML --></div>" } },
  },
  {
    id: "container-plain",
    type: "container",
    label: "Contenedor",
    hint: "Agrupa bloques (fondo / banda). Arrastra hijos dentro en Capas.",
    group: "ornamento",
    defaults: { props: { variant: "plain" } },
  },
  {
    id: "container-comic-yellow",
    type: "container",
    label: "Banda cómic amarilla",
    hint: "Fondo sunburst amarillo (Spidey gift)",
    group: "ornamento",
    defaults: { props: { variant: "comic-yellow" } },
  },
  {
    id: "container-comic-red",
    type: "container",
    label: "Banda cómic roja",
    hint: "Fondo rojo comic",
    group: "ornamento",
    defaults: { props: { variant: "comic-red" } },
  },
  {
    id: "container-comic-blue",
    type: "container",
    label: "Banda cómic azul",
    hint: "Fondo azul comic",
    group: "ornamento",
    defaults: { props: { variant: "comic-blue" } },
  },
  {
    id: "container-harlequin",
    type: "container",
    label: "Piso de rombos",
    hint: "Tablero de gala en blanco y negro",
    group: "ornamento",
    category: "formas",
    section: "Gala",
    defaults: { props: { variant: "harlequin" } },
  },
  {
    id: "boarding-pass",
    type: "boardingPass",
    label: "Boleto de destino",
    hint: "Origen, destino, fecha y globo",
    group: "ornamento",
    category: "graficos",
    section: "Bodas Nups",
    defaults: { bind: "honoreeName" },
  },
  {
    id: "poster-word",
    type: "posterWord",
    label: "Cartel tipográfico",
    hint: "Palabra o fecha a escala de portada",
    group: "ornamento",
    category: "graficos",
    section: "Bodas Nups",
    defaults: { props: { word: "LOVE", sub: "Queridos invitados" } },
  },
  {
    id: "hero-candelabra",
    type: "heroMotif",
    label: "Candelabro",
    hint: "Motivo de portada solemne",
    group: "ornamento",
    category: "graficos",
    section: "Bodas Nups",
    defaults: { props: { variant: "candelabra" } },
  },
  {
    id: "hero-oil",
    type: "heroMotif",
    label: "Óleo vivo",
    hint: "Paisaje pintado o video de portada",
    group: "media",
    category: "fotos",
    section: "Bodas Nups",
    defaults: { bind: "images.hero", props: { variant: "video" } },
  },
  {
    id: "stone-arch",
    type: "stoneArch",
    label: "Arco de cantera",
    hint: "Foto en arco de hacienda",
    group: "media",
    category: "fotos",
    section: "Bodas Nups",
    defaults: { bind: "images.hero" },
  },
  {
    id: "wax-envelope",
    type: "waxEnvelope",
    label: "Sobre con lacre",
    hint: "Sobre cerrado, iniciales y destinatario",
    group: "accion",
    category: "graficos",
    section: "Sobres",
    defaults: {
      props: { initials: "VT", addressee: "Familia Herrera" },
    },
  },
  {
    id: "save-the-date",
    type: "saveTheDate",
    label: "Save the date",
    hint: "Aparta la fecha, misma paleta",
    group: "contenido",
    category: "contenido",
    section: "Bodas Nups",
    defaults: { bind: "honoreeName" },
  },
  {
    id: "rsvp-card",
    type: "rsvpCard",
    label: "Confirmación",
    hint: "Sí o no, por evento, con alergias",
    group: "accion",
    category: "acciones",
    section: "Confirmación",
  },
  {
    id: "lodging",
    type: "lodging",
    label: "Hospedaje y traslados",
    hint: "Hotel, tarifa y camionetas",
    group: "contenido",
    category: "contenido",
    section: "Bodas Nups",
  },
  {
    id: "gift-table",
    type: "giftTable",
    label: "Mesa universal",
    hint: "Regalos de cualquier tienda y su estado",
    group: "contenido",
    category: "contenido",
    section: "Bodas Nups",
  },
  {
    id: "cash-fund",
    type: "cashFund",
    label: "Fondo",
    hint: "Meta, recaudado y avance",
    group: "contenido",
    category: "contenido",
    section: "Bodas Nups",
  },
  {
    id: "guest-pass",
    type: "guestPass",
    label: "Pase de invitado",
    hint: "Nombre, mesa, hora y QR",
    group: "contenido",
    category: "contenido",
    section: "Bodas Nups",
  },
  {
    id: "dress-split",
    type: "dressSplit",
    label: "Vestimenta partida",
    hint: "Ellas, ellos y colores",
    group: "contenido",
    category: "contenido",
    section: "Bodas Nups",
  },
  {
    id: "private-gate",
    type: "privateGate",
    label: "Entrada privada",
    hint: "Código de 4 dígitos",
    group: "accion",
    category: "acciones",
    section: "Bodas Nups",
    defaults: { bind: "honoreeName" },
  },
];

export const COMPONENT_GROUP_LABEL: Record<InviteComponentDef["group"], string> = {
  ornamento: "Ornamento",
  fecha: "Fecha",
  contenido: "Contenido",
  media: "Media",
  accion: "Acción",
};

/** Map catalog entry → Canva-style category. */
export function resolveElementCategory(def: InviteComponentDef): ElementCategoryId {
  if (def.category) return def.category;
  switch (def.type) {
    case "frame":
      return "marcos";
    case "greca":
    case "envelopeArt":
    case "xvMark":
    case "eventMark":
    case "ageMark":
      return "graficos";
    case "spacer":
    case "container":
    case "html":
      return "formas";
    case "image":
    case "gallery":
    case "mascot":
      return "fotos";
    case "player":
      return "audio";
    case "countdown":
      return "animaciones";
    case "calendar":
      return "graficas";
    case "heading":
    case "text":
      return "texto";
    case "date":
    case "dateBadge":
      return "fechas";
    case "button":
    case "seal":
    case "map":
    case "portalOpen":
      return "acciones";
    case "schedule":
    case "padrinos":
    case "dress":
    case "gift":
      return "contenido";
    default:
      return "graficos";
  }
}

/** Horizontal section title inside a category. */
export function resolveElementSection(def: InviteComponentDef): string {
  if (def.section) return def.section;
  const variant =
    typeof def.defaults?.props?.variant === "string" ? def.defaults.props.variant : "";
  switch (def.type) {
    case "frame":
      if (variant === "ticket") return "Película y foto";
      if (variant === "baroque" || variant === "crest" || variant === "ribbon") return "Ornamentales";
      return "Formas básicas";
    case "greca":
      return "Divisores y grecas";
    case "envelopeArt":
      return "Sobres";
    case "xvMark":
    case "eventMark":
    case "ageMark":
      return "Marcas tipográficas";
    case "container":
      return variant.startsWith("comic") ? "Bandas cómic" : "Contenedores";
    case "spacer":
      return "Espaciado";
    case "html":
      return "Avanzado";
    case "image":
      if (variant === "fullBleed") return "Portada full-bleed";
      if (variant === "arch" || variant === "blob") return "Orgánicos";
      if (variant === "polaroid" || variant === "film") return "Película y foto";
      if (variant === "phone") return "Dispositivos";
      if (variant === "card" || variant === "rounded" || variant === "hex" || variant === "photo") {
        return "Formas básicas";
      }
      return "Fotos";
    case "gallery":
      return "Galerías";
    case "mascot":
      return "Personajes";
    case "player":
      return "Reproductores";
    case "countdown":
      return "Cuenta regresiva";
    case "calendar":
      return "Calendarios";
    case "heading":
      return "Títulos";
    case "text":
      return "Párrafos";
    case "date":
    case "dateBadge":
      return "Estilos de fecha";
    case "button":
      return "Confirmación";
    case "seal":
    case "portalOpen":
      return "Apertura de invitación";
    case "map":
      return "Ubicación";
    case "schedule":
      return "Agenda";
    case "padrinos":
      return "Personas";
    case "dress":
    case "gift":
      return "Detalles del evento";
    default:
      return "Otros";
  }
}

export function elementsInCategory(category: ElementCategoryId): InviteComponentDef[] {
  return INVITE_COMPONENT_CATALOG.filter((d) => resolveElementCategory(d) === category);
}

/** Build a new InviteBlock from a catalog entry. */
export function blockFromComponent(def: InviteComponentDef, id: string): InviteBlock {
  return {
    id,
    type: def.type,
    bind: def.defaults?.bind,
    props: def.defaults?.props ? { ...def.defaults.props } : {},
    ...(def.type === "container" ? { children: [] as InviteBlock[] } : {}),
  };
}
