import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  LayoutTemplate,
  LogOut,
  Plus,
  Search,
  Sparkles,
  CalendarDays,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "@/hooks/use-auth";
import { ApiError, api, type DeProject, type DeTemplate } from "@/lib/api";
import { cn } from "@/lib/utils";

type Tab = "events" | "templates";

function thumbGradient(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const a = 20 + (h % 40);
  const b = 180 + ((h >> 3) % 60);
  return `linear-gradient(145deg, hsl(${a} 55% 42%), hsl(${b} 45% 28%))`;
}

function DesignCard({
  title,
  subtitle,
  seed,
  badge,
  href,
  onClick,
}: {
  title: string;
  subtitle?: string;
  seed: string;
  badge?: string;
  href?: string;
  onClick?: () => void;
}) {
  const inner = (
    <>
      <div
        className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-[var(--color-line)] shadow-[0_12px_40px_rgba(11,18,32,0.08)] transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_24px_60px_rgba(11,18,32,0.14)]"
        style={{ background: thumbGradient(seed) }}
      >
        <div className="absolute inset-0 canvas-dots opacity-40" />
        <div className="absolute inset-3 rounded-xl border border-white/15 bg-white/8 p-3 backdrop-blur-[2px]">
          <div className="h-1.5 w-12 rounded-full bg-[var(--color-lime)]" />
          <div className="mt-3 space-y-1.5">
            <div className="h-2 w-[70%] rounded-full bg-white/35" />
            <div className="h-2 w-[45%] rounded-full bg-white/20" />
          </div>
        </div>
        {badge ? (
          <span className="absolute top-3 right-3 rounded-full bg-black/35 px-2 py-0.5 text-[10px] font-medium tracking-wide text-white uppercase backdrop-blur">
            {badge}
          </span>
        ) : null}
      </div>
      <div className="mt-3 px-0.5">
        <p className="truncate text-sm font-semibold text-[var(--color-ink)]">{title}</p>
        {subtitle ? (
          <p className="truncate text-xs text-[var(--color-muted)]">{subtitle}</p>
        ) : null}
      </div>
    </>
  );

  const className = "group block text-left";
  if (href) {
    return (
      <a className={className} href={href} target="_blank" rel="noreferrer">
        {inner}
      </a>
    );
  }
  return (
    <button type="button" className={className} onClick={onClick}>
      {inner}
    </button>
  );
}

/** Canva / Google Stitch–style studio: top chrome only, design grid, no sidebar. */
export function StudioPage() {
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("events");
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);

  const projectsQuery = useQuery({
    queryKey: ["de-projects"],
    queryFn: () => api.listProjects(),
  });
  const templatesQuery = useQuery({
    queryKey: ["de-templates"],
    queryFn: () => api.listTemplates(),
  });
  const planQuery = useQuery({
    queryKey: ["de-plan"],
    queryFn: () => api.plan(),
  });

  const createMutation = useMutation({
    mutationFn: async (template?: DeTemplate) => {
      const stamp = Date.now().toString(36);
      return api.createProject({
        name: template ? `${template.name}` : `Nuevo evento ${stamp}`,
        template_pid: template?.pid ?? null,
        status: "draft",
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["de-projects"] });
      await queryClient.invalidateQueries({ queryKey: ["de-plan"] });
      setTab("events");
      setCreating(false);
    },
    onError: () => setCreating(false),
  });

  const plan = planQuery.data;
  const canCreateEvent =
    !plan || plan.unlimited || plan.max_projects < 0 || plan.projects_used < plan.max_projects;
  const createError =
    createMutation.error instanceof ApiError
      ? createMutation.error.message
      : createMutation.isError
        ? "No se pudo crear el evento."
        : null;

  const projects = projectsQuery.data?.rows ?? [];
  const templates = templatesQuery.data?.rows ?? [];

  const filteredProjects = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(needle) ||
        p.slug.toLowerCase().includes(needle) ||
        p.status.toLowerCase().includes(needle),
    );
  }, [projects, q]);

  const filteredTemplates = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return templates;
    return templates.filter(
      (t) =>
        t.name.toLowerCase().includes(needle) ||
        (t.description ?? "").toLowerCase().includes(needle),
    );
  }, [templates, q]);

  function startBlank() {
    setCreating(true);
    createMutation.mutate(undefined);
  }

  function startFromTemplate(t: DeTemplate) {
    setCreating(true);
    createMutation.mutate(t);
  }

  return (
    <div className="min-h-dvh bg-[var(--color-paper)]">
      <header className="sticky top-0 z-30 border-b border-[var(--color-line)] bg-[var(--color-paper)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-3 px-4 sm:px-6">
          <Link to="/" className="font-display shrink-0 text-lg font-extrabold tracking-tight">
            Jetstream
          </Link>

          <div className="mx-auto hidden w-full max-w-md items-center gap-2 rounded-full border border-[var(--color-line)] bg-white px-3 py-1.5 sm:flex">
            <Search className="size-4 text-[var(--color-muted)]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tab === "events" ? "Buscar eventos…" : "Buscar plantillas…"}
              className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--color-muted)]"
            />
          </div>

          <nav className="ml-auto flex items-center gap-1 rounded-full border border-[var(--color-line)] bg-white p-1 text-sm">
            <TabButton
              active={tab === "events"}
              onClick={() => setTab("events")}
              icon={<CalendarDays className="size-3.5" />}
              label="Eventos"
            />
            <TabButton
              active={tab === "templates"}
              onClick={() => setTab("templates")}
              icon={<LayoutTemplate className="size-3.5" />}
              label="Plantillas"
            />
          </nav>

          <button
            type="button"
            onClick={startBlank}
            disabled={!canCreateEvent || creating || createMutation.isPending}
            title={
              canCreateEvent
                ? "Crear evento"
                : `Plan ${plan?.plan ?? "free"}: límite de eventos alcanzado`
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[var(--color-ink-soft)] disabled:opacity-60"
          >
            <Plus className="size-4" />
            <span className="hidden sm:inline">Crear</span>
          </button>

          <div className="flex items-center gap-2">
            <div
              className="flex size-8 items-center justify-center rounded-full bg-[var(--color-ink)] text-xs font-semibold text-[var(--color-lime)]"
              title={user?.email}
            >
              {(user?.name || user?.email || "?").slice(0, 1).toUpperCase()}
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              className="rounded-full p-2 text-[var(--color-muted)] hover:bg-white hover:text-[var(--color-ink)]"
              aria-label="Salir"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <div className="pointer-events-none absolute inset-0 canvas-dots opacity-50" />

        <div className="relative mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.16em] text-[var(--color-lime-deep)] uppercase">
              <Sparkles className="size-3.5" />
              Estudio
            </p>
            <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {tab === "events" ? "Tus eventos" : "Plantillas"}
            </h1>
            <p className="mt-1 max-w-xl text-sm text-[var(--color-muted)]">
              {tab === "events"
                ? "Lienzo abierto al estilo Canva: elige un diseño o crea uno nuevo."
                : "Galería tipo Stitch — arranca desde una plantilla y personalízala."}
            </p>
            {plan ? (
              <p className="mt-2 text-xs text-[var(--color-gold-deep)]">
                Plan <strong className="font-semibold uppercase">{plan.plan}</strong>
                {plan.unlimited
                  ? " · sin límites"
                  : ` · eventos ${plan.projects_used}/${plan.max_projects < 0 ? "∞" : plan.max_projects} · plantillas ${plan.templates_used}/${plan.max_templates < 0 ? "∞" : plan.max_templates} · álbum ${(plan.max_album_bytes / (1024 * 1024)).toFixed(0)} MB`}
              </p>
            ) : null}
          </div>
          <p className="text-xs text-[var(--color-muted)]">
            {tab === "events"
              ? `${filteredProjects.length} diseño${filteredProjects.length === 1 ? "" : "s"}`
              : `${filteredTemplates.length} plantilla${filteredTemplates.length === 1 ? "" : "s"}`}
          </p>
        </div>

        {tab === "events" ? (
          <EventsGrid
            loading={projectsQuery.isLoading}
            error={projectsQuery.isError}
            errorDetail={
              projectsQuery.error instanceof ApiError
                ? projectsQuery.error.message
                : undefined
            }
            rows={filteredProjects}
            onCreate={startBlank}
            creating={creating || createMutation.isPending}
            canCreate={canCreateEvent}
          />
        ) : (
          <TemplatesGrid
            loading={templatesQuery.isLoading}
            error={templatesQuery.isError}
            errorDetail={
              templatesQuery.error instanceof ApiError
                ? templatesQuery.error.message
                : undefined
            }
            rows={filteredTemplates}
            onUse={startFromTemplate}
            creating={creating || createMutation.isPending}
            canCreate={canCreateEvent}
          />
        )}

        {createError ? (
          <p className="relative mt-6 rounded-xl bg-[var(--color-coral)]/10 px-4 py-3 text-sm text-[var(--color-coral)]">
            {createError}
          </p>
        ) : null}
      </main>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition",
        active
          ? "bg-[var(--color-ink)] text-white"
          : "text-[var(--color-muted)] hover:text-[var(--color-ink)]",
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function EventsGrid({
  loading,
  error,
  errorDetail,
  rows,
  onCreate,
  creating,
  canCreate,
}: {
  loading: boolean;
  error: boolean;
  errorDetail?: string;
  rows: DeProject[];
  onCreate: () => void;
  creating: boolean;
  canCreate: boolean;
}) {
  if (loading) return <GridSkeleton />;
  if (error) {
    return (
      <p className="relative text-sm text-[var(--color-coral)]">
        {errorDetail || "No se pudieron cargar los eventos."}
      </p>
    );
  }

  return (
    <motion.div
      layout
      className="relative grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
    >
      <button
        type="button"
        onClick={onCreate}
        disabled={!canCreate || creating}
        className="group flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--color-ink)]/25 bg-white/50 text-[var(--color-ink)] transition hover:border-[var(--color-ink)] hover:bg-white disabled:opacity-60"
      >
        <span className="flex size-10 items-center justify-center rounded-full bg-[var(--color-lime)]">
          <Plus className="size-5" />
        </span>
        <span className="text-sm font-semibold">
          {canCreate ? "Nuevo evento" : "Límite del plan"}
        </span>
      </button>
      {rows.map((p) => (
        <DesignCard
          key={p.pid}
          title={p.name}
          subtitle={`${p.status} · ${p.slug}`}
          seed={p.pid}
          badge={p.status}
          href={p.public_path || `/e/${p.slug}`}
        />
      ))}
    </motion.div>
  );
}

function TemplatesGrid({
  loading,
  error,
  errorDetail,
  rows,
  onUse,
  creating,
  canCreate,
}: {
  loading: boolean;
  error: boolean;
  errorDetail?: string;
  rows: DeTemplate[];
  onUse: (t: DeTemplate) => void;
  creating: boolean;
  canCreate: boolean;
}) {
  if (loading) return <GridSkeleton />;
  if (error) {
    return (
      <p className="relative text-sm text-[var(--color-coral)]">
        {errorDetail || "No se pudieron cargar las plantillas."}
      </p>
    );
  }

  return (
    <motion.div
      layout
      className="relative grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
    >
      {rows.map((t) => (
        <DesignCard
          key={t.pid}
          title={t.name}
          subtitle={t.description || "Plantilla"}
          seed={t.pid}
          badge={t.is_active ? "lista" : "off"}
          onClick={() => {
            if (!creating && canCreate) onUse(t);
          }}
        />
      ))}
    </motion.div>
  );
}

function GridSkeleton() {
  return (
    <div className="relative grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[3/4] rounded-2xl bg-[var(--color-ink)]/8" />
          <div className="mt-3 h-3 w-2/3 rounded bg-[var(--color-ink)]/8" />
        </div>
      ))}
    </div>
  );
}
