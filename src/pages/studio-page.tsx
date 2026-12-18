import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";

import { InviteHtmlPreview } from "@/components/invite-html-preview";
import { useAuth } from "@/hooks/use-auth";
import { ApiError, api, type DePlanLimits, type DeProject, type DeTemplate } from "@/lib/api";
import { festivityForTemplate } from "@/lib/de/project-modules";
import { cn } from "@/lib/utils";

type Tab = "home" | "projects" | "templates";
type ProjectScope = "all" | "recent" | "mine";

const NAV_ITEMS: Array<{ id: Tab; label: string; icon: string }> = [
  { id: "home", label: "Inicio", icon: "ri-home-5-line" },
  { id: "projects", label: "Proyectos", icon: "ri-folder-3-line" },
  { id: "templates", label: "Plantillas", icon: "ri-layout-grid-line" },
];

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

type CategoryMeta = {
  id: TemplateCategoryId;
  label: string;
  icon: string;
  tint: string;
  /** Canva-style explore chip gradient */
  gradient: string;
  accent: string;
  image?: string;
  /** Solid field behind the title. Matches the still-life so the text never sits on the photo. */
  surface?: string;
};

const CATEGORIES: CategoryMeta[] = [
  {
    id: "all",
    label: "Todas",
    icon: "ri-apps-line",
    tint: "bg-white text-[var(--color-ink)] border border-[var(--color-line)]",
    gradient: "from-[#ede9fe] to-[#c4b5fd]",
    accent: "#7c5cbf",
  },
  {
    id: "blank",
    label: "En blanco",
    icon: "ri-add-line",
    tint: "bg-[var(--color-ink)] text-white",
    gradient: "from-[#e2e8f0] to-[#94a3b8]",
    accent: "#334155",
  },
  {
    id: "boda",
    label: "Boda",
    icon: "ri-hearts-line",
    tint: "bg-[var(--color-blush)] text-[var(--color-ink)]",
    gradient: "from-[#fce7f3] to-[#f9a8d4]",
    accent: "#db2777",
    image: "/explore/explore-boda.jpg",
    surface: "#f6c9d6",
  },
  {
    id: "xv",
    label: "XV años",
    icon: "ri-sparkling-2-line",
    tint: "bg-[var(--color-gold)] text-white",
    gradient: "from-[#fae8ff] to-[#e879f9]",
    accent: "#a21caf",
    image: "/explore/explore-xv.jpg",
    surface: "#e4d4fb",
  },
  {
    id: "cumple",
    label: "Cumpleaños",
    icon: "ri-cake-3-line",
    tint: "bg-[var(--color-coral)]/15 text-[var(--color-coral)]",
    gradient: "from-[#ffedd5] to-[#fb923c]",
    accent: "#ea580c",
    image: "/explore/explore-cumple.jpg",
    surface: "#f8dcc8",
  },
  {
    id: "baby",
    label: "Baby",
    icon: "ri-bear-smile-line",
    tint: "bg-[#ddd4f0] text-[var(--color-ink)]",
    gradient: "from-[#e0e7ff] to-[#a5b4fc]",
    accent: "#4f46e5",
    image: "/explore/explore-baby.jpg",
    surface: "#d9e4ff",
  },
  {
    id: "corp",
    label: "Corp / Posada",
    icon: "ri-building-line",
    tint: "bg-[#2a2040] text-white",
    gradient: "from-[#ecfdf5] to-[#6ee7b7]",
    accent: "#059669",
    image: "/explore/explore-corp.jpg",
    surface: "#d4ebe3",
  },
  {
    id: "grad",
    label: "Graduación",
    icon: "ri-graduation-cap-line",
    tint: "bg-[var(--color-sage)] text-white",
    gradient: "from-[#fef9c3] to-[#fde047]",
    accent: "#ca8a04",
    image: "/explore/explore-grad.jpg",
    surface: "#f6e7b8",
  },
  {
    id: "otros",
    label: "Más",
    icon: "ri-more-line",
    tint: "bg-[var(--color-champagne)] text-[var(--color-gold-deep)]",
    gradient: "from-[#f3e8ff] to-[#d8b4fe]",
    accent: "#7e22ce",
    image: "/explore/explore-otros.jpg",
    surface: "#e9d8fb",
  },
];

const EXPLORE_CATEGORIES = CATEGORIES.filter((c) => c.id !== "all" && c.id !== "blank");

const CATEGORY_ORDER: Exclude<TemplateCategoryId, "all">[] = [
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
  const [projectScope, setProjectScope] = useState<ProjectScope>("all");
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
        ...(input?.template
          ? {
              festivity: festivityForTemplate(
                input.template.name,
                input.template.description,
              ),
            }
          : {}),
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

  const filteredProjects = useMemo(() => {
    let rows = filterRows(projects, q);
    if (projectScope === "recent") {
      rows = [...rows].sort(
        (a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at),
      );
    }
    // "mine" = all owned projects (client API already scopes to the user)
    return rows;
  }, [projects, q, projectScope]);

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

  /** Dense Canva-like scale: many small cards, tight gaps. */
  const gridClass =
    "mt-3 grid grid-cols-3 gap-x-2.5 gap-y-4 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8";

  const reduceMotion = useReducedMotion();
  const initials = (user?.name || user?.email || "?").slice(0, 1).toUpperCase();

  function goTab(next: Tab) {
    setTab(next);
    setQ("");
    if (next === "home") setCategory("all");
    if (next === "projects") setProjectScope("all");
    if (next === "templates") setCategory("all");
  }

  return (
    <div className="hig-app flex min-h-dvh bg-[var(--color-ivory)] text-[var(--color-ink)]">
      <nav className="sticky top-0 flex h-dvh w-16 shrink-0 flex-col items-center gap-0.5 bg-[var(--color-ivory)] px-1 py-2.5">
        <Link
          to="/app"
          className="mb-0.5 flex size-11 items-center justify-center rounded-lg text-[17px] font-semibold text-[var(--color-ink)]"
          title="Jetstream"
        >
          J
        </Link>
        <button
          type="button"
          onClick={() => tryCreate({ name: "Nuevo evento" })}
          disabled={!canCreate || createMutation.isPending}
          className="hig-primary mb-1.5 flex size-11 items-center justify-center rounded-xl shadow-sm transition disabled:opacity-50"
          title="Crear"
          aria-label="Crear proyecto"
        >
          <i className="ri-add-line text-xl" aria-hidden />
        </button>
        {NAV_ITEMS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => goTab(item.id)}
              className={cn(
                "flex w-full flex-col items-center gap-0.5 rounded-lg px-0.5 py-1.5 text-[12px] font-medium leading-tight transition",
                active
                  ? "bg-[var(--color-champagne)] text-[var(--color-ink)]"
                  : "text-[var(--color-muted)] hover:bg-[var(--hig-fill)] hover:text-[var(--color-ink)]",
              )}
            >
              <i className={cn(item.icon, "text-lg")} aria-hidden />
              {item.label}
            </button>
          );
        })}
        <div className="mt-auto flex flex-col items-center gap-1.5 pb-0.5">
          {!plan?.unlimited ? (
            <button
              type="button"
              onClick={() => setShowPlans(true)}
              className="flex size-7 items-center justify-center rounded-full bg-[var(--color-ink)] text-[var(--color-gold)]"
              title="Mejorar plan"
            >
              <i className="ri-vip-crown-2-line text-sm" aria-hidden />
            </button>
          ) : null}
          <div
            className="flex size-7 items-center justify-center rounded-full bg-[var(--color-blush)] text-[10px] font-bold"
            title={user?.email}
          >
            {initials}
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="rounded-full p-1.5 text-[var(--color-muted)] hover:bg-[var(--color-champagne)]"
            aria-label="Salir"
          >
            <i className="ri-logout-box-r-line text-base" />
          </button>
        </div>
      </nav>

      {/* Secondary panel — Proyectos */}
      {tab === "projects" ? (
        <aside className="sticky top-0 flex h-dvh w-48 shrink-0 flex-col bg-[var(--color-ivory)] px-2 py-3">
          <p className="px-2 text-[13px] font-semibold">Proyectos</p>
          <div className="mt-2 space-y-0.5">
            {(
              [
                { id: "all" as const, label: "Todos los proyectos", icon: "ri-folder-open-line" },
                { id: "recent" as const, label: "Recientes", icon: "ri-time-line" },
                { id: "mine" as const, label: "Mis proyectos", icon: "ri-user-line" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setProjectScope(item.id)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] transition",
                  projectScope === item.id
                    ? "bg-[var(--color-champagne)] font-semibold text-[var(--color-ink)]"
                    : "text-[var(--color-ink-soft)] hover:bg-[var(--hig-fill)]",
                )}
              >
                <i className={cn(item.icon, "text-sm")} aria-hidden />
                <span className="truncate">{item.label}</span>
                {item.id === "mine" ? (
                  <span className="ml-auto flex size-5 items-center justify-center rounded-full bg-[var(--color-blush)] text-[9px] font-bold">
                    {initials}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
          <div className="mt-auto rounded-lg border border-dashed border-[var(--color-line)] bg-[var(--color-ivory)]/80 p-2.5 text-[10px] leading-snug text-[var(--color-muted)]">
            Tus invitaciones guardadas aparecen aquí.
          </div>
        </aside>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-center gap-3 bg-[var(--color-ivory)] px-4">
          <div className="flex w-full max-w-md items-center gap-2 rounded-full bg-[var(--color-paper)] px-3 py-1.5">
            <i className="ri-search-line text-sm text-[var(--color-muted)]" aria-hidden />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={
                tab === "templates"
                  ? "Busca plantillas…"
                  : tab === "projects"
                    ? "Buscar diseños y proyectos…"
                    : "Busca eventos o plantillas…"
              }
              className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-[var(--color-muted)]"
            />
            {q ? (
              <button
                type="button"
                onClick={() => setQ("")}
                className="rounded-full p-0.5 text-[var(--color-muted)] hover:bg-[var(--color-champagne)]"
                aria-label="Limpiar"
              >
                <i className="ri-close-line text-base" />
              </button>
            ) : null}
          </div>
          {!plan?.unlimited ? (
            <button
              type="button"
              onClick={() => setShowPlans(true)}
              className="absolute right-4 hidden shrink-0 items-center gap-1 rounded-full bg-[var(--color-paper)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-ink)] sm:inline-flex"
            >
              <i className="ri-vip-crown-2-line text-[var(--color-gold)]" aria-hidden />
              Mejorar plan
            </button>
          ) : null}
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto bg-[var(--color-ivory)] px-4 pb-10 sm:px-5 lg:px-6">
          <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -12 }}
            transition={{ duration: reduceMotion ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
          {tab === "home" ? (
            <>
              <StudioHero title="¿Qué vamos a diseñar hoy?" tab={tab} onTab={goTab}>
                <QuickTypeChips
                  onPick={(id) => {
                    setTab("templates");
                    setQ("");
                    setCategory(id);
                  }}
                />
              </StudioHero>

              <section className="mt-5">
                <SectionHead title="Explorar las plantillas" actionLabel="Ver todas" onAction={() => goTab("templates")} />
                <ExploreCategoryRow
                  categories={EXPLORE_CATEGORIES}
                  onPick={(id) => {
                    setCategory(id);
                    setTab("templates");
                  }}
                />
              </section>

              <section className="mt-6">
                <SectionHead
                  title="Vistas hace poco"
                  actionLabel="Ver todos"
                  onAction={() => goTab("projects")}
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
                ) : filteredProjects.length === 0 ? (
                  <div className={gridClass}>
                    <StaggerItem index={0} className="min-w-0 [&>*]:w-full">
                      <CreateTile
                        disabled={!canCreate || createMutation.isPending}
                        onClick={() => tryCreate({ name: "Nuevo evento" })}
                        label={canCreate ? "Crear desde cero" : "Límite del plan"}
                      />
                    </StaggerItem>
                    {homeTemplates.slice(0, 7).map((t, index) => (
                      <StaggerItem key={t.pid} index={index + 1} className="min-w-0 [&>*]:w-full">
                        <TemplateCard template={t} onOpen={() => setPreview(t)} compact />
                      </StaggerItem>
                    ))}
                  </div>
                ) : (
                  <div className={gridClass}>
                    <StaggerItem index={0} className="min-w-0 [&>*]:w-full">
                      <CreateTile
                        disabled={!canCreate || createMutation.isPending}
                        onClick={() => tryCreate({ name: "Nuevo evento" })}
                        label={canCreate ? "Crear desde cero" : "Límite del plan"}
                      />
                    </StaggerItem>
                    {filteredProjects.slice(0, 15).map((p, index) => (
                      <StaggerItem key={p.pid} index={index + 1} className="min-w-0 [&>*]:w-full">
                        <ProjectCard
                          project={p}
                          onOpen={() => void navigate(`/app/design/${p.pid}`)}
                        />
                      </StaggerItem>
                    ))}
                  </div>
                )}
              </section>
            </>
          ) : null}

          {tab === "projects" ? (
            <section className="pt-4">
              <div className="mb-1 text-center">
                <h1 className="text-lg font-semibold tracking-tight">
                  {projectScope === "recent"
                    ? "Recientes"
                    : projectScope === "mine"
                      ? "Mis proyectos"
                      : "Todos los proyectos"}
                </h1>
              </div>
              <SectionHead title="Diseños" className="mt-4" />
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
              ) : filteredProjects.length === 0 ? (
                <div className="mt-8 rounded-2xl border border-dashed border-[var(--color-line)] bg-[var(--color-champagne)]/30 px-6 py-12 text-center">
                  <p className="text-sm text-[var(--color-muted)]">Aún no tienes proyectos.</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => tryCreate({ name: "Nuevo evento" })}
                      className="hig-primary rounded-full px-4 py-2 text-[15px] font-semibold"
                    >
                      Crear desde cero
                    </button>
                    <button
                      type="button"
                      onClick={() => goTab("templates")}
                      className="rounded-full border border-[var(--color-line)] bg-white px-4 py-2 text-xs font-semibold"
                    >
                      Explorar plantillas
                    </button>
                  </div>
                </div>
              ) : (
                <div className={gridClass}>
                  <StaggerItem index={0} className="min-w-0 [&>*]:w-full">
                    <CreateTile
                      disabled={!canCreate || createMutation.isPending}
                      onClick={() => tryCreate({ name: "Nuevo evento" })}
                      label={canCreate ? "Crear desde cero" : "Límite del plan"}
                    />
                  </StaggerItem>
                  {filteredProjects.map((p, index) => (
                    <StaggerItem key={p.pid} index={index + 1} className="min-w-0 [&>*]:w-full">
                      <ProjectCard
                        project={p}
                        onOpen={() => void navigate(`/app/design/${p.pid}`)}
                      />
                    </StaggerItem>
                  ))}
                </div>
              )}
            </section>
          ) : null}

          {tab === "templates" ? (
            <section>
              <StudioHero title="¿Qué vamos a diseñar hoy?" tab={tab} onTab={goTab}>
                <QuickTypeChips
                  active={category}
                  onPick={(id) => {
                    setCategory(id);
                    setQ("");
                  }}
                />
              </StudioHero>

              {category === "all" && !q.trim() ? (
                <div className="mt-5">
                  <SectionHead title="Explorar las plantillas" />
                  <ExploreCategoryRow
                    categories={EXPLORE_CATEGORIES}
                    onPick={(id) => setCategory(id)}
                  />
                </div>
              ) : (
                <div className="mt-3 flex items-center gap-1.5 overflow-x-auto py-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <button
                    type="button"
                    onClick={() => {
                      setCategory("all");
                      setQ("");
                    }}
                    className="flex size-7 shrink-0 items-center justify-center rounded-full border border-[var(--color-line)] bg-white shadow-sm"
                    aria-label="Limpiar filtros"
                  >
                    <i className="ri-close-line text-base" />
                  </button>
                  {EXPLORE_CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategory(c.id)}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                        category === c.id
                          ? "border-[var(--color-ink)] bg-[var(--color-ink)] text-white"
                          : "border-[var(--color-line)] bg-white",
                      )}
                    >
                      <i className={cn(c.icon, "text-sm")} aria-hidden />
                      {c.label}
                    </button>
                  ))}
                </div>
              )}

              <SectionHead
                className="mt-5"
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
                  <p className="text-sm text-[var(--color-muted)]">
                    No hay plantillas en esta categoría.
                  </p>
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
                    <StaggerItem index={0} className="min-w-0 [&>*]:w-full">
                      <CreateTile
                        disabled={!canCreate || createMutation.isPending}
                        onClick={() => tryCreate({ name: "Nuevo evento" })}
                        label="Crear desde cero"
                      />
                    </StaggerItem>
                    {homeTemplates.slice(0, 11).map((t, index) => (
                      <StaggerItem key={t.pid} index={index + 1} className="min-w-0 [&>*]:w-full">
                        <TemplateCard template={t} onOpen={() => setPreview(t)} compact />
                      </StaggerItem>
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
                        {group.items.slice(0, 12).map((t, index) => (
                          <StaggerItem key={t.pid} index={index} className="min-w-0 [&>*]:w-full">
                            <TemplateCard template={t} onOpen={() => setPreview(t)} compact />
                          </StaggerItem>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={gridClass}>
                  <StaggerItem index={0} className="min-w-0 [&>*]:w-full">
                    <CreateTile
                      disabled={!canCreate || createMutation.isPending}
                      onClick={() => tryCreate({ name: "Nuevo evento" })}
                      label="Crear desde cero"
                    />
                  </StaggerItem>
                  {curatedTemplates.map((t, index) => (
                    <StaggerItem key={t.pid} index={index + 1} className="min-w-0 [&>*]:w-full">
                      <TemplateCard template={t} onOpen={() => setPreview(t)} compact />
                    </StaggerItem>
                  ))}
                </div>
              )}
            </section>
          ) : null}
          </motion.div>
          </AnimatePresence>

          {createError ? (
            <p className="mt-6 rounded-2xl bg-[var(--color-coral)]/10 px-4 py-3 text-sm text-[var(--color-coral)]">
              {createError}
            </p>
          ) : null}
        </main>
      </div>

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

function StaggerItem({
  index,
  className,
  children,
}: {
  index: number;
  className?: string;
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : { duration: 0.42, delay: Math.min(index, 14) * 0.05, ease: [0.22, 1, 0.36, 1] }
      }
    >
      {children}
    </motion.div>
  );
}

function StudioHero({
  title,
  tab,
  onTab,
  children,
}: {
  title: string;
  tab: Tab;
  onTab: (t: Tab) => void;
  children?: ReactNode;
}) {
  return (
    <section>
      <div className="mx-auto max-w-xl px-2 pt-7 pb-4 text-center">
        <h1 className="text-[28px] leading-[34px] font-normal tracking-tight text-[var(--color-ink)]">
          {title}
        </h1>
        <div className="mt-3 inline-flex rounded-full bg-[var(--color-paper)] p-0.5 text-[12px]">
          <button
            type="button"
            onClick={() => onTab("home")}
            className={cn(
              "rounded-full px-4 py-1.5 font-medium transition",
              tab === "home"
                ? "bg-[var(--color-champagne)] text-[var(--color-ink)]"
                : "text-[var(--color-muted)] hover:text-[var(--color-ink)]",
            )}
          >
            Inicio
          </button>
          <button
            type="button"
            onClick={() => onTab("templates")}
            className={cn(
              "rounded-full px-4 py-1.5 font-medium transition",
              tab === "templates"
                ? "bg-[var(--color-champagne)] text-[var(--color-ink)]"
                : "text-[var(--color-muted)] hover:text-[var(--color-ink)]",
            )}
          >
            Plantillas
          </button>
        </div>
        {children ? <div className="mt-3">{children}</div> : null}
      </div>
    </section>
  );
}

/** Compact type chips under the hero (Negocios / Video style). */
function QuickTypeChips({
  active,
  onPick,
}: {
  active?: TemplateCategoryId;
  onPick: (id: TemplateCategoryId) => void;
}) {
  const chips = EXPLORE_CATEGORIES.slice(0, 5);
  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      {chips.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onPick(c.id)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border bg-white px-3 py-1.5 text-[11px] font-semibold shadow-sm transition hover:border-[var(--color-gold)]",
            active === c.id
              ? "border-[var(--color-ink)] ring-1 ring-[var(--color-ink)]/20"
              : "border-[var(--color-line)]",
          )}
        >
          <i className={cn(c.icon, "text-sm")} style={{ color: c.accent }} aria-hidden />
          {c.label}
        </button>
      ))}
    </div>
  );
}

/** Canva “Explorar” cards: label left + mini invite preview right. */
function ExploreCategoryRow({
  categories,
  onPick,
}: {
  categories: CategoryMeta[];
  onPick: (id: TemplateCategoryId) => void;
}) {
  return (
    <div className="mt-2.5 -mx-1 overflow-x-auto px-1 py-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex w-max gap-4">
        {categories.map((cat, index) => (
          <StaggerItem key={cat.id} index={index} className="shrink-0">
            <ExploreCategoryCard cat={cat} onClick={() => onPick(cat.id)} />
          </StaggerItem>
        ))}
      </div>
    </div>
  );
}

function ExploreCategoryCard({
  cat,
  onClick,
}: {
  cat: CategoryMeta;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative block h-[11rem] w-[16.5rem] shrink-0 overflow-hidden rounded-[1.35rem] text-left shadow-sm transition duration-200 hover:shadow-lg"
      style={{ backgroundColor: cat.surface ?? "#f2f2f7" }}
    >
      {cat.image ? (
        <img
          src={cat.image}
          alt=""
          className="pointer-events-none absolute bottom-0 object-cover"
          style={{
            height: "72%",
            width: "68%",
            maxWidth: "none",
            right: "-4%",
            objectPosition: "50% 78%",
          }}
        />
      ) : (
        <span
          className={cn("absolute inset-0 bg-gradient-to-br", cat.gradient)}
          style={cat.surface ? { backgroundColor: cat.surface } : undefined}
        />
      )}
      <span className="absolute top-0 left-0 z-[1] px-4 pt-3.5 text-left">
        <span className="block text-[12px] leading-4 font-medium text-[#1d1d1f]">Invitación</span>
        <span className="mt-0.5 block max-w-[9rem] text-[20px] leading-6 font-semibold tracking-tight text-[#1d1d1f]">
          {cat.label}
        </span>
      </span>
      <span
        className="absolute right-2.5 bottom-2.5 z-[1] flex size-7 items-center justify-center rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
        style={{ backgroundColor: "#1d1d1f", color: "#ffffff" }}
      >
        <i className="ri-arrow-right-s-line text-lg leading-none" aria-hidden />
      </span>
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
    <div className={cn("flex items-baseline justify-between gap-2", className)}>
      <h2 className="text-[17px] leading-[22px] font-semibold tracking-tight">{title}</h2>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="text-[12px] font-medium text-[var(--color-gold-deep)] hover:underline"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

/** Shared thumb frame — Canva-ish compact portrait. */
const THUMB_FRAME =
  "relative aspect-[4/5] overflow-hidden rounded-2xl bg-[var(--color-paper)] shadow-sm transition duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md";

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
      className="group flex aspect-[4/5] w-full flex-col items-center justify-center gap-1.5 rounded-2xl bg-[var(--color-paper)] transition duration-200 hover:-translate-y-0.5 hover:shadow-md disabled:opacity-50"
    >
      <span className="flex size-8 items-center justify-center rounded-full bg-white text-[var(--color-ink)] shadow-sm transition group-hover:bg-[var(--color-ink)] group-hover:text-white">
        <i className="ri-add-line text-lg" aria-hidden />
      </span>
      <span className="px-1.5 text-center text-[10px] font-semibold leading-tight text-[var(--color-ink)]">
        {label}
      </span>
    </button>
  );
}

function ProjectCard({ project, onOpen }: { project: DeProject; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="group text-left">
      <div className={THUMB_FRAME}>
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
        <span className="absolute top-1.5 right-1.5 rounded-full bg-black/45 px-1.5 py-0.5 text-[8px] font-semibold tracking-wide text-white uppercase backdrop-blur">
          {project.status}
        </span>
      </div>
      <p className="mt-1 truncate text-[11px] font-semibold leading-tight">{project.name}</p>
      <p className="truncate text-[10px] text-[var(--color-muted)]">{relativeEdit(project.updated_at)}</p>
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
      <div className={THUMB_FRAME}>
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
          <span className="absolute inset-x-1.5 bottom-1.5 truncate rounded-md bg-white/95 px-1.5 py-1 text-center text-[9px] font-semibold text-[var(--color-ink)] shadow-sm">
            {template.name}
          </span>
        </span>
      </div>
      {compact ? null : (
        <>
          <p className="mt-1 truncate text-[11px] font-semibold leading-tight">{template.name}</p>
          <p className="truncate text-[10px] text-[var(--color-muted)]">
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
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-ink)]/45 p-4 backdrop-blur-sm"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.98 }}
        className="relative max-h-[90dvh] w-full max-w-4xl overflow-auto rounded-[1.5rem] bg-[var(--color-paper)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="hig-icon absolute top-3 right-3 z-10 flex size-11 items-center justify-center rounded-full bg-[var(--color-champagne)] text-[var(--color-ink)]"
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
            <h3 className="text-[28px] leading-[34px] font-normal tracking-tight">{template.name}</h3>
            <p className="mt-2 text-[17px] leading-[22px] text-[var(--color-muted)]">
              {template.description || "Plantilla de invitación digital · personalizable"}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={onUse}
              className="hig-primary mt-6 inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 text-[17px] disabled:opacity-60"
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
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-ink)]/45 p-4 backdrop-blur-sm"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
        className="grid w-full max-w-3xl overflow-hidden rounded-[1.5rem] bg-[var(--color-paper)] shadow-2xl md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-7 sm:p-8">
          <p className="text-xs font-medium tracking-[0.18em] text-[var(--color-gold-deep)] uppercase">
            Planes Jetstream
          </p>
          <h3 className="mt-2 text-[28px] leading-[34px] font-normal tracking-tight">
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
            className="hig-primary mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-[17px]"
            onClick={onClose}
          >
            <i className="ri-vip-crown-2-line" aria-hidden />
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
        "mt-3 grid grid-cols-3 gap-x-2.5 gap-y-4 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7",
        className,
      )}
    >
      {Array.from({ length: 14 }).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[4/5] rounded-lg bg-[var(--color-ink)]/8" />
          <div className="mt-1 h-2.5 w-2/3 rounded bg-[var(--color-ink)]/8" />
        </div>
      ))}
    </div>
  );
}

function ErrorNote({ text }: { text: string }) {
  return <p className="mt-4 text-sm text-[var(--color-coral)]">{text}</p>;
}
