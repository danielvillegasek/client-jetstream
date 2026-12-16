const KEY = "client_jetstream.device_key";

/** Stable per-browser install id for login sessions. */
export function getDeviceKey(): string {
  try {
    const existing = localStorage.getItem(KEY);
    if (existing) return existing;
    const next =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(KEY, next);
    return next;
  } catch {
    return "anonymous-device";
  }
}
