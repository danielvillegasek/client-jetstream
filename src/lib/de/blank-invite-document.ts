import { defaultVisualEffects } from "@/lib/invite-effects";
import { INVITE_DOCUMENT_VERSION, type InviteDocument } from "@/lib/de/invite-document";

/** Default InviteDocument v1 when a user creates a blank project without a template. */
export function createBlankInviteDocument(projectName = "Mi evento"): InviteDocument {
  const title = projectName.trim() || "Mi evento";
  return {
    version: INVITE_DOCUMENT_VERSION,
    kind: "blank",
    theme: {
      id: "champagne-gold",
      tokens: {
        bg: "#fcf9f4",
        paper: "#f7f1e8",
        accent: "#b08d57",
        ink: "#1c1917",
        fontDisplay: '"Cormorant Garamond", Georgia, serif',
        fontBody: '"Outfit", system-ui, sans-serif',
      },
    },
    meta: {
      title,
      description: `Te invitamos a celebrar ${title}.`,
      themeColor: "#b08d57",
      slots: {
        title,
        description: `Te invitamos a celebrar ${title}.`,
        "theme-color": "#b08d57",
      },
    },
    variables: {
      schema: [],
      values: {
        title: "ESTÁS INVITADO",
        honoreeName: title,
        welcome: "Será un honor compartir este momento especial contigo.",
        eventDateISO: "2027-06-12T18:00:00-06:00",
        dateLabel: { weekday: "SÁBADO", day: "12", month: "JUNIO 2027" },
        schedule: [
          { time: "18:00", label: "Recepción" },
          { time: "20:00", label: "Celebración" },
        ],
        padrinos: ["Familia anfitriona"],
        dressCode: "Formal",
        dressNote: "Etiqueta de noche",
        giftNote: "Tu presencia es nuestro mejor regalo.",
        mapsUrl: "",
        whatsapp: { phone: "", message: "¡Hola{{name}}! Confirmo mi asistencia a {{event}}.{{link}}" },
        images: {
          hero: "",
          gallery: [],
        },
        ui: {
          confirm: "CONFIRMAR ASISTENCIA",
          location: "VER UBICACIÓN",
          locationTitle: "UBICACIÓN",
          locationName: "Salón de eventos",
          countdownLabel: "Faltan",
          playCta: "¡DALE PLAY!",
          openHint: "Toca el sello para abrir",
        },
      },
    },
    effects: defaultVisualEffects(),
    transition: {
      type: "envelope",
      durationMs: 800,
      confettiOnOpen: true,
    },
    screens: [
      {
        id: "screen-cover",
        role: "cover",
        layout: "envelope",
        settings: {
          label: "Portada",
          transition: { type: "envelope", durationMs: 800, confettiOnOpen: true },
          audio: { enabled: true, volume: 80 },
        },
        blocks: [
          {
            id: "cover-heading",
            type: "heading",
            bind: "honoreeName",
            props: { level: 1 },
          },
          {
            id: "cover-date",
            type: "date",
            props: { variant: "elegant" },
          },
          {
            id: "cover-seal",
            type: "seal",
            props: { label: "Abrir" },
            action: { kind: "scene", scene: "invite" },
          },
        ],
      },
      {
        id: "screen-content",
        role: "content",
        settings: {
          label: "Contenido",
          audio: { enabled: true, volume: 80 },
          contentMood: "classic",
        },
        blocks: [
          {
            id: "invite-title",
            type: "heading",
            bind: "title",
            props: { level: 2 },
          },
          {
            id: "invite-welcome",
            type: "text",
            bind: "welcome",
            props: { tag: "p" },
          },
          {
            id: "invite-countdown",
            type: "countdown",
          },
          {
            id: "invite-schedule",
            type: "schedule",
          },
          {
            id: "invite-map",
            type: "map",
          },
          {
            id: "invite-rsvp",
            type: "button",
            bind: "ui.confirm",
            props: { label: "CONFIRMAR ASISTENCIA" },
          },
        ],
      },
    ],
    rsvp: {
      mode: "whatsapp",
      confirmLabel: "CONFIRMAR ASISTENCIA",
      whatsapp: {
        phone: "",
        message: "¡Hola{{name}}! Confirmo mi asistencia a {{event}}.{{link}}",
      },
    },
  };
}
