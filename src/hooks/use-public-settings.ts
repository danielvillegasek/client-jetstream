import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";

/** Cached public settings map (feature flags like Google login). */
export function usePublicSettings() {
  return useQuery({
    queryKey: ["settings", "public"],
    queryFn: () => api.publicSettings(),
    staleTime: 60_000,
    retry: false,
  });
}
