import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowUpRight, CheckCircle2, ChevronRight, Circle, Gift, Wallet } from "lucide-react";
import { Link, useOutletContext } from "react-router-dom";

import { ModuleGate } from "@/components/project/project-shell";
import {
  ErrorText,
  EmptyPanel,
  Field,
  PageHeader,
  PrimaryButton,
  ProgressRing,
  ProjectPage,
  fieldClass,
} from "@/components/project/project-ui";
import { ProjectAlbumPage as AlbumPage } from "@/pages/project-album-page";
import { ProjectGuestsPage as GuestsPage } from "@/pages/project-guests-page";
import type { StudioContext } from "@/pages/project-home-page";
import { ProjectSeatingPage as SeatingPage } from "@/pages/project-seating-page";
import { ApiError, api } from "@/lib/api";
import { parseInviteDocument } from "@/lib/de/invite-document";
import {
  FESTIVITIES,
  MODULE_KEYS,
  PROJECT_NAV,
  festivityLabel,
  isFestivityId,
  normalizeModules,
  presetFor,
  type ProjectModuleKey,
} from "@/lib/de/project-modules";

const moduleHelp: Record<ProjectModuleKey, string> = {
  invitation: "Diseño y contenido de la invitación",
  guests: "Pases, envíos y confirmaciones",
  seating: "Plano del salón y asignación de lugares",
  budget: "Estimación de gastos por categoría",
  tasks: "Avance de los preparativos",
  gifts: "Regalos incluidos en la invitación",
  album: "Galería compartida y acceso por QR",
};

export function ProjectDetailsPage() {
  const { project } = useOutletContext<StudioContext>();
  const { pid } = project;
  const queryClient = useQueryClient();
  const [name, setName] = useState(project.name);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName(project.name);
  }, [project.name]);

  const saveMutation = useMutation({
    mutationFn: (body: { name?: string; festivity?: string; modules?: Record<string, boolean> }) =>
      api.updateProject(pid, body),
    onSuccess: (row) => {
      setError(null);
      queryClient.setQueryData(["de-project", pid], row);
      void queryClient.invalidateQueries({ queryKey: ["de-projects"] });
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : "No se pudo guardar.");
    },
  });

  const festivity = project.festivity ?? "";
  const modules = normalizeModules(project.modules);

  function onFestivity(next: string) {
    if (next === festivity) return;
    if (isFestivityId(next)) {
      saveMutation.mutate({ festivity: next, modules: presetFor(next) });
      return;
    }
    saveMutation.mutate({ festivity: "" });
  }

  function onToggle(key: ProjectModuleKey) {
    saveMutation.mutate({ modules: { [key]: !modules[key] } });
  }

  return (
    <ProjectPage className="section-split">
      <section className="home-panel section-main">
        <PageHeader title="Secciones del evento" description="Los cambios de visibilidad se guardan automáticamente."
          actions={<span className="home-status">{MODULE_KEYS.filter((key) => modules[key]).length} de {MODULE_KEYS.length} activas</span>} />
        <ul className="section-scroll section-list">
          {PROJECT_NAV.map(({ key, label, icon }) => {
            if (key === "home" || key === "details") return null;
            return (
              <li key={key}>
                <button type="button" role="switch" aria-checked={modules[key]} disabled={saveMutation.isPending}
                  onClick={() => onToggle(key)} className="section-line">
                  <i className={`section-icon ${icon}`} aria-hidden />
                  <span><strong>{label}</strong>{moduleHelp[key]}</span>
                  <span className="section-switch" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
        {error && <ErrorText>{error}</ErrorText>}
      </section>
      <aside className="home-panel section-inspector">
      <h2>Detalles</h2>
      <form
        className="home-card"
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = name.trim();
          if (!trimmed || trimmed === project.name) return;
          saveMutation.mutate({ name: trimmed });
        }}
      >
        <Field label="Nombre">
          <span className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`${fieldClass} flex-1`}
            />
            <PrimaryButton
              type="submit"
              disabled={!name.trim() || name.trim() === project.name || saveMutation.isPending}
            >
              Guardar
            </PrimaryButton>
          </span>
        </Field>
      </form>

      <div className="home-card">
      <Field label="Festividad">
        <select
          value={isFestivityId(festivity) ? festivity : ""}
          disabled={saveMutation.isPending}
          onChange={(e) => onFestivity(e.target.value)}
          className={fieldClass}
        >
          <option value="">Sin clasificar</option>
          {FESTIVITIES.map((id) => (
            <option key={id} value={id}>
              {festivityLabel(id)}
            </option>
          ))}
        </select>
      </Field>

      <p>Al elegir una festividad se aplicarán las secciones recomendadas. Después puedes ajustar cada una.</p>
      </div>
      <Link to=".." className="section-line home-card"><span><strong>Datos del evento</strong>Estado, cupos y confirmación</span><ChevronRight size={16} /></Link>
      </aside>
    </ProjectPage>
  );
}

export function ProjectGuestsPage() {
  return (
    <ModuleGate moduleKey="guests">
      <GuestsPage />
    </ModuleGate>
  );
}

export function ProjectSeatingPage() {
  return (
    <ModuleGate moduleKey="seating">
      <SeatingPage />
    </ModuleGate>
  );
}

export function ProjectAlbumPage() {
  return (
    <ModuleGate moduleKey="album">
      <AlbumPage />
    </ModuleGate>
  );
}

export function ProjectTasksPage() {
  const { project, assigned, tableCount, albumEnabled } = useOutletContext<StudioContext>();
  const modules = normalizeModules(project.modules);
  const steps = [
    { label: "Elegir la festividad", to: "detalles", done: Boolean(project.festivity) },
    ...(modules.invitation ? [{ label: "Diseñar la invitación", to: "invitacion", done: !!project.html?.trim() }] : []),
    ...(modules.guests ? [{ label: "Agregar invitados", to: "invitados", done: assigned == null ? undefined : assigned > 0 }] : []),
    ...(modules.seating ? [{ label: "Colocar las primeras mesas", to: "mesas", done: tableCount == null ? undefined : tableCount > 0 }] : []),
    ...(modules.album ? [{ label: "Activar el álbum compartido", to: "momentos", done: albumEnabled }] : []),
    ...(modules.invitation ? [{ label: "Publicar la invitación", to: "", done: project.status === "published" }] : []),
  ];
  const complete = steps.filter((step) => step.done).length;
  const next = steps.find((step) => step.done === false);
  const checked = steps.every((step) => step.done != null);
  return (
    <ModuleGate moduleKey="tasks">
      <ProjectPage className="section-split">
        <section className="home-panel section-main">
          <PageHeader title="Pendientes" description="El avance se actualiza con los cambios del evento." />
          <ul className="section-scroll section-list">
            {steps.map(({ label, to, done }) => (
              <li key={to}>
                <Link to={`../${to}`} className="section-line">
                  {done ? <CheckCircle2 color="var(--shell-ok)" /> : <Circle />}
                  <span><strong>{label}</strong>{done == null ? "Sin verificar" : done ? "Listo" : "Pendiente"}</span>
                  <ChevronRight size={16} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <aside className="home-panel section-inspector">
          <h2>Avance del evento</h2>
          <div className="home-card">
            <div className="home-counts">
              <ProgressRing value={complete} total={steps.length} label="listo" />
              <strong>{complete} de {steps.length} preparativos</strong>
            </div>
            {next ? <Link className="home-editor" to={`../${next.to}`}>{next.label}<ArrowUpRight size={15} /></Link>
              : checked && <p>Completaste todos los preparativos.</p>}
          </div>
        </aside>
      </ProjectPage>
    </ModuleGate>
  );
}

const costs = ["Lugar y mobiliario", "Comida y bebidas", "Música", "Fotografía y video", "Decoración", "Otros"];
const money = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

export function ProjectBudgetPage() {
  const { assigned: people = 0 } = useOutletContext<StudioContext>();
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [limit, setLimit] = useState("");
  const total = costs.reduce((sum, name) => sum + Number(amounts[name] || 0), 0);
  const remaining = Number(limit) - total;
  return (
    <ModuleGate moduleKey="budget">
      <ProjectPage className="section-split">
        <section className="home-panel section-main">
          <PageHeader title="Presupuesto" description="Estimación en MXN. Los importes se pierden al salir de esta vista." />
          <ul className="section-scroll section-list">
            {costs.map((name) => (
              <li key={name}>
                <label className="section-line">
                  <span><strong>{name}</strong>
                    <progress value={Number(amounts[name] || 0)} max={total || 1} aria-label={`Proporción de ${name}`} />
                  </span>
                  <input type="number" min="0" step="0.01" inputMode="decimal" placeholder="0.00"
                    value={amounts[name] ?? ""} onChange={(e) => setAmounts({ ...amounts, [name]: e.target.validity.rangeUnderflow ? "" : e.target.value })}
                    className={`${fieldClass} max-w-[40%] text-right`} />
                </label>
              </li>
            ))}
          </ul>
        </section>
        <aside className="home-panel section-inspector">
          <h2>Estimación</h2>
          <div className="home-card">
            <Field label="Presupuesto disponible">
              <input type="number" min="0" step="0.01" inputMode="decimal" placeholder="0.00" value={limit}
                onChange={(e) => setLimit(e.target.validity.rangeUnderflow ? "" : e.target.value)} className={fieldClass} />
            </Field>
            <div className="home-row"><Wallet size={18} />Total<strong>{money.format(total)}</strong></div>
            {limit && <div className="home-row">{remaining < 0 ? "Excedente" : "Disponible"}
              <span style={{ color: remaining < 0 ? "var(--shell-danger)" : "var(--shell-ok)" }}>{money.format(Math.abs(remaining))}</span>
            </div>}
            {people > 0 && <div className="home-row">Por pase asignado<span>{money.format(total / people)}</span></div>}
          </div>
        </aside>
      </ProjectPage>
    </ModuleGate>
  );
}

export function ProjectGiftsPage() {
  const { project } = useOutletContext<StudioContext>();
  const doc = parseInviteDocument(project.document);
  const table = doc?.screens.flatMap((screen) => screen.blocks).find((block) => block.type === "giftTable" && block.visible !== false);
  const values = doc?.variables?.values;
  const gifts = table && Array.isArray(values?.gifts)
    ? values.gifts.filter((item): item is Record<string, unknown> => !!item && typeof item === "object") : [];
  const link = values?.giftsLink;
  const href = String(table?.props?.href ?? (link && typeof link === "object" && "href" in link ? link.href : ""));
  const editor = normalizeModules(project?.modules).invitation;
  return (
    <ModuleGate moduleKey="gifts">
      <ProjectPage className="section-split">
        <section className="home-panel section-main">
          <PageHeader title="Mesa de regalos" description="Lista del diseño de la invitación" />
          {gifts.length ? (
            <ul className="section-scroll section-list">
              {gifts.map((gift, i) => (
                <li key={i} className="section-line">
                  <Gift size={19} /><span><strong>{String(gift.name ?? "")}</strong>{String(gift.store ?? "")}</span>
                  <span className="home-link">{String(gift.status ?? "")}</span>
                </li>
              ))}
            </ul>
          ) : <EmptyPanel icon={<Gift />} title="Sin regalos en la lista">
            <p>Esta vista muestra los artículos del bloque Mesa de regalos de la invitación.</p>
          </EmptyPanel>}
        </section>
        <aside className="home-panel section-inspector">
          <h2>Inspector</h2>
          <section className="home-card">
            <div className="home-row"><h3>Regalos</h3>{gifts.length}</div>
            {table && /^https?:\/\//i.test(href) ? <a href={href} target="_blank" rel="noreferrer" className="home-link">Abrir mesa externa ↗</a>
              : <p>No hay una mesa externa vinculada.</p>}
            <Link className="home-editor" to={editor ? "../invitacion" : "../detalles"}>
              {editor ? "Abrir el editor visual" : "Configurar secciones"}<ArrowUpRight size={15} />
            </Link>
          </section>
        </aside>
      </ProjectPage>
    </ModuleGate>
  );
}

export function ProjectInviteGate({ children }: { children: ReactNode }) {
  return <ModuleGate moduleKey="invitation">{children}</ModuleGate>;
}
