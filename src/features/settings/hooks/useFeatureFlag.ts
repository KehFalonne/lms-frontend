"use client";

import { usePublicSettings } from "./useSettings";

/** Returns true while loading or when the flag is enabled/missing. */
export function useFeatureFlag(key: string): boolean {
  const { data } = usePublicSettings();
  const setting = data?.data?.settings?.find((item) => item.key === key);
  if (!setting) return true; // unknown/missing → don't hide
  return Boolean(setting.value?.enabled ?? true);
}
