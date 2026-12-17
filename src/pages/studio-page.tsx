import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { InviteHtmlPreview } from "@/components/invite-html-preview";
import { useAuth } from "@/hooks/use-auth";
import { ApiError, api, type DePlanLimits, type DeProject, type DeTemplate } from "@/lib/api";
import { cn } from "@/lib/utils";

type Tab = "home" | "templates";

type TemplateCategoryId =
  | "all"
  | "blank"
  | "boda"
  | "xv"
  | "baby"
  | "corp"
  | "grad"
  | "cumple"
  | "otros";

const CATEGORIES: Array<{
  id: TemplateCategoryId;
  label: string;
  icon: string;
  tint: string;
}> = [
  { id: "all", label: "Todas", icon: "ri-apps-line", tint: "bg-white text-[var(--color-ink)] border border-[var(--color-line)]" },
  { id: "blank", label: "En blanco", icon: "ri-add-line", tint: "bg-[var(--color-ink)] text-white" },
  { id: "boda", label: "Boda", icon: "ri-hearts-line", tint: "bg-[var(--color-blush)] text-[var(--color-ink)]" },
  { id: "xv", label: "XV años", icon: "ri-sparkling-2-line", tint: "bg-[var(--color-gold)] text-white" },
  { id: "cumple", label: "Cumpleaños", icon: "ri-cake-3-line", tint: "bg-[var(--color-coral)]/15 text-[var(--color-coral)]" },
  { id: "baby", label: "Baby", icon: "ri-bear-smile-line", tint: "bg-[#ddd4f0] text-[var(--color-ink)]" },
  { id: "corp", label: "Corp / Posada", icon: "ri-building-line", tint: "bg-[#2a2040] text-white" },
  { id: "grad", label: "Graduación", icon: "ri-graduation-cap-line", tint: "bg-[var(--color-sage)] text-white" },
  { id: "otros", label: "Más", icon: "ri-more-line", tint: "bg-[var(--color-champagne)] text-[var(--color-gold-deep)]" },
];

const CATEGORY_ORDER: TemplateCategoryId[] = [
  "boda",
  "xv",
  "cumple",
  "baby",
  "corp",
  "grad",
  "blank",
  "otros",
];

function inferTemplateCategory(t: DeTemplate): Exclude<TemplateCategoryId, "all"> {
  const s = `${t.name} ${t.description ?? ""}`.toLowerCase();
  if (/blanco|blank|lienzo vacío|html en blanco/.test(s)) return "blank";
  if (/boda|wedding|novia|novio/.test(s)) return "boda";
  if (/\bxv\b|15 a[nñ]os|quince|ximena|valeria/.test(s)) return "xv";
  if (/baby|shower|bautizo/.test(s)) return "baby";
  if (/gradu|egreso/.test(s)) return "grad";
  if (
    /cumple|aniversario|spiderman|hello kitty|teen|edad|fiesta|celebraci[oó]n/.test(s)
  ) {
    return "cumple";
  }
  if (/posada|empresarial|corp|despedida|oficina/.test(s)) return "corp";
  return "otros";
}

/** Demote drafts / E2E / untitled noise so the catalog stays clean. */
function isNoiseTemplate(t: DeTemplate): boolean {
  const name = t.name.trim().toLowerCase();
  return (
    /^(e2e|test|tmp|draft|save)\b/.test(name) ||
    /\be2e\b/.test(name) ||
    /^save\s+[0-9a-f]/i.test(t.name) ||
    name.length <= 3
  );
}

function sortTemplates(rows: DeTemplate[]): DeTemplate[] {
  return [...rows].sort((a, b) => {
    const na = isNoiseTemplate(a) ? 1 : 0;
    const nb = isNoiseTemplate(b) ? 1 : 0;
    if (na !== nb) return na - nb;
    const ca = CATEGORY_ORDER.indexOf(inferTemplateCategory(a));
    const cb = CATEGORY_ORDER.indexOf(inferTemplateCategory(b));
    if (ca !== cb) return ca - cb;
    return a.name.localeCompare(b.name, "es");
  });
}

function categoryLabel(id: TemplateCategoryId): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

function relativeEdit(iso: string): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "Reciente";
  const mins = Math.max(1, Math.round((Date.now() - t) / 60000));
  if (mins < 60) return `Editado hace ${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `Editado hace ${hours} h`;
  return `Editado hace ${Math.round(hours / 24)} d`;
}

/** Studio home — Canva-like open canvas, Jetstream palette (no purple clone). */
export function StudioPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("home");
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<TemplateCategoryId>("all");
  const [preview, setPreview] = useState<DeTemplate | null>(null);
  const [showPlans, setShowPlans] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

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
    mutationFn: async (input?: { template?: DeTemplate; name?: string }) => {
      const stamp = Date.now().toString(36);
      return api.createProject({
        name: input?.name || (input?.template ? input.template.name : `Nuevo evento ${stamp}`),
        template_pid: input?.template?.pid ?? null,
        status: "draft",
      });
    },
    onSuccess: async (project) => {
      await queryClient.invalidateQueries({ queryKey: ["de-projects"] });
      await queryClient.invalidateQueries({ queryKey: ["de-plan"] });
      setPreview(null);
      setCreateError(null);
      void navigate(`/app/design/${project.pid}`);
    },
    onError: (err) => {
      setCreateError(err instanceof ApiError ? err.message : "No se pudo crear el evento.");
      if (err instanceof ApiError && err.code === "forbidden") setShowPlans(true);
    },
  });

  const plan = planQuery.data;
  const canCreate =
    !plan || plan.unlimited || plan.max_projects < 0 || plan.projects_used < plan.max_projects;
  const projects = projectsQuery.data?.rows ?? [];
  const templates = templatesQuery.data?.rows ?? [];

  const filteredProjects = useMemo(() => filterRows(projects, q), [projects, q]);
  const curatedTemplates = useMemo(() => {
    const sorted = sortTemplates(filterTemplates(templates, q));
    if (category === "all") return sorted.filter((t) => !isNoiseTemplate(t));
    return sorted.filter(
      (t) => !isNoiseTemplate(t) && inferTemplateCategory(t) === category,
    );
  }, [templates, q, category]);

  const templateGroups = useMemo(() => {
    const map = new Map<Exclude<TemplateCategoryId, "all">, DeTemplate[]>();
    for (const t of curatedTemplates) {
      const id = inferTemplateCategory(t);
      const list = map.get(id) ?? [];
      list.push(t);
      map.set(id, list);
    }
    return CATEGORY_ORDER.map((id) => ({
      id,
      label: categoryLabel(id),
      items: map.get(id) ?? [],
    })).filter((g) => g.items.length > 0);
  }, [curatedTemplates]);

  const homeTemplates = useMemo(() => {
    // Featured strip: one pass in category order, max 10 polished templates.
    return curatedTemplates.slice(0, 10);
  }, [curatedTemplates]);

  function tryCreate(input?: { template?: DeTemplate; name?: string }) {
    setCreateError(null);
    if (!canCreate) {
      setShowPlans(true);
      return;
    }
    createMutation.mutate(input);
  }

  const gridClass =
    "mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7";

  return (
    <div className="min-h-dvh bg-white text-[var(--color-ink)]">
      <header className="sticky top-0 z-40 border-b border-[var(--color-line)] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link to="/app" className="font-display text-xl font-semibold tracking-tight">
            Jetstream
          </Link>
          <div className="ml-auto flex items-center gap-2">
            {!plan?.unlimited ? (
              <button
                type="button"
                onClick={() => setShowPlans(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-3.5 py-2 text-xs font-semibold text-[var(--color-champagne)] transition hover:bg-[var(--color-ink-soft)]"
              >
                <i className="ri-vip-crown-2-line text-sm text-[var(--color-gold)]" aria-hidden />
                Mejorar plan
              </button>
            ) : null}
            <div
              className="flex size-8 items-center justify-center rounded-full bg-[var(--color-blush)] text-xs font-bold text-[var(--color-ink)]"
              title={user?.email}
            >
              {(user?.name || user?.email || "?").slice(0, 1).toUpperCase()}
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              className="rounded-full p-2 text-[var(--color-muted)] hover:bg-[var(--color-champagne)]"
              aria-label="Salir"
            >
              <i className="ri-logout-box-r-line text-lg" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Canva-style */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#eef2ff_0%,#f5f3ff_40%,#ffffff_100%)]" />
        <div className="pointer-events-none absolute -top-20 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(124,92,191,0.2),transparent_70%)]" />

        <div className="relative mx-auto max-w-[720px] px-4 pt-9 pb-5 text-center sm:pt-12 sm:pb-6">
          <h1 className="font-display text-[1.85rem] font-semibold tracking-tight text-[var(--color-ink)] sm:text-4xl">
            {tab === "templates" ? "¿Qué vamos a diseñar hoy?" : "¿Qué invitaremos hoy?"}
          </h1>
          <div className="mt-4 inline-flex rounded-full border border-[var(--color-line)] bg-white p-1 text-sm shadow-sm">
            <TabPill
              active={tab === "home"}
              onClick={() => {
                setTab("home");
                setCategory("all");
              }}
              label="Inicio"
            />
            <TabPill
              active={tab === "templates"}
              onClick={() => setTab("templates")}
              label="Plantillas"
            />
          </div>
          <div className="mx-auto mt-4 flex w-full max-w-xl items-center gap-2 rounded-full border border-[var(--color-line)] bg-white px-4 py-3 shadow-[0_8px_30px_rgba(61,47,92,0.08)]">
            <i className="ri-search-line text-lg text-[var(--color-muted)]" aria-hidden />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={
                tab === "templates"
                  ? "Busca plantillas de boda, XV, cumpleaños…"
                  : "Busca eventos, plantillas o estilos…"
              }
              className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--color-muted)]"
            />
            {q ? (
              <button
                type="button"
                onClick={() => setQ("")}
                className="rounded-full p-1 text-[var(--color-muted)] hover:bg-[var(--color-champagne)]"
                aria-label="Limpiar búsqueda"
              >
                <i className="ri-close-line text-lg" />
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-[1440px] px-4 pb-14 sm:px-6 lg:px-8">
        {/* Filter pills — never clipped */}
        <div className="flex items-center gap-2 overflow-x-auto py-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {category !== "all" || q ? (
            <button
              type="button"
              onClick={() => {
                setCategory("all");
                setQ("");
              }}
              className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-line)] bg-white text-[var(--color-ink)] shadow-sm transition hover:border-[var(--color-gold)]"
              aria-label="Limpiar filtros"
            >
              <i className="ri-close-line text-lg" />
            </button>
          ) : null}
          {CATEGORIES.filter((c) => c.id !== "blank").map((c) => {
            const active = category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCategory(c.id);
                  setTab("templates");
                }}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition",
                  active
                    ? "border-[var(--color-ink)] bg-[var(--color-ink)] text-white shadow-sm"
                    : "border-[var(--color-line)] bg-white text-[var(--color-ink)] hover:border-[var(--color-gold)] hover:bg-[var(--color-champagne)]/40",
                )}
              >
                <i className={c.icon} aria-hidden />
                {c.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => tryCreate({ name: "Evento en blanco" })}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-dashed border-[var(--color-ink)]/25 bg-white px-3.5 py-2 text-xs font-semibold text-[var(--color-ink)] transition hover:border-[var(--color-gold)]"
          >
            <i className="ri-add-line" aria-hidden />
            En blanco
          </button>
        </div>

        {tab === "home" ? (
          <section className="mt-4">
            <SectionHead
              title="Seguir diseñando"
              actionLabel="Ver plantillas"
              onAction={() => setTab("templates")}
            />
            {projectsQuery.isLoading ? (
              <GridSkeleton className={gridClass} />
            ) : projectsQuery.isError ? (
              <ErrorNote
                text={
                  projectsQuery.error instanceof ApiError
                    ? projectsQuery.error.message
                    : "No se pudieron cargar tus eventos."
                }
              />
            ) : (
              <div className={gridClass}>
                <CreateTile
                  disabled={!canCreate || createMutation.isPending}
                  onClick={() => tryCreate({ name: "Nuevo evento" })}
                  label={canCreate ? "Crear desde cero" : "Límite del plan"}
                />
                {filteredProjects.map((p) => (
                  <ProjectCard
                    key={p.pid}
                    project={p}
                    onOpen={() => void navigate(`/app/design/${p.pid}`)}
                  />
                ))}
              </div>
            )}

            <SectionHead
              title="Plantillas para empezar"
              actionLabel="Ver todas"
              onAction={() => {
                setCategory("all");
                setTab("templates");
              }}
              className="mt-12"
            />
            <div className={gridClass}>
              <CreateTile
                disabled={!canCreate || createMutation.isPending}
                onClick={() => tryCreate({ name: "Nuevo evento" })}
                label="Crear desde cero"
              />
              {homeTemplates.map((t) => (
                <TemplateCard key={t.pid} template={t} onOpen={() => setPreview(t)} compact />
              ))}
            </div>
          </section>
        ) : (
          <section className="mt-2">
            <SectionHead
              title={
                category === "all"
                  ? "Plantillas para empezar"
                  : `Plantillas · ${categoryLabel(category)}`
              }
            />
            {templatesQuery.isLoading ? (
              <GridSkeleton className={gridClass} />
            ) : templatesQuery.isError ? (
              <ErrorNote
                text={
                  templatesQuery.error instanceof ApiError
                    ? templatesQuery.error.message
                    : "No se pudieron cargar las plantillas."
                }
              />
            ) : curatedTemplates.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed border-[var(--color-line)] bg-[var(--color-champagne)]/30 px-6 py-12 text-center">
                <p className="text-sm text-[var(--color-muted)]">No hay plantillas en esta categoría.</p>
                <button
                  type="button"
                  onClick={() => setCategory("all")}
                  className="mt-3 text-sm font-semibold text-[var(--color-gold-deep)] hover:underline"
                >
                  Ver todas
                </button>
              </div>
            ) : category === "all" && !q.trim() ? (
              <div className="mt-2 space-y-10">
                <div className={gridClass}>
                  <CreateTile
                    disabled={!canCreate || createMutation.isPending}
                    onClick={() => tryCreate({ name: "Nuevo evento" })}
                    label="Crear desde cero"
                  />
                  {homeTemplates.slice(0, 11).map((t) => (
                    <TemplateCard key={t.pid} template={t} onOpen={() => setPreview(t)} compact />
                  ))}
                </div>
                {templateGroups.map((group) => (
                  <div key={group.id}>
                    <div className="mb-3 flex items-end justify-between gap-2">
                      <h3 className="text-base font-semibold tracking-tight">{group.label}</h3>
                      <button
                        type="button"
                        onClick={() => setCategory(group.id)}
                        className="text-xs font-semibold text-[var(--color-gold-deep)] hover:underline"
                      >
                        Ver todo
                      </button>
                    </div>
                    <div className={gridClass}>
                      {group.items.slice(0, 12).map((t) => (
                        <TemplateCard key={t.pid} template={t} onOpen={() => setPreview(t)} compact />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className={gridClass}>
                <CreateTile
                  disabled={!canCreate || createMutation.isPending}
                  onClick={() => tryCreate({ name: "Nuevo evento" })}
                  label="Crear desde cero"
                />
                {curatedTemplates.map((t) => (
                  <TemplateCard key={t.pid} template={t} onOpen={() => setPreview(t)} compact />
                ))}
              </div>
            )}
          </section>
        )}

        {createError ? (
          <p className="mt-6 rounded-2xl bg-[var(--color-coral)]/10 px-4 py-3 text-sm text-[var(--color-coral)]">
            {createError}
          </p>
        ) : null}
      </main>

      <AnimatePresence>
        {preview ? (
          <TemplatePreviewModal
            template={preview}
            similar={curatedTemplates.filter((t) => t.pid !== preview.pid).slice(0, 6)}
            busy={createMutation.isPending}
            canCreate={canCreate}
            onClose={() => setPreview(null)}
            onUse={() => tryCreate({ template: preview })}
            onPickSimilar={setPreview}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {showPlans && plan ? (
          <PlansModal plan={plan} onClose={() => setShowPlans(false)} />
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function filterRows(rows: DeProject[], q: string) {
  const needle = q.trim().toLowerCase();
  if (!needle) return rows;
  return rows.filter(
    (p) =>
      p.name.toLowerCase().includes(needle) ||
      p.slug.toLowerCase().includes(needle) ||
      p.status.toLowerCase().includes(needle),
  );
}

function filterTemplates(rows: DeTemplate[], q: string) {
  const needle = q.trim().toLowerCase();
  if (!needle) return rows;
  return rows.filter(
    (t) =>
      t.name.toLowerCase().includes(needle) ||
      (t.description ?? "").toLowerCase().includes(needle),
  );
}

function TabPill({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full px-5 py-2 text-sm font-medium transition",
        active
          ? "bg-[var(--color-ink)] text-white shadow-sm"
          : "text-[var(--color-muted)] hover:bg-[var(--color-champagne)]/50 hover:text-[var(--color-ink)]",
      )}
    >
      {label}
    </button>
  );
}

function SectionHead({
  title,
  actionLabel,
  onAction,
  className,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <div className={cn("flex items-end justify-between gap-3", className)}>
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="text-sm font-medium text-[var(--color-gold-deep)] hover:underline"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

function CreateTile({
  onClick,
  disabled,
  label,
}: {
  onClick: () => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="group flex aspect-[3/4] flex-col items-center justify-center gap-2.5 rounded-xl border border-[var(--color-line)] bg-[#f3f0f8] transition hover:-translate-y-0.5 hover:border-[var(--color-gold)] hover:bg-white hover:shadow-[0_12px_28px_rgba(61,47,92,0.1)] disabled:opacity-50"
    >
      <span className="flex size-10 items-center justify-center rounded-full bg-white text-[var(--color-ink)] shadow-sm transition group-hover:bg-[var(--color-ink)] group-hover:text-white">
        <i className="ri-add-line text-xl" aria-hidden />
      </span>
      <span className="px-2 text-center text-xs font-semibold text-[var(--color-ink)]">{label}</span>
    </button>
  );
}

function ProjectCard({ project, onOpen }: { project: DeProject; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="group text-left">
      <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-[var(--color-line)] bg-[#1a1228] shadow-[0_4px_16px_rgba(61,47,92,0.06)] transition duration-200 group-hover:-translate-y-0.5 group-hover:shadow-[0_14px_32px_rgba(61,47,92,0.14)]">
        <InviteHtmlPreview
          html={project.html}
          css={project.css}
          document={project.document}
          thumbnailMediaPid={project.thumbnail_media_pid}
          updatedAt={project.updated_at}
          title={project.name}
          className="absolute inset-0"
          fit="cover"
        />
        <span className="absolute top-2 right-2 rounded-full bg-black/45 px-2 py-0.5 text-[9px] font-semibold tracking-wide text-white uppercase backdrop-blur">
          {project.status}
        </span>
      </div>
      <p className="mt-1.5 truncate text-xs font-semibold">{project.name}</p>
      <p className="truncate text-[11px] text-[var(--color-muted)]">{relativeEdit(project.updated_at)}</p>
    </button>
  );
}

function TemplateCard({
  template,
  onOpen,
  compact = false,
}: {
  template: DeTemplate;
  onOpen: () => void;
  compact?: boolean;
}) {
  return (
    <button type="button" onClick={onOpen} className="group text-left" title={template.name}>
      <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-[var(--color-line)] bg-[#1a1228] shadow-[0_4px_16px_rgba(61,47,92,0.06)] transition duration-200 group-hover:-translate-y-0.5 group-hover:shadow-[0_14px_32px_rgba(61,47,92,0.14)]">
        <InviteHtmlPreview
          html={template.html}
          css={template.css}
          document={template.document}
          thumbnailMediaPid={template.thumbnail_media_pid}
          updatedAt={template.updated_at}
          title={template.name}
          className="absolute inset-0"
          fit="cover"
        />
        <span className="pointer-events-none absolute inset-0 opacity-0 transition group-hover:opacity-100">
          <span className="absolute inset-0 bg-black/10" />
          <span className="absolute inset-x-2 bottom-2 truncate rounded-lg bg-white/95 px-2 py-1.5 text-center text-[10px] font-semibold text-[var(--color-ink)] shadow-sm">
            {template.name}
          </span>
        </span>
      </div>
      {compact ? null : (
        <>
          <p className="mt-1.5 truncate text-xs font-semibold">{template.name}</p>
          <p className="truncate text-[11px] text-[var(--color-muted)]">
            {categoryLabel(inferTemplateCategory(template))}
          </p>
        </>
      )}
    </button>
  );
}

function TemplatePreviewModal({
  template,
  similar,
  busy,
  canCreate,
  onClose,
  onUse,
  onPickSimilar,
}: {
  template: DeTemplate;
  similar: DeTemplate[];
  busy: boolean;
  canCreate: boolean;
  onClose: () => void;
  onUse: () => void;
  onPickSimilar: (t: DeTemplate) => void;
}) {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-ink)]/45 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        className="relative max-h-[90dvh] w-full max-w-4xl overflow-auto rounded-[1.5rem] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-10 flex size-9 items-center justify-center rounded-full bg-[var(--color-champagne)] text-[var(--color-ink)]"
          aria-label="Cerrar"
        >
          <i className="ri-close-line text-xl" />
        </button>
        <div className="grid gap-0 md:grid-cols-[1.15fr_0.85fr]">
          <div className="relative min-h-[320px] bg-[var(--color-champagne)] md:min-h-[440px]">
            <div className="mx-auto flex h-full max-w-[280px] items-center justify-center p-6">
              <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[1.4rem] border border-[var(--color-line)] shadow-[0_24px_60px_rgba(61,47,92,0.18)]">
                <InviteHtmlPreview
                  html={template.html}
                  css={template.css}
                  document={template.document}
                  thumbnailMediaPid={template.thumbnail_media_pid}
                  updatedAt={template.updated_at}
                  title={template.name}
                  className="absolute inset-0"
                  fit="cover"
                />
              </div>
            </div>
          </div>
          <div className="flex flex-col p-6 sm:p-8">
            <h3 className="font-display text-3xl font-semibold tracking-tight">{template.name}</h3>
            <p className="mt-2 text-sm text-[var(--color-muted)]">
              {template.description || "Plantilla de invitación digital · personalizable"}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={onUse}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[var(--color-ink)] px-4 py-3 text-sm font-semibold text-[var(--color-champagne)] disabled:opacity-60"
            >
              {busy ? <i className="ri-loader-4-line animate-spin" /> : <i className="ri-magic-line" />}
              {canCreate ? "Personalizar plantilla" : "Mejorar plan para usar"}
            </button>
            <div className="mt-8">
              <p className="text-sm font-semibold">Más contenido similar</p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {similar.map((t) => (
                  <button
                    key={t.pid}
                    type="button"
                    onClick={() => onPickSimilar(t)}
                    className="relative aspect-square overflow-hidden rounded-xl border border-[var(--color-line)]"
                    title={t.name}
                  >
                    <InviteHtmlPreview
                      html={t.html}
                      css={t.css}
                      document={t.document}
                      thumbnailMediaPid={t.thumbnail_media_pid}
                      updatedAt={t.updated_at}
                      title={t.name}
                      className="absolute inset-0"
                      fit="cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function PlansModal({ plan, onClose }: { plan: DePlanLimits; onClose: () => void }) {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-ink)]/45 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12 }}
        className="grid w-full max-w-3xl overflow-hidden rounded-[1.5rem] bg-white shadow-2xl md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-7 sm:p-8">
          <p className="text-xs font-medium tracking-[0.18em] text-[var(--color-gold-deep)] uppercase">
            Planes Jetstream
          </p>
          <h3 className="font-display mt-2 text-3xl font-semibold tracking-tight">
            Desbloquea más eventos
          </h3>
          <ul className="mt-5 space-y-2.5 text-sm text-[var(--color-ink-soft)]">
            {[
              "Más de 1 evento activo",
              "Plantillas propias ilimitadas",
              "Más espacio en álbum de fotos",
              "Prioridad en soporte",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <i className="ri-checkbox-circle-fill mt-0.5 text-[var(--color-gold)]" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-2xl border border-[var(--color-line)] bg-[var(--color-champagne)]/60 p-4 text-sm">
            <p className="font-semibold">Ahora: {plan.plan}</p>
            <p className="mt-1 text-[var(--color-muted)]">
              {plan.projects_used}/{plan.max_projects < 0 ? "∞" : plan.max_projects} eventos · álbum{" "}
              {(plan.max_album_bytes / (1024 * 1024)).toFixed(0)} MB
            </p>
          </div>
          <button
            type="button"
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--color-ink)] px-4 py-3 text-sm font-semibold text-[var(--color-champagne)]"
            onClick={onClose}
          >
            <i className="ri-vip-crown-2-line text-[var(--color-gold)]" aria-hidden />
            Entendido — seguir en free
          </button>
        </div>
        <div className="relative hidden min-h-[320px] bg-[linear-gradient(160deg,#3d2f5c_0%,#5b3d9e_45%,#7c5cbf_100%)] md:block">
          <div className="absolute inset-0 opacity-40 canvas-dots" />
          <div className="relative flex h-full flex-col items-center justify-center gap-4 p-8 text-center text-[var(--color-champagne)]">
            <span className="flex size-16 items-center justify-center rounded-full bg-[var(--color-gold)]/30 text-3xl text-[var(--color-gold)]">
              <i className="ri-vip-crown-2-fill" aria-hidden />
            </span>
            <p className="font-display text-2xl font-semibold">Pro para tu fecha</p>
            <p className="max-w-[16rem] text-sm text-white/70">
              Misma experiencia de estudio, con más cupo cuando lo necesites.
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function GridSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6",
        className,
      )}
    >
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[3/4] rounded-xl bg-[var(--color-ink)]/8" />
        </div>
      ))}
    </div>
  );
}

function ErrorNote({ text }: { text: string }) {
  return <p className="mt-4 text-sm text-[var(--color-coral)]">{text}</p>;
}
