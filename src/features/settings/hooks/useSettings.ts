"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  getPlatformSettings,
  getPublicSettings,
  updatePlatformSettings,
} from "../api/settings.api";
import { setFileSizeLimitMB } from "@/features/files/api/files.api";
import { normalizeError } from "@/lib/api/errors";

export function usePlatformSettings() {
  return useQuery({
    queryKey: ["platform-settings"],
    queryFn: getPlatformSettings,
    staleTime: 60_000,
  });
}

export function usePublicSettings() {
  const query = useQuery({
    queryKey: ["public-settings"],
    queryFn: getPublicSettings,
    staleTime: 300_000,
  });

  const mb = query.data?.data?.settings?.find(
    (setting) => setting.key === "security.max_upload_mb"
  )?.value?.mb;
  useEffect(() => {
    setFileSizeLimitMB(typeof mb === "number" ? mb : null);
  }, [mb]);

  return query;
}

export function useInstitutionProfile() {
  const { data } = usePublicSettings();
  const settings = data?.data?.settings ?? [];
  const readString = (key: string, field: string) => {
    const value = settings.find((setting) => setting.key === key)?.value[field];
    return typeof value === "string" && value.trim() ? value.trim() : null;
  };

  return {
    name: readString("institution.name", "name"),
    productName: readString("institution.product_name", "name"),
    logoUrl:
      data?.data?.settings?.find((setting) => setting.key === "institution.logo")?.url ??
      null,
    sessionLabel: readString("institution.session_label", "label"),
    contactEmail: readString("institution.contact_email", "email"),
    tagline: readString("institution.tagline", "text"),
  };
}

export function useUpdatePlatformSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updatePlatformSettings,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["platform-settings"] });
      void qc.invalidateQueries({ queryKey: ["public-settings"] });
    },
    onError: (error) => toast.error(normalizeError(error).message),
  });
}
