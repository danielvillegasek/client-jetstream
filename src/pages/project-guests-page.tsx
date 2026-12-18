import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCheck, ChevronRight, Clock3, Copy, Mail, MessageCircle, Pencil, Phone, Plus, RefreshCw, Search, Ticket, Trash2, Users } from "lucide-react";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { useOutletContext } from "react-router-dom";

import {
  DestructiveButton,
  EmptyPanel,
  ErrorText,
  Field,
  IconButton,
  PageHeader,
  PrimaryButton,
  ProgressRing,
  ProjectPage,
  SecondaryButton,
  Sheet,
  fieldClass,
} from "@/components/project/project-ui";
import { ApiError, api } from "@/lib/api";
import { fillInviteMessage } from "@/lib/de/apply-rsvp-settings";
import { initials } from "@/lib/de/seating-geometry";
import type { DeGuest } from "@/lib/de/types";
import type { StudioContext } from "@/pages/project-home-page";

type StatusFilter = "all" | "pending" | "sent" | "confirmed" | "declined";

const filters: StatusFilter[] = ["all", "pending", "sent", "confirmed", "declined"];

function statusLabel(status: string) {
  if (status === "all") return "Todos";
  if (status === "confirmed") return "Confirmó";
  if (status === "declined") return "No asiste";
  if (status === "sent") return "Enviado";
  return "Pendiente";
}

export function ProjectGuestsPage() {
  const { project } = useOutletContext<StudioContext>();
  const { pid } = project;
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<DeGuest | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [quota, setQuota] = useState("1");
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<DeGuest | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [selection, setSelection] = useState("");
  const inspector = useRef<HTMLElement>(null);

  const guestsQuery = useQuery({
    queryKey: ["de-guests", pid, "all"],
    queryFn: () => api.allGuests(pid),
    enabled: Boolean(pid),
  });

  const rows = guestsQuery.data ?? [];
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((guest) => {
      if (status !== "all" && guest.status !== status) return false;
      if (!q) return true;
      return [guest.name, guest.email, guest.phone].some((value) =>
        (value ?? "").toLowerCase().includes(q),
      );
    });
  }, [rows, search, status]);

  const guest = visible.find((row) => row.pid === selection) ?? visible[0];

  function refreshGuests() {
    for (const queryKey of [["de-guests", pid], ["de-project", pid], ["de-project-dashboard", pid]]) {
      void queryClient.invalidateQueries({ queryKey });
    }
  }

  function resetForm() {
    setName("");
    setEmail("");
    setPhone("");
    setQuota("1");
    setFormError(null);
  }

  function openCreate() {
    resetForm();
    setEditing(null);
    setCreateOpen(true);
  }

  function openEdit(guest: DeGuest) {
    setEditing(guest);
    setName(guest.name);
    setEmail(guest.email ?? "");
    setPhone(guest.phone ?? "");
    setQuota(String(guest.quota));
    setFormError(null);
    setCreateOpen(true);
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      const body = {
        name: name.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
        quota: Math.max(1, Number(quota) || 1),
      };
      return editing
        ? api.updateGuest(pid, editing.pid, body)
        : api.createGuest(pid, body);
    },
    onSuccess: (row) => {
      setSelection(row.pid);
      setSearch("");
      setStatus("all");
      setNotice(null);
      setCreateOpen(false);
      setEditing(null);
      resetForm();
      refreshGuests();
    },
    onError: (err) => {
      setFormError(err instanceof ApiError ? err.message : "No se pudo guardar.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (guest: DeGuest) => api.deleteGuest(pid, guest.pid),
    onSuccess: () => {
      setDeleting(null);
      setDeleteError(null);
      setNotice(null);
      refreshGuests();
    },
    onError: (err) => {
      setDeleteError(err instanceof ApiError ? err.message : "No se pudo eliminar.");
    },
  });

  const sendMutation = useMutation({
    mutationFn: ({ guest, channel }: { guest: DeGuest; channel: "whatsapp" | "email" }) =>
      api.sendGuest(pid, guest.pid, channel),
    onSuccess: (_row, vars) => {
      refreshGuests();
      const link = vars.guest.invite_path ? `${window.location.origin}${vars.guest.invite_path}` : "";
      const text = fillInviteMessage(project?.invite_message, {
        name: vars.guest.name,
        event: project?.name ?? "el evento",
        link,
      });
      if (vars.channel === "whatsapp") {
        const digits = vars.guest.phone?.replace(/\D/g, "") ?? "";
        if (digits) {
          window.open(
            `https://wa.me/${digits}?text=${encodeURIComponent(text)}`,
            "_blank",
            "noopener,noreferrer",
          );
        }
        setNotice("WhatsApp abierto con el mensaje de invitación.");
      } else {
        setNotice("El envío por correo quedó registrado.");
      }
    },
    onError: (err) => {
      setNotice(err instanceof ApiError ? err.message : "No se pudo enviar.");
    },
  });

  const assigned = rows.reduce((sum, guest) => sum + guest.quota, 0);
  const confirmed = rows.reduce(
    (sum, guest) => sum + (guest.status === "confirmed" ? guest.confirmed_count : 0),
    0,
  );

  const waiting = rows.filter((row) => row.status === "pending" || row.status === "sent").length;
  const capacity = project?.max_capacity || assigned;

  async function copyInvite(row: DeGuest) {
    try {
      await navigator.clipboard.writeText(fillInviteMessage(project?.invite_message, {
        name: row.name, event: project?.name ?? "el evento",
        link: `${window.location.origin}${row.invite_path}`,
      }));
      setNotice("Mensaje de invitación copiado.");
    } catch {
      setNotice("No se pudo copiar el mensaje. Revisa el permiso del portapapeles.");
    }
  }

  return (
    <ProjectPage className="section-split">
      <section className="home-panel section-main guest-list">
        <PageHeader title="Invitados" actions={
          <button type="button" className="home-editor" onClick={openCreate}><Plus size={16} />Invitar</button>
        } />
        <div className="guest-summary">
          <div><Users /><strong>{rows.length}</strong><span>{rows.length === 1 ? "Invitado" : "Invitados"}</span></div>
          <div><CheckCheck /><strong>{confirmed}</strong><span>Pases confirmados</span></div>
          <div><Clock3 /><strong>{waiting}</strong><span>Sin respuesta</span></div>
        </div>
        <div className="home-row">
          <label className="home-search flex-1">
            <Search size={16} />
            <input type="search" aria-label="Buscar invitados" placeholder="Buscar por nombre, correo o teléfono"
              value={search} onChange={(e) => { setSearch(e.target.value); setNotice(null); }} />
          </label>
          <IconButton label="Actualizar invitados" disabled={guestsQuery.isFetching} onClick={refreshGuests}>
            <RefreshCw size={15} />
          </IconButton>
        </div>
        <div className="guest-filters home-segments" role="group" aria-label="Estado de la invitación">
          {filters.map((filter) => (
            <button key={filter} type="button" aria-pressed={status === filter}
              onClick={() => { setStatus(filter); setNotice(null); }}>{statusLabel(filter)}</button>
          ))}
        </div>
        {guestsQuery.isError ? <ErrorText>No se pudo actualizar la lista. Inténtalo de nuevo.</ErrorText> : null}
        {guestsQuery.isLoading ? <p role="status">Cargando invitados…</p> : visible.length ? (
          <>
            <div className="guest-grid guest-columns" aria-hidden>
              <span>Nombre y contacto</span><span>Pases</span><span>Estado</span>
            </div>
            <ul className="section-scroll guest-rows" aria-label="Lista de invitados">
              {visible.map((row) => (
                <li key={row.pid}>
                  <button type="button" className="guest-grid" aria-pressed={row.pid === guest?.pid}
                    onClick={() => {
                      setSelection(row.pid);
                      setNotice(null);
                      inspector.current?.scrollIntoView({ block: "nearest" });
                    }}>
                    <span className="guest-identity">
                      <span aria-hidden className="guest-avatar">{initials(row.name)}</span>
                      <span className="min-w-0">
                        <strong className="block truncate">{row.name}</strong>
                        <span className="block truncate">{row.email || row.phone || "Sin contacto"}</span>
                      </span>
                    </span>
                    <span aria-label={`${row.confirmed_count} de ${row.quota} pases`}>{row.confirmed_count} / {row.quota}</span>
                    <span className="guest-status" data-state={row.status}>{statusLabel(row.status)}</span>
                    <ChevronRight size={15} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <footer className="home-row section-foot">
              <span>{visible.length !== rows.length && `${visible.length} de `}{rows.length} {rows.length === 1 ? "invitado" : "invitados"}</span>
              <span>{assigned} {assigned === 1 ? "pase asignado" : "pases asignados"}</span>
            </footer>
          </>
        ) : !guestsQuery.isError && (
          <EmptyPanel icon={<Users />} title={rows.length ? "Sin coincidencias" : "Tu lista está vacía"}>
            {rows.length ? <SecondaryButton onClick={() => { setSearch(""); setStatus("all"); }}>Limpiar filtros</SecondaryButton>
              : <p>Usa Invitar para agregar personas y asignarles pases.</p>}
          </EmptyPanel>
        )}
      </section>
      <aside ref={inspector} className="home-panel section-inspector" aria-label="Inspector de invitados">
        <div className="home-row">
          <h2>Inspector</h2>
          {guest && <SecondaryButton onClick={() => openEdit(guest)}><Pencil size={14} />Editar</SecondaryButton>}
        </div>
        {guest && (
          <section className="home-card guest-profile">
            <span aria-hidden className="guest-avatar">{initials(guest.name)}</span>
            <h3>{guest.name}</h3>
            <span className="guest-status" data-state={guest.status}>{statusLabel(guest.status)}</span>
            <div className="guest-contact">
              <p><Mail />{guest.email || "Sin correo"}</p>
              <p><Phone />{guest.phone || "Sin teléfono"}</p>
              <p><Ticket />{guest.confirmed_count} de {guest.quota} pases confirmados</p>
            </div>
            <div className="guest-actions">
              <PrimaryButton disabled={!guest.phone?.trim() || sendMutation.isPending}
                onClick={() => sendMutation.mutate({ guest, channel: "whatsapp" })}>
                <MessageCircle size={16} />Enviar por WhatsApp
              </PrimaryButton>
              <SecondaryButton disabled={!guest.invite_path} onClick={() => void copyInvite(guest)}>
                <Copy size={15} />Copiar mensaje
              </SecondaryButton>
              <SecondaryButton disabled={!guest.email || sendMutation.isPending}
                onClick={() => sendMutation.mutate({ guest, channel: "email" })}>
                <Mail size={15} />Registrar envío por correo
              </SecondaryButton>
            </div>
          </section>
        )}
        {notice && <p role="status">{notice}</p>}
        <section className="home-card">
          <h3>Capacidad del evento</h3>
          <div className="home-counts">
            <ProgressRing value={confirmed} total={capacity} label="ocupado" />
            <dl>
              <div><dt>Confirmados</dt><dd>{confirmed}</dd></div>
              <div><dt>Asignados</dt><dd>{assigned}</dd></div>
              <div><dt>Límite</dt><dd>{project?.max_capacity || "Sin límite"}</dd></div>
            </dl>
          </div>
        </section>
        {guest && <DestructiveButton onClick={() => { setDeleteError(null); setDeleting(guest); }}>
          <Trash2 size={15} />Eliminar invitado
        </DestructiveButton>}
      </aside>
      {createOpen ? (
        <Sheet
          title={editing ? "Editar invitado" : "Nuevo invitado"}
          description={
            editing
              ? "Corrige nombre, teléfono o cupos. WhatsApp usa el teléfono del invitado."
              : "Los cupos asignados cuentan contra la capacidad del evento."
          }
          titleId="guest-sheet-title"
          onClose={() => {
            setCreateOpen(false);
            setEditing(null);
            resetForm();
          }}
        >
          <form
            className="grid gap-3"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              saveMutation.mutate();
            }}
          >
            <Field label="Nombre">
              <input className={fieldClass} value={name} required onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Correo">
              <input
                type="email"
                className={fieldClass}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Teléfono (WhatsApp)">
              <input
                type="tel"
                className={fieldClass}
                value={phone}
                placeholder="52999…"
                onChange={(e) => setPhone(e.target.value)}
              />
            </Field>
            <Field label="Cupos">
              <input
                type="number"
                min={1}
                className={fieldClass}
                value={quota}
                onChange={(e) => setQuota(e.target.value)}
              />
            </Field>
            {formError ? <ErrorText>{formError}</ErrorText> : null}
            <div className="flex justify-end gap-2 pt-2">
              <SecondaryButton
                onClick={() => {
                  setCreateOpen(false);
                  setEditing(null);
                  resetForm();
                }}
              >
                Cancelar
              </SecondaryButton>
              <PrimaryButton type="submit" disabled={saveMutation.isPending}>
                {editing ? "Guardar" : "Crear"}
              </PrimaryButton>
            </div>
          </form>
        </Sheet>
      ) : null}

      {deleting ? (
        <Sheet
          title="Eliminar invitado"
          description={`Se eliminará «${deleting.name}».`}
          titleId="guest-delete-title"
          onClose={() => {
            setDeleting(null);
            setDeleteError(null);
          }}
        >
          {deleteError ? <ErrorText>{deleteError}</ErrorText> : null}
          <div className="flex justify-end gap-2">
            <SecondaryButton onClick={() => setDeleting(null)}>Cancelar</SecondaryButton>
            <DestructiveButton
              disabled={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate(deleting)}
            >
              Eliminar
            </DestructiveButton>
          </div>
        </Sheet>
      ) : null}
    </ProjectPage>
  );
}
