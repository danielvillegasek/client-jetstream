import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check, ChevronDown, ChevronLeft, CircleCheck, Copy, ExternalLink, Eye, LayoutDashboard,
  MailCheck, PanelLeft, Pencil, Save, Search, Share, WandSparkles, X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useOutlet, useOutletContext, useParams } from "react-router-dom";

import { ShareMetaPreview, ShareModal } from "@/components/editor/project-tools-panels";
import { InviteHtmlPreview } from "@/components/invite-html-preview";
import { ProjectNavigation } from "@/components/project/project-shell";
import { Field, ProjectLoading } from "@/components/project/project-ui";
import { useDeIframeSrc } from "@/hooks/use-de-iframe-src";
import { ApiError, api, type DeProject } from "@/lib/api";
import { buildRsvpConfig, rsvpBootstrapScript } from "@/lib/de/apply-rsvp-settings";
import { compileInviteDocument } from "@/lib/de/compile-invite-document";
import { parseInviteDocument } from "@/lib/de/invite-document";
import { extractNairiConfig, inviteOverlayBootstrap } from "@/lib/de/nairi-config";
import { festivityLabel, normalizeModules, type ProjectNavItem } from "@/lib/de/project-modules";
import { DE_IFRAME_SANDBOX, deDocumentSrcDoc } from "@/lib/de/public-document";
import type { DeProjectDashboard } from "@/lib/de/types";

function isoToLocalInput(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function eventSettings(project: DeProject) {
  return {
    status: project.status || "draft",
    maxCapacity: String(project.max_capacity ?? 0),
    activeFrom: isoToLocalInput(project.active_from),
    activeTo: isoToLocalInput(project.active_to),
    rsvpMode: project.rsvp_mode || "whatsapp",
    whatsappPhone: project.whatsapp_phone ?? "",
    whatsappMessage: project.whatsapp_message ?? "",
    inviteMessage: project.invite_message ?? "",
  };
}

type EventSettings = ReturnType<typeof eventSettings>;

function relativeTime(iso: string | null) {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const sec = Math.round((Date.now() - t) / 1000);
  if (sec < 45) return "ahora";
  if (sec < 3600) return `hace ${Math.max(1, Math.round(sec / 60))} min`;
  if (sec < 86400) return `hace ${Math.max(1, Math.round(sec / 3600))} h`;
  return `hace ${Math.max(1, Math.round(sec / 86400))} d`;
}

export function ProjectStudioPage() {
  const { pid = "" } = useParams();
  const { data: project } = useQuery({
    queryKey: ["de-project", pid],
    queryFn: () => api.getProject(pid),
    enabled: Boolean(pid),
  });
  return project ? <ProjectStudio key={pid} project={project} /> : <ProjectLoading>Cargando…</ProjectLoading>;
}

export type StudioContext = {
  project: DeProject;
  assigned?: number;
  tableCount?: number;
  albumEnabled?: boolean;
};

function ProjectStudio({ project }: { project: DeProject }) {
  const { pid, name, festivity = "" } = project;
  const items = useOutletContext<ProjectNavItem[]>();
  const { pathname } = useLocation();
  const homePath = `/app/design/${pid}`;
  const activeItem = items.find((item) => `${homePath}/${item.segment}` === pathname.replace(/\/$/, ""));
  const modules = normalizeModules(project.modules);
  const queryClient = useQueryClient();
  const dashboard = useQuery({
    queryKey: ["de-project-dashboard", pid],
    queryFn: () => api.getProjectDashboard(pid),
    enabled: modules.guests,
  });
  const seating = useQuery({
    queryKey: ["digital_events", "seating", pid],
    queryFn: () => api.getSeating(pid),
    enabled: modules.seating,
  });
  const album = useQuery({
    queryKey: ["de-album", pid],
    queryFn: () => api.getAlbum(pid),
    enabled: modules.album,
  });
  const assigned = dashboard.data?.metrics.assigned ?? project.capacity_assigned;
  const tableCount = seating.data?.layout?.items?.filter((item) => item.type !== "zone").length;
  const outlet = useOutlet({ project, assigned, tableCount, albumEnabled: album.data?.enabled } satisfies StudioContext);

  const [search, setSearch] = useState("");
  const [showNav, setShowNav] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [modal, setModal] = useState<"share" | "card" | "preview" | null>(null);
  const [copyState, setCopyState] = useState<"copied" | "failed" | null>(null);
  const [changes, setChanges] = useState<Partial<EventSettings>>({});
  useEffect(() => {
    setShowNav(false);
    setSearch("");
    setModal(null);
  }, [pathname]);
  const saved = eventSettings(project);
  const settings = { ...saved, ...changes };
  const dirty = (Object.keys(changes) as (keyof EventSettings)[]).some((key) => saved[key] !== settings[key]);
  const save = useMutation({
    mutationFn: () => api.updateProject(pid, {
      status: settings.status,
      max_capacity: Number(settings.maxCapacity) || 0,
      active_from: settings.activeFrom ? new Date(settings.activeFrom).toISOString() : null,
      active_to: settings.activeTo ? new Date(settings.activeTo).toISOString() : null,
      rsvp_mode: settings.rsvpMode,
      whatsapp_phone: settings.whatsappPhone.trim() || null,
      whatsapp_message: settings.whatsappMessage.trim() || null,
      invite_message: settings.inviteMessage.trim() || null,
    }),
    onSuccess: (row) => {
      queryClient.setQueryData(["de-project", pid], row);
      setChanges({});
      void queryClient.invalidateQueries({ queryKey: ["de-project-dashboard", pid] });
      void queryClient.invalidateQueries({ queryKey: ["de-projects"] });
    },
  });

  function update(key: keyof EventSettings, value: string) {
    if (save.isError) save.reset();
    setChanges((prev) => ({ ...prev, [key]: value }));
  }

  useEffect(() => {
    if (!copyState) return;
    const timer = window.setTimeout(() => setCopyState(null), 2400);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  const design = useMemo(() => {
    const doc = parseInviteDocument(project.document);
    const { html, css } = !activeItem && doc && !doc.dirtyHtml ? compileInviteDocument(doc) : project;
    const config = extractNairiConfig(html || "");
    const iso = config?.eventDateISO || String(doc?.variables?.values?.eventDateISO ?? "") || project.active_from;
    const date = iso ? new Date(iso.length === 10 ? `${iso}T00:00:00` : iso) : null;
    return {
      html: html || "", css: css || "", meta: doc?.meta,
      label: config?.honoreeName || doc?.meta?.title || name,
      date: date && !Number.isNaN(date.getTime())
        ? date.toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric" }).replaceAll("/", " · ")
        : null,
    };
  }, [project, name, activeItem?.key]);

  const publicPath = project.public_path || `/e/${encodeURIComponent(project.slug)}`;
  const publicUrl = new URL(publicPath, window.location.origin).href;
  const editorPath = `/app/design/${pid}/invitacion`;
  const status = settings.status === "published" ? "Publicado" : settings.status === "archived" ? "Archivado" : "Borrador";
  const normalize = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const filtered = items.filter((item) => normalize(item.label).includes(normalize(search.trim())));
  const hasDesign = Boolean(design.html?.trim());

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <div className="studio-home" onKeyDown={(e) => {
      if (e.key === "Escape") { setShowNav(false); setModal(null); }
    }}>
      <header className="home-header home-panel">
        <div className="home-title">
          <Link to={outlet ? homePath : "/app"} className="home-back" aria-label={outlet ? "Volver a Inicio" : "Volver al estudio"}><ChevronLeft size={17} /></Link>
          <button type="button" className="home-nav-toggle" aria-label="Secciones del proyecto"
            aria-expanded={showNav} aria-controls="home-nav" onClick={() => setShowNav(!showNav)}>
            <PanelLeft size={18} />
          </button>
          <span className="home-mark"><LayoutDashboard size={16} /></span>
          <h1 className="truncate" title={name}>{name}</h1>
          <button type="button" className="home-collapse" aria-expanded={!collapsed} aria-controls="home-nav"
            aria-label={collapsed ? "Mostrar navegación" : "Ocultar navegación"} onClick={() => setCollapsed(!collapsed)}>
            <ChevronDown size={15} />
          </button>
          <span className="home-status">{status}</span>
        </div>
        <div className="home-info">
          {design.date && <span className="home-date font-mono">{design.date}</span>}
          <a href={publicPath} target="_blank" rel="noreferrer" title={publicUrl}>
            <span className="truncate font-mono">{publicPath}</span><ExternalLink size={13} />
          </a>
          {activeItem ? (
            <span className="section-crumb"><i className={activeItem.icon} aria-hidden />{activeItem.label}</span>
          ) : <button type="submit" form="event-settings" disabled={!dirty || save.isPending}
            aria-label={dirty ? "Guardar cambios" : "Guardado"} aria-live="polite">
            {dirty ? <Save size={15} /> : <CircleCheck size={15} />}
            <span>{save.isPending ? "Guardando…" : dirty ? "Guardar" : "Guardado"}</span>
          </button>}
        </div>
        <div className="home-actions">
          {modules.invitation && (
            <div className="home-segments home-modes" role="group" aria-label="Vista del estudio">
              {outlet ? <Link to={homePath}>Resumen</Link> : <span aria-current="page">Resumen</span>}
              <Link to={editorPath}>Editor</Link>
            </div>
          )}
          <button type="button" className="home-share" aria-label="Compartir" onClick={() => setModal("share")}>
            <Share size={15} /><span>Compartir</span>
          </button>
        </div>
      </header>

      <div className={outlet ? "home-layout section-layout" : "home-layout"} data-collapsed={collapsed}>
        {showNav && <button type="button" className="home-scrim" aria-label="Cerrar secciones" onClick={() => setShowNav(false)} />}
        <aside className="home-nav home-panel" id="home-nav" aria-label="Navegación del proyecto" data-open={showNav}>
          <div className="home-row px-1"><h2>Proyecto</h2><span>{festivityLabel(festivity)}</span></div>
          <div className="home-nav-list">
            <ProjectNavigation items={filtered} festivity={festivity} hints={{
              invitation: "Portada", guests: assigned,
              seating: seating.isError ? "—" : tableCount ?? 0,
              album: album.data && (album.data.enabled ? "Activo" : "Apagado"),
            }} />
            {!filtered.length && <p className="p-2">No hay secciones que coincidan.</p>}
          </div>
          <label className="home-search">
            <Search size={15} />
            <input type="search" placeholder="Buscar sección…" aria-label="Buscar sección"
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
        </aside>

        {outlet ? <div className="section-content">{outlet}</div> : <>
        <main className="home-stage" aria-label="Portada de la invitación">
          <div className="home-caption">
            <span className="truncate">{design.label}</span><span>·</span><span>390 × 844</span>
          </div>
          <div className="home-artboard">
            <div className="home-frame">
              <i /><i /><i /><i />
              <div className="home-paper">
                {hasDesign ? (
                  <InviteHtmlPreview html={design.html} css={design.css} title={name} fit="contain" />
                ) : <p>Todavía no hay invitación.</p>}
              </div>
            </div>
          </div>
          <div className="home-dock home-panel">
            {modules.invitation && <Link to={editorPath}><Pencil size={15} />Editar portada</Link>}
            {hasDesign && <button type="button" onClick={() => setModal("preview")}><Eye size={16} />Vista previa</button>}
            <button type="button" onClick={copyLink} aria-live="polite">
              {copyState === "copied" ? <Check size={15} /> : <Copy size={15} />}
              {copyState === "copied" ? "Copiado" : copyState === "failed" ? "No se pudo copiar" : "Copiar link"}
            </button>
          </div>
        </main>

        <aside className="home-inspector home-panel" aria-label="Inspector del evento">
          <div className="home-row">
            <h2>Inspector</h2>
            <div className="home-segments" role="group" aria-label="Secciones del inspector">
              <button type="button" aria-pressed={!advanced} onClick={() => setAdvanced(false)}>Métricas</button>
              <button type="button" aria-pressed={advanced} onClick={() => setAdvanced(true)}>Ajustes</button>
            </div>
          </div>
          {modules.invitation && <Link to={editorPath} className="home-editor"><WandSparkles size={16} />Abrir el editor visual</Link>}
          <div className="home-scroll" key={String(advanced)}>
            {!advanced && modules.guests && (
              dashboard.data ? <Metrics data={dashboard.data} /> :
                <p role="status">{dashboard.isError ? "No se pudieron cargar las confirmaciones." : "Cargando confirmaciones…"}</p>
            )}
            <form id="event-settings" onSubmit={(e) => {
              e.preventDefault();
              if (dirty && !save.isPending) save.mutate();
            }}>
              <fieldset className="home-card" disabled={save.isPending}>
                <div className="home-row">
                  <h3>Datos del evento</h3>
                  <span className="home-link">{settings.rsvpMode === "whatsapp" ? "WhatsApp" : "Formulario web"}</span>
                </div>
                <div className="home-fields">
                  <Field label="Estado">
                    <select value={settings.status} onChange={(e) => update("status", e.target.value)}>
                      <option value="draft">Borrador</option>
                      <option value="published">Publicado</option>
                      <option value="archived">Archivado</option>
                    </select>
                  </Field>
                  <Field label={advanced ? "Cupos máx. (0 = sin límite)" : "Cupos máx."}>
                    <input type="number" min={0} title="0 = sin límite" value={settings.maxCapacity}
                      onChange={(e) => update("maxCapacity", e.target.value)} />
                  </Field>
                  <Field label="Confirmación">
                    <select value={settings.rsvpMode} onChange={(e) => update("rsvpMode", e.target.value)}>
                      <option value="whatsapp">WhatsApp</option>
                      <option value="form">Formulario web</option>
                    </select>
                  </Field>
                  <Field label="WhatsApp">
                    <input type="tel" inputMode="tel" disabled={settings.rsvpMode !== "whatsapp"} placeholder="52999…"
                      value={settings.whatsappPhone} onChange={(e) => update("whatsappPhone", e.target.value)} />
                  </Field>
                  {settings.rsvpMode === "whatsapp" && (
                    <Field className="col-span-full" label="Mensaje al confirmar">
                      <textarea rows={2} value={settings.whatsappMessage} onChange={(e) => update("whatsappMessage", e.target.value)}
                        placeholder="¡Hola {{name}}! Confirmo mi asistencia a {{event}}. {{link}}" />
                    </Field>
                  )}
                </div>
              </fieldset>
              {advanced && (
                <fieldset className="home-card" disabled={save.isPending}>
                  <h3>Envío y disponibilidad</h3>
                  <Field label="Mensaje de invitación">
                    <textarea rows={3} value={settings.inviteMessage} onChange={(e) => update("inviteMessage", e.target.value)}
                      placeholder="Hola {{name}}, confirma tu asistencia a {{event}}: {{link}}" />
                  </Field>
                  <p>Usa {"{{name}}"}, {"{{event}}"} y {"{{link}}"}. Déjalo vacío para usar el mensaje predeterminado.</p>
                  <Field label="Activo desde">
                    <input type="datetime-local" value={settings.activeFrom} onChange={(e) => update("activeFrom", e.target.value)} />
                  </Field>
                  <Field label="Activo hasta">
                    <input type="datetime-local" value={settings.activeTo} onChange={(e) => update("activeTo", e.target.value)} />
                  </Field>
                </fieldset>
              )}
            </form>
          </div>
          {save.isError && <p role="alert" className="text-[var(--shell-danger)]">{save.error instanceof ApiError ? save.error.message : "No se pudo guardar."}</p>}
          <footer className="home-footer">
            <a href={publicPath} target="_blank" rel="noreferrer">Probar enlace</a>
            <button type="button" disabled={save.isPending} onClick={() => { setChanges({}); save.reset(); }}>Restablecer</button>
            {dirty && <button className="home-submit" type="submit" form="event-settings" disabled={save.isPending}>
              {save.isPending ? "Guardando…" : "Guardar cambios"}
            </button>}
          </footer>
        </aside>
        </>}
      </div>
      <ShareModal open={modal === "share"} title={name} publicUrl={publicUrl} status={settings.status}
        onClose={() => setModal((current) => current === "share" ? null : current)}
        onStatusChange={outlet ? undefined : (value) => update("status", value)}
        onOpenSharePreview={() => setModal("card")} />
      {(modal === "preview" || modal === "card") && (
        <PreviewDialog onClose={() => setModal(null)}>
          {modal === "card" ? (
            <ShareMetaPreview title={design.meta?.title || name} description={design.meta?.description || ""}
              imageUrl={design.meta?.ogImage} themeColor={design.meta?.themeColor} pageUrl={publicUrl} />
          ) : (
            <InteractivePreview project={project} html={design.html} css={design.css} />
          )}
        </PreviewDialog>
      )}
    </div>
  );
}

function Metrics({ data }: { data: DeProjectDashboard }) {
  const { metrics, recent_confirmations: recent } = data;
  const { by_status: counts, assigned, confirmed_seats: seats } = metrics;
  const total = metrics.max_capacity || Math.max(assigned, seats);
  const percent = total ? Math.min(100, 100 * seats / total) : 0;
  return (
    <>
      <section className="home-card">
        <div className="home-row">
          <h3>Lugares confirmados</h3>
          <Link to="invitados" className="home-link">Invitados</Link>
        </div>
        <div className="home-counts">
          <div className="home-ring" style={{ background: `conic-gradient(var(--shell-ok) ${percent}%, var(--shell-fill) 0)` }}>
            <div><strong>{seats} de {total}</strong>lugares</div>
          </div>
          <dl>
            <div><dt>Confirmados</dt><dd className="text-[var(--shell-ok)]">{counts.confirmed.guests}</dd></div>
            <div><dt>Pendientes</dt><dd>{counts.pending.guests + counts.sent.guests}</dd></div>
            <div><dt>No asistirán</dt><dd>{counts.declined.guests}</dd></div>
            <div><dt>Cupos asignados</dt><dd>{assigned}</dd></div>
          </dl>
        </div>
      </section>
      <section className="home-card home-recent">
        <div className="home-row"><h3>Últimas confirmaciones</h3><MailCheck size={16} /></div>
        {recent?.length ? (
          <ul>
            {recent.map((guest) => (
              <li key={guest.pid} className="home-row py-1">
                <span className="truncate text-[var(--shell-ink)]">{guest.name}</span>
                <span className="shrink-0">{guest.confirmed_count} de {guest.quota} pases · {relativeTime(guest.confirmed_at)}</span>
              </li>
            ))}
          </ul>
        ) : <p>Aún no hay confirmaciones. Cuando un invitado confirme, aparecerá aquí.</p>}
      </section>
    </>
  );
}

function PreviewDialog({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return (
    <dialog ref={dialog} className="home-preview home-panel" aria-label="Vista previa" onClose={onClose}>
      <div className="home-row"><h2>Vista previa</h2><button type="button" onClick={onClose} aria-label="Cerrar"><X size={18} /></button></div>
      {children}
    </dialog>
  );
}

function InteractivePreview({ project, html, css }: { project: DeProject; html: string; css: string }) {
  const src = useDeIframeSrc(useMemo(() => deDocumentSrcDoc({
    title: project.name, html, css,
    bootstrap: inviteOverlayBootstrap(extractNairiConfig(html)) + rsvpBootstrapScript(buildRsvpConfig({
      name: project.name,
      slug: project.slug,
      rsvp_mode: project.rsvp_mode || "whatsapp",
      whatsapp_phone: project.whatsapp_phone ?? null,
      whatsapp_message: project.whatsapp_message ?? null,
    })),
  }), [project, html, css]));
  return src ? <iframe title={project.name} src={src} sandbox={DE_IFRAME_SANDBOX} /> : null;
}
