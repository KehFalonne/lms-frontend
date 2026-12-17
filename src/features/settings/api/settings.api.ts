import { get, patch } from "@/lib/api/client";
import type { ApiResponse } from "@/types/api.types";

export type PlatformSetting = {
  key: string;
  category: "FEATURE" | "INSTITUTION" | "WEBSITE" | "SECURITY";
  label: string;
  description: string;
  value: Record<string, unknown>;
  isPublic: boolean;
  updatedAt: string;
};

export type PublicSetting = {
  key: string;
  value: Record<string, unknown>;
  label: string;
  url?: string;
};

export type PublicSettingsPayload = {
  settings: PublicSetting[];
  nextAdmissionsUpdateAt?: string | null;
};

export async function getPlatformSettings() {
  return get<ApiResponse<{ settings: PlatformSetting[] }>>("/settings/");
}

export async function updatePlatformSettings(
  updates: { key: string; value: Record<string, unknown> }[]
) {
  return patch<ApiResponse<{ updated: string[] }>>("/settings/", { settings: updates });
}

export async function getPublicSettings() {
  return get<ApiResponse<PublicSettingsPayload>>("/settings/public/");
}
