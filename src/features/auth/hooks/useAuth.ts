"use client";
import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { useAuthStore } from "@/stores/auth.store";
import { clearTokens, hasTokens, storeTokens } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import * as authApi from "../api/auth.api";
import type { AuthUser } from "../types/auth.types";
import type { LoginInput } from "../schemas/auth.schema";

export function useAuth() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const user = useAuthStore((s) => s.user);
  const status = useAuthStore((s) => s.status);
  const setUser = useAuthStore((s) => s.setUser);
  const setStatus = useAuthStore((s) => s.setStatus);
  const clear = useAuthStore((s) => s.clear);

  const hasPermission = useCallback(
    (permission: string) =>
      Boolean(user?.isSuperuser || user?.permissions.includes(permission)),
    [user]
  );

  const loadSession = useCallback(async () => {
    if (!hasTokens()) {
      setStatus("unauthenticated");
      return;
    }
    setStatus("loading");
    try {
      const res = await authApi.me();
      setUser(res.data);
    } catch {
      clearTokens();
      clear();
    }
  }, [setUser, setStatus, clear]);

  const login = useCallback(
    async (input: LoginInput): Promise<AuthUser> => {
      const res = await authApi.login(input);
      storeTokens(res.data.access, res.data.refresh);

      // Current servers include the full profile in the login response.
      // Retain compatibility with older servers during rolling deployments.
      if (Array.isArray(res.data.user.permissions) &&
          typeof res.data.user.isStaff === "boolean") {
        const user = res.data.user as AuthUser;
        setUser(user);
        return user;
      }
      const meRes = await authApi.me();
      setUser(meRes.data);
      return meRes.data;
    },
    [setUser]
  );

  const logout = useCallback(async () => {
    const refresh =
      typeof window !== "undefined" ? localStorage.getItem("refresh_token") : null;
    try {
      if (refresh) await authApi.logout(refresh);
    } catch {
      // Ignore — session is dead either way
    } finally {
      clearTokens();
      clear();
      queryClient.clear();
      router.push("/login");
    }
  }, [clear, queryClient, router]);

  const updateAvatar = useCallback(
    async (fileId: string): Promise<AuthUser> => {
      const res = await authApi.updateAvatar(fileId);
      setUser(res.data);
      return res.data;
    },
    [setUser]
  );

  return {
    user,
    hasPermission,
    status,
    isAuthenticated: status === "authenticated",
    isLoading: status === "loading" || status === "unknown",
    login,
    logout,
    loadSession,
    updateAvatar,
  };
}

// Re-export for convenience
export { endpoints as authEndpoints };
