import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { api, type Me } from "@/lib/api";

type AuthContextValue = {
  user: Me | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  loginError: Error | null;
  isLoggingIn: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [bootstrapped, setBootstrapped] = useState(false);
  const [enabled, setEnabled] = useState(() => api.hasSession());

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (api.hasSession()) {
        await api.restore();
        if (!cancelled) setEnabled(api.hasSession());
      }
      if (!cancelled) setBootstrapped(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: () => api.me(),
    enabled: bootstrapped && enabled,
    retry: false,
  });

  const loginMutation = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      api.login(email, password),
    onSuccess: async () => {
      setEnabled(true);
      await queryClient.invalidateQueries({ queryKey: ["me"] });
    },
  });

  const login = useCallback(
    async (email: string, password: string) => {
      await loginMutation.mutateAsync({ email, password });
    },
    [loginMutation],
  );

  const logout = useCallback(async () => {
    setEnabled(false);
    queryClient.setQueryData(["me"], null);
    await api.logout();
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: meQuery.data ?? null,
      loading: !bootstrapped || (enabled && meQuery.isLoading),
      login,
      logout,
      loginError: loginMutation.error,
      isLoggingIn: loginMutation.isPending,
    }),
    [
      bootstrapped,
      enabled,
      meQuery.data,
      meQuery.isLoading,
      login,
      logout,
      loginMutation.error,
      loginMutation.isPending,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
