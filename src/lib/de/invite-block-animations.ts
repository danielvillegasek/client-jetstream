/**
 * Curated Animate.css 4 class names (without `animate__` prefix).
 * Loaded via CDN in the invite iframe — no npm dep.
 */

export type InviteAnimPreset = {
  value: string;
  label: string;
};

/** Entrance effects — play when the block’s scene becomes visible. */
export const INVITE_ANIM_ENTER: InviteAnimPreset[] = [
  { value: "", label: "Ninguna" },
  { value: "fadeIn", label: "Fade in" },
  { value: "fadeInUp", label: "Fade ↑" },
  { value: "fadeInDown", label: "Fade ↓" },
  { value: "fadeInLeft", label: "Fade ←" },
  { value: "fadeInRight", label: "Fade →" },
  { value: "zoomIn", label: "Zoom in" },
  { value: "bounceIn", label: "Bounce in" },
  { value: "slideInUp", label: "Slide ↑" },
  { value: "slideInDown", label: "Slide ↓" },
  { value: "flipInX", label: "Flip X" },
  { value: "lightSpeedInRight", label: "Light speed" },
];

/** Exit effects — play before the scene hides (cover → contenido). */
export const INVITE_ANIM_EXIT: InviteAnimPreset[] = [
  { value: "", label: "Ninguna" },
  { value: "fadeOut", label: "Fade out" },
  { value: "fadeOutUp", label: "Fade ↑" },
  { value: "fadeOutDown", label: "Fade ↓" },
  { value: "zoomOut", label: "Zoom out" },
  { value: "bounceOut", label: "Bounce out" },
  { value: "slideOutUp", label: "Slide ↑" },
  { value: "slideOutDown", label: "Slide ↓" },
  { value: "flipOutX", label: "Flip X" },
  { value: "lightSpeedOutRight", label: "Light speed" },
];

export const ANIMATE_CSS_CDN =
  "https://cdnjs.cloudflare.com/ajax/libs/animate.css/4.1.1/animate.min.css";

export type InviteBlockAnimation = {
  /** Animate.css name, e.g. `fadeInUp`. */
  enter?: string;
  /** Animate.css name, e.g. `fadeOut`. */
  exit?: string;
  /** Total animation time in ms (sets `--animate-duration`). */
  durationMs?: number;
  /** Delay before start in ms (sets `--animate-delay`). */
  delayMs?: number;
};

export function hasBlockAnimation(a: InviteBlockAnimation | undefined): boolean {
  return Boolean(a?.enter?.trim() || a?.exit?.trim());
}
