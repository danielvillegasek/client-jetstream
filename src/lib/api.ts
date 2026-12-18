import { getDeviceKey } from "@/lib/device";

const API_BASE = "";
const ACCESS_KEY = "client_jetstream.access_token";
const REFRESH_KEY = "client_jetstream.refresh_token";

export type AppCode = string;

export class ApiError extends Error {
  status: number;
  code: AppCode;
  details?: unknown;

  constructor(status: number, code: AppCode, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type Envelope<T> = {
  ok: boolean;
  code?: string;
  message?: string;
  data?: T;
  details?: unknown;
  meta?: unknown;
};

export type LoginResponse = {
  token: string;
  refresh_token?: string;
  user?: { pid: string; name: string; email: string };
};

export type Me = {
  pid: string;
  name: string;
  email: string;
  permissions?: string[];
};

export type TableIndex<T> = {
  resource: string;
  columns: unknown[];
  relations: unknown[];
  rows: T[];
  page: number;
  per_page: number;
  total_items: number;
  total_pages: number;
  sort: string;
  order: "asc" | "desc";
};

import type {
  DeAlbum,
  DeAlbumPhoto,
  DeAlbumUpdateInput,
  DeFormField,
  DeGuest,
  DeGuestCreateInput,
  DeGuestUpdateInput,
  DeInviteComposeInput,
  DeInviteComposeResult,
  DeProjectDashboard,
  DeProjectUpdateInput,
  DeSeatingLayout,
  DeSeatingPlan,
} from "@/lib/de/types";

export type DeProject = {
  pid: string;
  name: string;
  slug: string;
  mode?: string;
  status: string;
  active_from?: string | null;
  active_to?: string | null;
  max_capacity?: number;
  capacity_assigned?: number;
  capacity_confirmed?: number;
  capacity_remaining?: number | null;
  template_pid: string | null;
  public_path?: string;
  spa_path?: string;
  created_at?: string;
  updated_at: string;
  html?: string;
  css?: string;
  document?: unknown;
  rsvp_mode?: string;
  whatsapp_phone?: string | null;
  whatsapp_message?: string | null;
  invite_message?: string | null;
  form_fields?: DeFormField[];
  thumbnail_media_pid?: string | null;
  festivity?: string;
  modules?: Record<string, boolean>;
};

export type DeTemplate = {
  pid: string;
  name: string;
  description: string | null;
  is_active: boolean;
  spa_path?: string;
  updated_at: string;
  html?: string;
  css?: string;
  document?: unknown;
  params_schema?: unknown;
  thumbnail_media_pid?: string | null;
};

function getAccessToken(): string | null {
  try {
    return localStorage.getItem(ACCESS_KEY);
  } catch {
    return null;
  }
}

function getRefreshToken(): string | null {
  try {
    return localStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
}

function setSession(token: string, refresh?: string) {
  localStorage.setItem(ACCESS_KEY, token);
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
}

function clearSession() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

async function readEnvelope<T>(response: Response): Promise<Envelope<T>> {
  const text = await response.text();
  if (!text) return { ok: response.ok };
  try {
    return JSON.parse(text) as Envelope<T>;
  } catch {
    return { ok: false, code: "internal_error", message: text.slice(0, 200) };
  }
}

async function requestRefresh(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh) {
    clearSession();
    return null;
  }
  try {
    const response = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refresh, device_key: getDeviceKey() }),
    });
    const envelope = await readEnvelope<{ token: string; refresh_token?: string }>(response);
    if (!response.ok || !envelope.ok || !envelope.data?.token) {
      clearSession();
      return null;
    }
    setSession(envelope.data.token, envelope.data.refresh_token);
    return envelope.data.token;
  } catch {
    clearSession();
    return null;
  }
}

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  skipRetry?: boolean;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, skipRetry, headers, ...init } = options;
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(getAccessToken() ? { Authorization: `Bearer ${getAccessToken()}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (response.status === 401 && !skipRetry) {
    const token = await requestRefresh();
    if (token) return request<T>(path, { ...options, skipRetry: true });
  }

  const envelope = await readEnvelope<T>(response);
  if (!response.ok || !envelope.ok) {
    throw new ApiError(
      response.status,
      (envelope.code as AppCode) || "internal_error",
      envelope.message || response.statusText || "Request failed",
      envelope.details,
    );
  }
  return envelope.data as T;
}

async function uploadMultipart<T>(path: string, file: File, skipRetry = false): Promise<T> {
  const body = new FormData();
  body.append("file", file);
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      ...(getAccessToken() ? { Authorization: `Bearer ${getAccessToken()}` } : {}),
    },
    body,
  });
  if (response.status === 401 && !skipRetry) {
    const token = await requestRefresh();
    if (token) return uploadMultipart<T>(path, file, true);
  }
  const envelope = await readEnvelope<T>(response);
  if (!response.ok || !envelope.ok) {
    throw new ApiError(
      response.status,
      (envelope.code as AppCode) || "internal_error",
      envelope.message || response.statusText || "Upload failed",
      envelope.details,
    );
  }
  return envelope.data as T;
}

async function requestTable<T>(path: string): Promise<TableIndex<T>> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      ...(getAccessToken() ? { Authorization: `Bearer ${getAccessToken()}` } : {}),
    },
  });
  if (response.status === 401) {
    const token = await requestRefresh();
    if (token) return requestTable<T>(path);
  }
  const envelope = await readEnvelope<{
    resource: string;
    columns: unknown[];
    relations: unknown[];
    rows: T[];
  }>(response);
  if (!response.ok || !envelope.ok || !envelope.data) {
    throw new ApiError(
      response.status,
      (envelope.code as AppCode) || "internal_error",
      envelope.message || "Table request failed",
      envelope.details,
    );
  }
  const meta = (envelope.meta ?? {}) as Record<string, unknown>;
  return {
    ...envelope.data,
    page: Number(meta.page ?? 1),
    per_page: Number(meta.per_page ?? envelope.data.rows.length),
    total_items: Number(meta.total_items ?? envelope.data.rows.length),
    total_pages: Number(meta.total_pages ?? 1),
    sort: String(meta.sort ?? "id"),
    order: meta.order === "asc" ? "asc" : "desc",
  };
}

export const api = {
  hasSession(): boolean {
    return Boolean(getAccessToken() || getRefreshToken());
  },

  async login(email: string, password: string): Promise<LoginResponse> {
    const data = await request<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: { email, password, device_key: getDeviceKey() },
      skipRetry: true,
    });
    setSession(data.token, data.refresh_token);
    return data;
  },

  register(params: { name: string; email: string; password: string }): Promise<void> {
    return request("/api/auth/register", { method: "POST", body: params, skipRetry: true });
  },

  resendVerification(email: string): Promise<void> {
    return request("/api/auth/resend-verification-mail", {
      method: "POST",
      body: { email },
      skipRetry: true,
    });
  },

  verifyEmail(token: string): Promise<{ verified: boolean; already?: boolean }> {
    return request(`/api/auth/verify/${encodeURIComponent(token)}`, { skipRetry: true });
  },

  async completeSocialLogin(code: string): Promise<LoginResponse> {
    const data = await request<LoginResponse>("/api/auth/social/complete", {
      method: "POST",
      body: { code },
      skipRetry: true,
    });
    setSession(data.token, data.refresh_token);
    return data;
  },

  publicSettings(): Promise<Record<string, unknown>> {
    return request<Record<string, unknown>>("/api/settings/public", { skipRetry: true });
  },

  async logout(): Promise<void> {
    const refreshToken = getRefreshToken();
    clearSession();
    if (refreshToken) {
      await request("/api/auth/logout", {
        method: "POST",
        body: { refresh_token: refreshToken },
        skipRetry: true,
      }).catch(() => undefined);
    }
  },

  async restore(): Promise<string | null> {
    if (getAccessToken()) return getAccessToken();
    return requestRefresh();
  },

  me(): Promise<Me> {
    return request<Me>("/api/me");
  },

  listProjects(): Promise<TableIndex<DeProject>> {
    return requestTable<DeProject>("/api/digital-events/projects?page=1&per_page=48");
  },

  getProject(pid: string): Promise<DeProject> {
    return request<DeProject>(`/api/digital-events/projects/${encodeURIComponent(pid)}`);
  },

  getProjectDashboard(pid: string): Promise<DeProjectDashboard> {
    return request<DeProjectDashboard>(
      `/api/digital-events/projects/${encodeURIComponent(pid)}/dashboard`,
    );
  },

  listTemplates(): Promise<TableIndex<DeTemplate>> {
    return requestTable<DeTemplate>("/api/digital-events/templates?page=1&per_page=100");
  },

  getTemplate(pid: string): Promise<DeTemplate> {
    return request<DeTemplate>(`/api/digital-events/templates/${encodeURIComponent(pid)}`);
  },

  createProject(body: {
    name: string;
    slug?: string;
    template_pid?: string | null;
    status?: string;
    festivity?: string;
    modules?: Record<string, boolean>;
  }): Promise<DeProject> {
    return request<DeProject>("/api/digital-events/projects", { method: "POST", body });
  },

  updateProject(pid: string, body: DeProjectUpdateInput): Promise<DeProject> {
    return request<DeProject>(`/api/digital-events/projects/${encodeURIComponent(pid)}`, {
      method: "PATCH",
      body,
    });
  },

  composeInvite(body: DeInviteComposeInput): Promise<DeInviteComposeResult> {
    return request<DeInviteComposeResult>("/api/digital-events/compose-invite", {
      method: "POST",
      body,
    });
  },

  listGuests(projectPid: string, page = 1): Promise<TableIndex<DeGuest>> {
    return requestTable<DeGuest>(
      `/api/digital-events/projects/${encodeURIComponent(projectPid)}/guests?page=${page}&per_page=100`,
    );
  },

  async allGuests(projectPid: string): Promise<DeGuest[]> {
    const first = await api.listGuests(projectPid);
    const rows = [...first.rows];
    for (let page = 2; page <= first.total_pages; page++) {
      const next = await api.listGuests(projectPid, page);
      rows.push(...next.rows);
    }
    return rows;
  },

  createGuest(projectPid: string, body: DeGuestCreateInput): Promise<DeGuest> {
    return request<DeGuest>(
      `/api/digital-events/projects/${encodeURIComponent(projectPid)}/guests`,
      { method: "POST", body },
    );
  },

  updateGuest(projectPid: string, pid: string, body: DeGuestUpdateInput): Promise<DeGuest> {
    return request<DeGuest>(
      `/api/digital-events/projects/${encodeURIComponent(projectPid)}/guests/${encodeURIComponent(pid)}`,
      { method: "PATCH", body },
    );
  },

  deleteGuest(projectPid: string, pid: string): Promise<void> {
    return request<void>(
      `/api/digital-events/projects/${encodeURIComponent(projectPid)}/guests/${encodeURIComponent(pid)}`,
      { method: "DELETE" },
    );
  },

  sendGuest(projectPid: string, pid: string, channel: "whatsapp" | "email"): Promise<DeGuest> {
    return request<DeGuest>(
      `/api/digital-events/projects/${encodeURIComponent(projectPid)}/guests/${encodeURIComponent(pid)}/send`,
      { method: "POST", body: { channel } },
    );
  },

  getPublicAlbum(token: string): Promise<{ album: DeAlbum; photos: DeAlbumPhoto[] }> {
    return request<{ album: DeAlbum; photos: DeAlbumPhoto[] }>(
      `/api/digital-events/public/album/${encodeURIComponent(token)}`,
    );
  },

  getAlbum(projectPid: string): Promise<DeAlbum> {
    return request<DeAlbum>(`/api/digital-events/projects/${encodeURIComponent(projectPid)}/album`);
  },

  updateAlbum(projectPid: string, body: DeAlbumUpdateInput): Promise<DeAlbum> {
    return request<DeAlbum>(
      `/api/digital-events/projects/${encodeURIComponent(projectPid)}/album`,
      { method: "PATCH", body },
    );
  },

  listAlbumPhotos(projectPid: string): Promise<TableIndex<DeAlbumPhoto>> {
    return requestTable<DeAlbumPhoto>(
      `/api/digital-events/projects/${encodeURIComponent(projectPid)}/album/photos?page=1&per_page=60`,
    );
  },

  deleteAlbumPhoto(projectPid: string, photoPid: string): Promise<void> {
    return request<void>(
      `/api/digital-events/projects/${encodeURIComponent(projectPid)}/album/photos/${encodeURIComponent(photoPid)}`,
      { method: "DELETE" },
    );
  },

  getSeating(projectPid: string): Promise<DeSeatingPlan> {
    return request<DeSeatingPlan>(
      `/api/digital-events/projects/${encodeURIComponent(projectPid)}/seating`,
    );
  },

  updateSeating(projectPid: string, layout: DeSeatingLayout): Promise<DeSeatingPlan> {
    return request<DeSeatingPlan>(
      `/api/digital-events/projects/${encodeURIComponent(projectPid)}/seating`,
      { method: "PATCH", body: { layout } },
    );
  },

  plan(): Promise<DePlanLimits> {
    return request<DePlanLimits>("/api/digital-events/plan");
  },

  listMedia(params: { page?: number; per_page?: number; mime?: string } = {}): Promise<
    TableIndex<MediaItem>
  > {
    const q = new URLSearchParams();
    q.set("page", String(params.page ?? 1));
    q.set("per_page", String(params.per_page ?? 24));
    if (params.mime) q.set("mime", params.mime);
    return requestTable<MediaItem>(`/api/media?${q.toString()}`);
  },

  uploadMedia(file: File): Promise<MediaItem> {
    return uploadMultipart<MediaItem>("/api/media", file);
  },

  searchSharedResources(q = "", page = 1, perPage = 36): Promise<SharedResourcePage> {
    const query = new URLSearchParams();
    if (q.trim()) query.set("q", q.trim());
    query.set("page", String(page));
    query.set("per_page", String(perPage));
    return request<SharedResourcePage>(`/api/shared-resources?${query.toString()}`);
  },
};

export type SharedResourcePage = {
  rows: SharedResourceItem[];
  page: number;
  per_page: number;
  total: number;
};

export type SharedResourceItem = {
  pid: string;
  title: string;
  labels: string[];
  kind: string;
  published: boolean;
  media_pid: string;
  url: string;
  thumb_url: string;
  score: number;
};

export type MediaItem = {
  pid: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  url: string;
  width?: number | null;
  height?: number | null;
};

/** Absolute media URL for iframe/srcdoc embeds. */
export function absoluteMediaUrl(pid: string, size: "thumb" | "medium" | "original" = "original"): string {
  const path = `/media/${encodeURIComponent(pid)}?size=${size}`;
  if (typeof window === "undefined") return path;
  return new URL(path, window.location.origin).href;
}

export type DePlanLimits = {
  plan: string;
  max_projects: number;
  max_templates: number;
  max_album_bytes: number;
  projects_used: number;
  templates_used: number;
  unlimited: boolean;
};

export { clearSession, getAccessToken };
