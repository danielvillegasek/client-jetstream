import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useMatch, useParams } from "react-router-dom";

import { api } from "@/lib/api";
import {
  PROJECT_NAV,
  festivityGroupLabel,
  isModuleEnabled,
  normalizeModules,
  type ProjectModuleKey,
  type ProjectNavGroup,
  type ProjectNavItem,
} from "@/lib/de/project-modules";
import { ProjectLoading } from "@/components/project/project-ui";
import { cn } from "@/lib/utils";

const GROUPS: Array<{ id: ProjectNavGroup; label: string | null }> = [
  { id: "home", label: null },
  { id: "event", label: "EVENTO" },
  { id: "plan", label: "PLANEACIÓN" },
  { id: "celebrate", label: "CELEBRACIÓN" },
];

const TAB_KEYS = ["home", "invitation", "guests", "seating"] as const;

type ShellSize = "compact" | "regular" | "wide";

function useShellSize(): ShellSize {
  const [size, setSize] = useState<ShellSize>("wide");

  useEffect(() => {
    const compact = window.matchMedia("(max-width: 699px)");
    const wide = window.matchMedia("(min-width: 1100px)");
    const update = () => {
      if (compact.matches) setSize("compact");
      else if (wide.matches) setSize("wide");
      else setSize("regular");
    };
    update();
    compact.addEventListener("change", update);
    wide.addEventListener("change", update);
    return () => {
      compact.removeEventListener("change", update);
      wide.removeEventListener("change", update);
    };
  }, []);

  return size;
}

function navPath(pid: string, item: ProjectNavItem) {
  return item.segment ? `/app/design/${pid}/${item.segment}` : `/app/design/${pid}`;
}

export function ProjectNavigation({
  items, festivity, hints,
}: {
  items: ProjectNavItem[];
  festivity: string;
  hints?: Partial<Record<ProjectNavItem["key"], ReactNode>>;
}) {
  const { pid = "" } = useParams();
  return (
    <nav aria-label="Secciones del evento" className="flex flex-col gap-6">
      {GROUPS.map((group) => {
        const groupItems = items.filter((item) => item.group === group.id);
        if (!groupItems.length) return null;
        const heading = group.id === "event" ? festivityGroupLabel(festivity) : group.label;
        return (
          <div key={group.id}>
            {heading ? <p className="project-nav-group">{heading}</p> : null}
            {groupItems.map((item) => (
              <NavLink
                key={item.key}
                to={navPath(pid, item)}
                end={item.segment === ""}
                title={item.label}
                className={({ isActive }) => cn("project-nav-link", isActive && "is-active")}
              >
                {({ isActive }) => (
                  <>
                    <i className={cn(item.icon, "text-lg")} aria-hidden />
                    <span className="project-nav-label">{item.label}</span>
                    <span className="ml-auto text-xs tabular-nums">
                      {isActive ? "Activo" : hints?.[item.key] ?? <i className="ri-arrow-right-s-line" aria-hidden />}
                    </span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        );
      })}
    </nav>
  );
}

export function ProjectShell() {
  const { pid = "" } = useParams<{ pid: string }>();
  const location = useLocation();
  const size = useShellSize();
  const [moreOpen, setMoreOpen] = useState(false);
  const projectQuery = useQuery({
    queryKey: ["de-project", pid],
    queryFn: () => api.getProject(pid),
    enabled: Boolean(pid),
  });

  const project = projectQuery.data;
  const modules = normalizeModules(project?.modules);
  const items = useMemo(
    () => PROJECT_NAV.filter((item) => item.key === "home" || item.key === "details" || isModuleEnabled(modules, item.key)),
    [modules],
  );
  const tabItems = TAB_KEYS.map((key) => items.find((item) => item.key === key)).filter(
    (item): item is ProjectNavItem => Boolean(item),
  );
  const moreItems = items.filter((item) => !TAB_KEYS.includes(item.key as (typeof TAB_KEYS)[number]));
  const moreActive = moreItems.some((item) => location.pathname === navPath(pid, item));
  const compact = size === "compact";
  const home = useMatch("/app/design/:pid");
  const editor = useMatch("/app/design/:pid/invitacion");
  const studio = home ? "home" : editor ? "editor" : "section";

  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname]);

  return (
    <div
      className="project-shell"
      data-size={size}
      data-studio={studio}
    >
      <div className="project-stage">
        {projectQuery.isError ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-3 px-8">
            <p>No se pudo abrir este evento.</p>
            <Link to="/app" className="project-nav-link">
              Volver al estudio
            </Link>
          </div>
        ) : (
          <Outlet context={items} />
        )}
      </div>

      {compact ? (
        <nav className="project-tabbar project-glass" aria-label="Secciones del evento">
          {tabItems.map((item) => (
            <NavLink
              key={item.key}
              to={navPath(pid, item)}
              end={item.segment === ""}
              className={({ isActive }) => cn("project-tab", isActive && "is-active")}
            >
              <i className={item.icon} aria-hidden />
              <span>{item.label}</span>
            </NavLink>
          ))}
          {moreItems.length > 0 ? (
            <button
              type="button"
              className={cn("project-tab", (moreOpen || moreActive) && "is-active")}
              aria-expanded={moreOpen}
              aria-controls="project-more-sheet"
              onClick={() => setMoreOpen((open) => !open)}
            >
              <i className="ri-more-line" aria-hidden />
              <span>Más</span>
            </button>
          ) : null}
        </nav>
      ) : null}

      {compact && moreOpen ? (
        <div className="project-more-layer">
          <button
            type="button"
            className="project-more-scrim"
            aria-label="Cerrar secciones"
            onClick={() => setMoreOpen(false)}
          />
          <div
            id="project-more-sheet"
            className="project-more-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Más secciones"
          >
            <p className="project-nav-group">Más</p>
            {moreItems.map((item) => (
              <NavLink
                key={item.key}
                to={navPath(pid, item)}
                className={({ isActive }) => cn("project-nav-link", isActive && "is-active")}
              >
                <i className={cn(item.icon, "text-lg")} aria-hidden />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ModuleGate({
  moduleKey,
  children,
}: {
  moduleKey: ProjectModuleKey;
  children: ReactNode;
}) {
  const { pid = "" } = useParams<{ pid: string }>();
  const projectQuery = useQuery({
    queryKey: ["de-project", pid],
    queryFn: () => api.getProject(pid),
    enabled: Boolean(pid),
  });

  if (projectQuery.isLoading) {
    return <ProjectLoading>Cargando…</ProjectLoading>;
  }
  if (!projectQuery.data) {
    return <ProjectLoading>No se pudo cargar el evento.</ProjectLoading>;
  }
  if (!normalizeModules(projectQuery.data.modules)[moduleKey]) {
    return <Navigate to={`/app/design/${pid}`} replace />;
  }
  return children;
}
