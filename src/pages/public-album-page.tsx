import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";

import { ApiError, api } from "@/lib/api";

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Public `/a/:token` — guests open the table QR here. */
export function PublicAlbumPage() {
  const { token = "" } = useParams<{ token: string }>();
  const query = useQuery({
    queryKey: ["de-public-album", token],
    queryFn: () => api.getPublicAlbum(token),
    enabled: Boolean(token),
    retry: false,
  });

  const album = query.data?.album;
  const photos = query.data?.photos ?? [];

  return (
    <main className="hig-app min-h-dvh bg-[var(--color-ivory)] px-4 py-6 text-[var(--color-ink)]">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-[28px] font-semibold leading-8">
          {query.isLoading ? "Cargando…" : album?.title || "Álbum"}
        </h1>
        {album ? (
          <p className="mt-1 text-[17px] text-[var(--color-muted)]">
            {formatBytes(album.used_bytes)} de {formatBytes(album.max_bytes)}
          </p>
        ) : null}
        {query.isError ? (
          <p className="mt-6 text-[17px]">
            {query.error instanceof ApiError && query.error.status === 403
              ? "Este álbum está apagado."
              : "No se pudo abrir el álbum."}
          </p>
        ) : null}
        {photos.length > 0 ? (
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((photo) => (
              <li key={photo.pid} className="overflow-hidden rounded-2xl bg-white">
                <img
                  src={`/media/${encodeURIComponent(photo.media_pid)}?size=thumb`}
                  alt={photo.uploader_name || "Foto"}
                  className="aspect-square w-full object-cover"
                />
              </li>
            ))}
          </ul>
        ) : album ? (
          <p className="mt-8 text-[17px] text-[var(--color-muted)]">Todavía no hay fotos.</p>
        ) : null}
      </div>
    </main>
  );
}
