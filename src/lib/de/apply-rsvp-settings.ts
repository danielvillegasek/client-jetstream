import type { DePublicProject, DeRsvpMode } from "@/lib/de/types";

export type DeRsvpRuntimeConfig = {
  mode: DeRsvpMode;
  phone: string;
  message: string;
  eventName: string;
  publicUrl: string;
  /** Guest personal invite URL when on /e/:slug/i/:token */
  inviteUrl?: string;
  confirmLabel?: string;
  /** Preview in project editor: Confirmar opens edit UI instead of WA/form. */
  editorPreview?: boolean;
};

/** Build WA text with placeholders. */
export function fillRsvpTemplate(
  template: string,
  vars: { name?: string; event: string; link: string },
): string {
  return (template || "¡Hola! Confirmo asistencia a {{event}}")
    .replaceAll("{{name}}", vars.name ?? "")
    .replaceAll("{{event}}", vars.event)
    .replaceAll("{{link}}", vars.link);
}

/** Default host → guest invite (roster copy / WA / email). */
export const DEFAULT_INVITE_MESSAGE =
  "Hola {{name}}, confirma tu asistencia a {{event}}: {{link}}";

/** Host → guest invite copy. Distinct from guest→host `whatsapp_message`. */
export function fillInviteMessage(
  template: string | null | undefined,
  vars: { name: string; event: string; link: string },
): string {
  return fillRsvpTemplate(template?.trim() || DEFAULT_INVITE_MESSAGE, vars);
}

export function buildRsvpConfig(
  project: Pick<
    DePublicProject,
    "name" | "slug" | "rsvp_mode" | "whatsapp_phone" | "whatsapp_message"
  >,
  opts: { inviteUrl?: string; guestName?: string; origin?: string } = {},
): DeRsvpRuntimeConfig {
  const origin = opts.origin ?? (typeof window !== "undefined" ? window.location.origin : "");
  const publicUrl = `${origin}/e/${project.slug}`;
  const link = opts.inviteUrl ?? publicUrl;
  const message = fillRsvpTemplate(project.whatsapp_message ?? "", {
    name: opts.guestName,
    event: project.name,
    link,
  });
  return {
    mode: project.rsvp_mode || "whatsapp",
    phone: project.whatsapp_phone ?? "",
    message,
    eventName: project.name,
    publicUrl,
    inviteUrl: opts.inviteUrl,
    confirmLabel: "Confirmar",
  };
}

/**
 * Inject RSVP bootstrap so public runtime (and Nairi #confirmBtn) use project settings.
 */
export function rsvpBootstrapScript(config: DeRsvpRuntimeConfig): string {
  const json = JSON.stringify(config).replace(/</g, "\\u003c");
  return `<script>window.__DE_RSVP__=${json};</script>`;
}
