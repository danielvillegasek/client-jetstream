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

export type DeProject = {
  pid: string;
  name: string;
  slug: string;
  status: string;
  template_pid: string | null;
  public_path?: string;
  spa_path?: string;
  updated_at: string;
  html?: string;
  css?: string;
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

  listTemplates(): Promise<TableIndex<DeTemplate>> {
    return requestTable<DeTemplate>("/api/digital-events/templates?page=1&per_page=48");
  },

  createProject(body: {
    name: string;
    slug?: string;
    template_pid?: string | null;
    status?: string;
  }): Promise<DeProject> {
    return request<DeProject>("/api/digital-events/projects", { method: "POST", body });
  },

  plan(): Promise<DePlanLimits> {
    return request<DePlanLimits>("/api/digital-events/plan");
  },
};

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
