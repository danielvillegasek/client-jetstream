import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, Copy, Download, RefreshCw, Trash2 } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import {
  DestructiveButton,
  EmptyPanel,
  ErrorText,
  Field,
  IconButton,
  PageHeader,
  PrimaryButton,
  ProjectLoading,
  ProjectPage,
  SecondaryButton,
  Sheet,
  fieldClass,
} from "@/components/project/project-ui";
import { ApiError, api } from "@/lib/api";
import type { DeAlbumPhoto } from "@/lib/de/types";

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function ProjectAlbumPage() {
  const { pid = "" } = useParams<{ pid: string }>();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [maxGb, setMaxGb] = useState("20");
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<DeAlbumPhoto | null>(null);
  const [rotateOpen, setRotateOpen] = useState(false);
  const [qrUrl, setQrUrl] = useState("");

  const albumQuery = useQuery({
    queryKey: ["de-album", pid],
    queryFn: () => api.getAlbum(pid),
    enabled: Boolean(pid),
  });
  const photosQuery = useQuery({
    queryKey: ["de-album-photos", pid],
    queryFn: () => api.listAlbumPhotos(pid),
    enabled: Boolean(pid),
  });

  const album = albumQuery.data;
  const photos = photosQuery.data?.rows ?? [];
  const publicUrl = album?.public_path ? `${window.location.origin}${album.public_path}` : "";

  useEffect(() => {
    if (!album) return;
    setTitle(album.title);
    setEnabled(album.enabled);
    setMaxGb(String(Math.round((album.max_bytes / (1024 * 1024 * 1024)) * 100) / 100));
  }, [album]);

  useEffect(() => {
    if (!publicUrl) {
      setQrUrl("");
      return;
    }
    let cancelled = false;
    void QRCode.toDataURL(publicUrl, { margin: 1, width: 280 }).then((url) => {
      if (!cancelled) setQrUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [publicUrl]);

  const saveMutation = useMutation({
    mutationFn: (body: { title?: string; enabled?: boolean; max_bytes?: number; rotate_token?: boolean }) =>
      api.updateAlbum(pid, body),
    onSuccess: () => {
      setError(null);
      setInfo("Álbum guardado.");
      setRotateOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["de-album", pid] });
    },
    onError: (err) => {
      setInfo(null);
      setError(err instanceof ApiError ? err.message : "No se pudo guardar.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (photo: DeAlbumPhoto) => api.deleteAlbumPhoto(pid, photo.pid),
    onSuccess: () => {
      setDeleting(null);
      void queryClient.invalidateQueries({ queryKey: ["de-album", pid] });
      void queryClient.invalidateQueries({ queryKey: ["de-album-photos", pid] });
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : "No se pudo eliminar la foto.");
    },
  });

  if (albumQuery.isLoading || !album) {
    return (
      <ProjectLoading>
        {albumQuery.isError ? "No se pudo cargar el álbum." : "Cargando álbum…"}
      </ProjectLoading>
    );
  }

  const usedPct = album.max_bytes > 0 ? Math.min(100, Math.round((album.used_bytes / album.max_bytes) * 100)) : 0;

  return (
    <ProjectPage className="section-split">
      <section className="home-panel section-main">
        <PageHeader title="Momentos" description={`${album.title} · ${photos.length} fotos`}
          actions={<SecondaryButton disabled={photosQuery.isFetching} onClick={() => void photosQuery.refetch()}>
            <RefreshCw size={15} />Actualizar
          </SecondaryButton>} />
        {photosQuery.isError ? <ErrorText>No se pudieron cargar las fotos.</ErrorText>
          : photosQuery.isLoading ? <p role="status">Cargando fotos…</p> : !photos.length ? (
            <EmptyPanel icon={<Camera />} title="Aún no hay fotos">
              <p>{album.enabled ? "Comparte el código QR para que tus invitados suban sus fotos."
                : "Activa el álbum, guarda los ajustes y comparte el código QR."}</p>
            </EmptyPanel>
          ) : (
            <ul className="section-scroll album-grid">
              {photos.map((photo) => (
                <li key={photo.pid}>
                  <img src={`/media/${encodeURIComponent(photo.media_pid)}?size=thumb`} loading="lazy"
                    alt={photo.uploader_name || "Foto del álbum"} className="aspect-square w-full object-cover" />
                  <div className="home-row p-2">
                    <span className="truncate"><strong className="block truncate">{photo.uploader_name || "Anónimo"}</strong>
                      {formatBytes(photo.size_bytes)}</span>
                    <IconButton label="Eliminar foto" onClick={() => setDeleting(photo)}><Trash2 size={15} /></IconButton>
                  </div>
                </li>
              ))}
            </ul>
          )}
        <footer className="section-foot">
          <div className="home-row"><span>Almacenamiento</span>{formatBytes(album.used_bytes)} de {formatBytes(album.max_bytes)}</div>
          <progress value={usedPct} max={100} aria-label="Espacio utilizado" />
        </footer>
      </section>
      <aside className="home-panel section-inspector">
        <h2>Acceso al álbum</h2>
        <section className="home-card items-center">
          {qrUrl && <img src={qrUrl} alt={`Código QR del álbum ${album.title}`} className="w-36 rounded-xl" />}
          <div className="home-row flex-wrap justify-center">
            {qrUrl && <a className="home-link flex items-center gap-1" download="album-qr.png" href={qrUrl}><Download size={15} />Descargar QR</a>}
            <SecondaryButton disabled={!publicUrl} onClick={async () => {
              try {
                await navigator.clipboard.writeText(publicUrl);
                setInfo("Enlace copiado.");
              } catch { setInfo("No se pudo copiar el enlace."); }
            }}><Copy size={14} />Copiar enlace</SecondaryButton>
          </div>
          <button type="button" className="home-link" disabled={saveMutation.isPending} onClick={() => setRotateOpen(true)}>Generar otro enlace</button>
        </section>
        {info && <p role="status">{info}</p>}
        {error && <ErrorText>{error}</ErrorText>}
        <form className="home-card" onSubmit={(e) => {
          e.preventDefault();
          saveMutation.mutate({
            title: title.trim() || "Álbum de fotos", enabled,
            max_bytes: Math.round(Number(maxGb) * 1024 ** 3),
          });
        }}>
          <button type="button" className="home-row" role="switch" aria-checked={enabled} onClick={() => setEnabled(!enabled)}>
            <strong>Álbum público</strong><span className="section-switch" aria-hidden />
          </button>
          <Field label="Título">
            <input className={fieldClass} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Cupo máximo (GB)">
            <input type="number" required min={0.1} step={0.01} value={maxGb} className={fieldClass} onChange={(e) => setMaxGb(e.target.value)} />
          </Field>
          <PrimaryButton type="submit" disabled={saveMutation.isPending}>Guardar ajustes</PrimaryButton>
        </form>
      </aside>
      {deleting ? (
        <Confirm
          title="Eliminar foto"
          description="Se borra del álbum y del almacenamiento."
          confirmLabel="Eliminar"
          pending={deleteMutation.isPending}
          onCancel={() => setDeleting(null)}
          onConfirm={() => deleteMutation.mutate(deleting)}
        />
      ) : null}
      {rotateOpen ? (
        <Confirm
          title="Nueva liga pública"
          description="La URL y el QR actuales dejarán de funcionar. Imprime de nuevo el cartel."
          confirmLabel="Regenerar"
          pending={saveMutation.isPending}
          onCancel={() => setRotateOpen(false)}
          onConfirm={() => saveMutation.mutate({ rotate_token: true })}
        />
      ) : null}
    </ProjectPage>
  );
}

function Confirm({
  title,
  description,
  confirmLabel,
  pending,
  onCancel,
  onConfirm,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const destructive = confirmLabel === "Eliminar";
  return (
    <Sheet title={title} description={description} titleId="album-confirm-title" onClose={onCancel}>
      <div className="flex justify-end gap-2">
        <SecondaryButton onClick={onCancel}>Cancelar</SecondaryButton>
        {destructive ? (
          <DestructiveButton disabled={pending} onClick={onConfirm}>
            {confirmLabel}
          </DestructiveButton>
        ) : (
          <PrimaryButton disabled={pending} onClick={onConfirm}>
            {confirmLabel}
          </PrimaryButton>
        )}
      </div>
    </Sheet>
  );
}
