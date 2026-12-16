import type { NairiAudioTheme } from "@/lib/de/nairi-config";

export const DEFAULT_PLAYER_THEME: Required<NairiAudioTheme> = {
  background: "#1A3328",
  foreground: "#E8C872",
  accent: "#E8C872",
  radius: "14px",
};

/** Self-contained player CSS (Grapes / runtime). Driven by `--de-player-*` vars. */
export const INVITE_AUDIO_PLAYER_CSS = `
[data-de-block="player"], .player.de-player {
  --de-player-bg: ${DEFAULT_PLAYER_THEME.background};
  --de-player-fg: ${DEFAULT_PLAYER_THEME.foreground};
  --de-player-accent: ${DEFAULT_PLAYER_THEME.accent};
  --de-player-radius: ${DEFAULT_PLAYER_THEME.radius};
  box-sizing: border-box;
  margin: 1.25rem auto;
  max-width: 300px;
  width: 100%;
  padding: 0.7rem 0.85rem 0.75rem;
  border-radius: var(--de-player-radius);
  color: var(--de-player-fg);
  background:
    linear-gradient(160deg, color-mix(in srgb, var(--de-player-accent) 10%, transparent), color-mix(in srgb, var(--de-player-bg) 70%, transparent)),
    color-mix(in srgb, var(--de-player-bg) 85%, black);
  border: 1px solid color-mix(in srgb, var(--de-player-accent) 28%, transparent);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.24);
  font-family: system-ui, sans-serif;
}
[data-de-player-style="pill"], .de-player--pill {
  --de-player-radius: 999px;
  max-width: 18rem;
  padding: 0.65rem 1rem;
}
[data-de-player-style="card"], .de-player--card {
  --de-player-radius: 12px;
  max-width: 20rem;
  padding: 1rem 1.1rem;
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.28);
}
[data-de-player-style="vinyl"], .de-player--vinyl {
  --de-player-radius: 999px;
  aspect-ratio: 1;
  width: min(10.5rem, 46vw);
  max-width: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  padding: 1.1rem;
  background:
    radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--de-player-fg) 92%, white) 0 16%, transparent 17%),
    repeating-radial-gradient(circle at 50% 50%, transparent 0 6px, color-mix(in srgb, var(--de-player-accent) 35%, transparent) 7px 8px),
    var(--de-player-bg);
  border-width: 2px;
}
[data-de-player-style="vinyl"] .player-progress,
[data-de-player-style="vinyl"] .player-kicker,
[data-de-player-style="vinyl"] #btnStop,
.de-player--vinyl .player-progress,
.de-player--vinyl .player-kicker,
.de-player--vinyl #btnStop { display: none !important; }
[data-de-player-style="vinyl"] .player-row,
.de-player--vinyl .player-row {
  margin: 0;
  justify-content: center;
  width: auto;
}
[data-de-player-style="vinyl"] .player-controls,
.de-player--vinyl .player-controls { gap: 0.35rem; }
[data-de-block="player"] .player-row,
.de-player .player-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.55rem;
  margin-bottom: 0.15rem;
}
[data-de-block="player"] .player-kicker,
.de-player .player-kicker {
  font-size: 0.62rem;
  letter-spacing: 0.18em;
  color: var(--de-player-accent);
  text-align: left;
  margin: 0;
  text-transform: uppercase;
}
[data-de-block="player"] .eq,
.de-player .eq {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 14px;
  opacity: 0.4;
}
[data-de-block="player"] .eq.is-playing,
.de-player .eq.is-playing { opacity: 1; }
[data-de-block="player"] .eq span,
.de-player .eq span {
  width: 2.5px;
  height: 5px;
  border-radius: 99px;
  background: var(--de-player-accent);
  transform-origin: bottom;
}
[data-de-block="player"] .eq.is-playing span,
.de-player .eq.is-playing span {
  animation: deEqPulse 0.9s ease-in-out infinite;
}
[data-de-block="player"] .eq span:nth-child(2),
.de-player .eq span:nth-child(2) { height: 8px; animation-delay: 0.12s; }
[data-de-block="player"] .eq span:nth-child(3),
.de-player .eq span:nth-child(3) { height: 12px; animation-delay: 0.24s; }
[data-de-block="player"] .eq span:nth-child(4),
.de-player .eq span:nth-child(4) { height: 7px; animation-delay: 0.08s; }
[data-de-block="player"] .eq span:nth-child(5),
.de-player .eq span:nth-child(5) { height: 10px; animation-delay: 0.3s; }
@keyframes deEqPulse {
  0%, 100% { transform: scaleY(0.45); }
  50% { transform: scaleY(1); }
}
[data-de-block="player"] .player-progress,
.de-player .player-progress {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 0.4rem;
  margin: 0.45rem 0 0.55rem;
}
[data-de-block="player"] .player-progress time,
.de-player .player-progress time {
  font-size: 0.62rem;
  letter-spacing: 0.03em;
  color: color-mix(in srgb, var(--de-player-accent) 75%, transparent);
  font-variant-numeric: tabular-nums;
  min-width: 2.2rem;
}
[data-de-block="player"] .player-progress time:last-child,
.de-player .player-progress time:last-child { text-align: right; }
[data-de-block="player"] .seek,
.de-player .seek {
  position: relative;
  height: 16px;
  display: flex;
  align-items: center;
  cursor: pointer;
}
[data-de-block="player"] .seek-track,
.de-player .seek-track {
  width: 100%;
  height: 3px;
  border-radius: 99px;
  background: color-mix(in srgb, var(--de-player-accent) 20%, transparent);
  position: relative;
}
[data-de-block="player"] .seek-fill,
.de-player .seek-fill {
  height: 100%;
  width: 0%;
  background: linear-gradient(90deg, var(--de-player-accent), color-mix(in srgb, var(--de-player-accent) 80%, white));
  border-radius: inherit;
  position: relative;
}
[data-de-block="player"] .seek-fill::after,
.de-player .seek-fill::after {
  content: "";
  position: absolute;
  right: -5px;
  top: 50%;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--de-player-accent);
  transform: translateY(-50%);
  box-shadow: 0 0 6px color-mix(in srgb, var(--de-player-accent) 55%, transparent);
}
[data-de-block="player"] .player-controls,
.de-player .player-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
}
[data-de-block="player"] .player-controls button,
.de-player .player-controls button {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: transparent;
  display: grid;
  place-items: center;
  color: var(--de-player-fg);
  cursor: pointer;
  padding: 0;
}
[data-de-block="player"] .player-controls .play-btn,
.de-player .player-controls .play-btn {
  width: 46px;
  height: 46px;
  border: 1.5px solid var(--de-player-accent);
  background: linear-gradient(145deg, color-mix(in srgb, var(--de-player-accent) 18%, transparent), color-mix(in srgb, var(--de-player-accent) 8%, transparent));
  box-shadow: 0 6px 14px rgba(0,0,0,0.2);
}
[data-de-block="player"] .player-controls svg,
.de-player .player-controls svg {
  width: 16px;
  height: 16px;
  fill: currentColor;
}
[data-de-block="player"] .player-controls .play-btn svg,
.de-player .player-controls .play-btn svg { width: 20px; height: 20px; }
[data-de-block="player"] .player-controls .btn-skip,
.de-player .player-controls .btn-skip,
.player .player-controls .btn-skip {
  display: none !important;
}
[data-de-block="player"].has-playlist .player-controls .btn-skip,
.de-player.has-playlist .player-controls .btn-skip,
.player.has-playlist .player-controls .btn-skip {
  display: grid !important;
}
[data-de-block="player"] .player-track-meta,
.de-player .player-track-meta,
.player .player-track-meta {
  display: none !important;
  margin-top: 0.35rem;
  font-size: 0.62rem;
  letter-spacing: 0.06em;
  text-align: center;
  color: color-mix(in srgb, var(--de-player-accent) 75%, transparent);
}
[data-de-block="player"].has-playlist .player-track-meta,
.de-player.has-playlist .player-track-meta,
.player.has-playlist .player-track-meta {
  display: block !important;
}
[data-de-block="player"] .play-btn .icon-play,
[data-de-block="player"] .play-btn .icon-pause,
.de-player .play-btn .icon-play,
.de-player .play-btn .icon-pause {
  display: none;
  grid-area: 1 / 1;
}
[data-de-block="player"] .play-btn:not(.is-playing) .icon-play,
.de-player .play-btn:not(.is-playing) .icon-play { display: block; }
[data-de-block="player"] .play-btn.is-playing .icon-pause,
.de-player .play-btn.is-playing .icon-pause { display: block; }
[data-de-block="player"] .audio-missing,
.de-player .audio-missing {
  font-size: 0.72rem;
  letter-spacing: 0.04em;
  color: color-mix(in srgb, var(--de-player-accent) 65%, transparent);
  margin-top: 0.45rem;
  text-align: center;
}
`.trim();

/** Grapes / InviteDocument compile markup for the parametric player. */
export function inviteAudioPlayerMarkup(opts?: {
  playCta?: string;
  theme?: NairiAudioTheme;
  /** Visual shell: pill | card | vinyl */
  variant?: string;
  blockId?: string;
}): string {
  const theme = { ...DEFAULT_PLAYER_THEME, ...opts?.theme };
  const cta = opts?.playCta?.trim() || "¡DALE PLAY!";
  const variant = (opts?.variant?.trim() || "pill").replace(/[^a-z0-9_-]/gi, "") || "pill";
  const idAttr = opts?.blockId ? ` data-de-block-id="${escapeHtml(opts.blockId)}"` : "";
  const style = [
    `--de-player-bg:${theme.background}`,
    `--de-player-fg:${theme.foreground}`,
    `--de-player-accent:${theme.accent}`,
    `--de-player-radius:${theme.radius}`,
  ].join(";");

  return `<div class="player de-player de-player--${escapeHtml(variant)}" data-de-block="player" data-de-player-style="${escapeHtml(variant)}"${idAttr} style="${style}">
  <div class="player-row">
    <p class="player-kicker" data-bind="ui.playCta">${escapeHtml(cta)}</p>
    <div class="eq" id="eq" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
  </div>
  <div class="player-progress">
    <time id="timeCurrent">0:00</time>
    <div class="seek" id="seek" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Progreso">
      <div class="seek-track"><div class="seek-fill" id="audioBar"></div></div>
    </div>
    <time id="timeDuration">0:00</time>
  </div>
  <div class="player-controls">
    <button type="button" class="btn-skip" id="btnPrev" aria-label="Anterior">
      <svg viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg>
    </button>
    <button type="button" id="btnStop" aria-label="Detener">
      <svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="1"/></svg>
    </button>
    <button type="button" class="play-btn" id="btnPlay" aria-label="Reproducir">
      <svg class="icon-play" id="iconPlay" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
      <svg class="icon-pause" id="iconPause" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>
    </button>
    <button type="button" class="btn-skip" id="btnNext" aria-label="Siguiente">
      <svg viewBox="0 0 24 24"><path d="M16 6h2v12h-2zM6 18l8.5-6L6 6v12z"/></svg>
    </button>
  </div>
  <p class="player-track-meta" id="trackMeta" hidden></p>
  <p class="audio-missing" id="audioMissing" hidden></p>
  <audio id="audioEl" preload="auto" playsinline src=""></audio>
</div>`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** Apply theme tokens onto a player root element. */
export function themeToCssVars(theme: NairiAudioTheme | undefined): Record<string, string> {
  const t = { ...DEFAULT_PLAYER_THEME, ...theme };
  return {
    "--de-player-bg": t.background,
    "--de-player-fg": t.foreground,
    "--de-player-accent": t.accent,
    "--de-player-radius": t.radius,
  };
}
