"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ImageUp,
  Landmark,
  Loader2,
  Lock,
  RotateCcw,
  Settings2,
  Trash2,
  Zap,
} from "lucide-react";

import { AuthGate } from "@/components/layout/auth-gate";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  usePlatformSettings,
  useUpdatePlatformSettings,
} from "@/features/settings/hooks/useSettings";
import type { PlatformSetting } from "@/features/settings/api/settings.api";
import { cn } from "@/lib/utils/cn";
import { uploadFile } from "@/features/files/api/files.api";
import { useInstitutionProfile } from "@/features/settings/hooks/useSettings";
import { BrandMark } from "@/components/layout/brand-mark";

type Tab = "features" | "institution" | "security";

const TABS: { id: Tab; label: string; icon: typeof Zap; category?: string }[] = [
  { id: "features", label: "Feature flags", icon: Zap, category: "FEATURE" },
  { id: "institution", label: "Institution", icon: Landmark, category: "INSTITUTION" },
  { id: "security", label: "Security & policies", icon: Lock, category: "SECURITY" },
];

export default function SettingsPage() {
  return (
    <AuthGate requiredPermission="settings.manage">
      <SettingsContent />
    </AuthGate>
  );
}

function SettingsContent() {
  const [tab, setTab] = useState<Tab>("features");
  const { data, isLoading, isError, refetch } = usePlatformSettings();
  const update = useUpdatePlatformSettings();

  const settings = useMemo(() => data?.data?.settings ?? [], [data]);
  const [drafts, setDrafts] = useState<Record<string, Record<string, unknown>>>({});
  const [savedFlash, setSavedFlash] = useState(false);

  const grouped = useMemo(() => {
    const map: Record<Tab, PlatformSetting[]> = {
      features: [],
      institution: [],
      security: [],
    };
    for (const s of settings) {
      if (s.category === "FEATURE") map.features.push(s);
      else if (s.category === "INSTITUTION") map.institution.push(s);
      else map.security.push(s);
    }
    return map;
  }, [settings]);

  const current = grouped[tab];
  const dirtyKeys = Object.keys(drafts);

  const valueOf = (s: PlatformSetting) => drafts[s.key] ?? s.value;

  const setValue = (s: PlatformSetting, value: Record<string, unknown>) => {
    setDrafts((d) => ({ ...d, [s.key]: value }));
  };

  const save = async () => {
    const updates = dirtyKeys.map((key) => ({
      key,
      value: drafts[key],
    }));
    await update.mutateAsync(updates);
    setDrafts({});
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 2000);
  };

  const discard = () => setDrafts({});

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="System Settings"
        description="Configure platform features, institution profile, and security policies."
      />

      {/* ─── Tabs ────────────────────────────────────────────────── */}
      <div className="border-border/60 flex gap-1 overflow-x-auto rounded-xl border bg-white/70 p-1 backdrop-blur dark:bg-slate-800/60">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors",
              tab === id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      )}

      {isError && <ErrorState onRetry={() => refetch()} />}

      {!isLoading && !isError && current.length === 0 && (
        <EmptyState
          icon={Settings2}
          title="No settings in this section"
          description="Settings will appear here once configured."
        />
      )}

      {!isLoading && !isError && current.length > 0 && (
        <>
          <div className="space-y-3">
            {current.map((s) => (
              <SettingRow
                key={s.key}
                setting={s}
                value={valueOf(s)}
                onChange={(v) => setValue(s, v)}
              />
            ))}
          </div>

          {/* ─── Save bar ────────────────────────────────────────── */}
          {dirtyKeys.length > 0 && (
            <div className="border-primary/20 bg-primary/5 sticky bottom-4 flex items-center justify-between gap-3 rounded-2xl border p-3 shadow-lg backdrop-blur">
              <p className="text-sm font-medium">
                {dirtyKeys.length} unsaved change{dirtyKeys.length > 1 ? "s" : ""}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={discard}
                  disabled={update.isPending}
                >
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                  Discard
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={save}
                  disabled={update.isPending}
                >
                  {update.isPending ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  ) : savedFlash ? (
                    <Check className="mr-1.5 h-3.5 w-3.5" />
                  ) : null}
                  {savedFlash ? "Saved" : "Save changes"}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SettingRow({
  setting,
  value,
  onChange,
}: {
  setting: PlatformSetting;
  value: Record<string, unknown>;
  onChange: (v: Record<string, unknown>) => void;
}) {
  const entries = Object.entries(value);
  const isLogoSetting = setting.key === "institution.logo";

  return (
    <div className="border-border/60 rounded-2xl border bg-white/85 p-4 backdrop-blur dark:bg-slate-800/75">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold">{setting.label || setting.key}</h3>
            {setting.isPublic && (
              <Badge variant="outline" className="text-[10px]">
                public
              </Badge>
            )}
          </div>
          {setting.description && (
            <p className="text-muted-foreground mt-0.5 text-xs leading-5">
              {setting.description}
            </p>
          )}
        </div>

        {isLogoSetting ? (
          <InstitutionLogoControl value={value} onChange={onChange} />
        ) : (
          <div className="flex flex-wrap items-center gap-3 lg:justify-end lg:pr-10">
            {entries.map(([k, v]) => {
              if (k === "enabled" && typeof v === "boolean") {
                return (
                  <Toggle
                    key={k}
                    label={setting.label || setting.key}
                    checked={Boolean(v)}
                    onChange={(c) => onChange({ ...value, enabled: c })}
                  />
                );
              }
              if (typeof v === "number") {
                return (
                  <Input
                    key={k}
                    type="number"
                    value={Number(v)}
                    onChange={(e) => onChange({ ...value, [k]: Number(e.target.value) })}
                    className="h-9 w-28 text-sm"
                    aria-label={setting.label}
                  />
                );
              }
              return (
                <Input
                  key={k}
                  type="text"
                  value={String(v ?? "")}
                  onChange={(e) => onChange({ ...value, [k]: e.target.value })}
                  className="h-9 w-56 text-sm"
                  placeholder={k}
                  aria-label={setting.label}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function InstitutionLogoControl({
  value,
  onChange,
}: {
  value: Record<string, unknown>;
  onChange: (v: Record<string, unknown>) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { logoUrl } = useInstitutionProfile();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileId = typeof value.fileId === "string" ? value.fileId : "";
  const shownLogo = previewUrl ?? (fileId ? logoUrl : null);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const upload = async (file?: File) => {
    if (!file) return;
    setError(null);
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Choose a PNG, JPEG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("The logo must be 5 MB or smaller.");
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    try {
      const uploadedId = await uploadFile(file, setUploadProgress, "uploads");
      setPreviewUrl(URL.createObjectURL(file));
      onChange({ fileId: uploadedId });
    } catch (uploadError) {
      setError(
        uploadError instanceof Error ? uploadError.message : "Logo upload failed."
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-3 lg:justify-end lg:pr-10">
      <BrandMark size="lg" logoUrl={shownLogo} />
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          aria-label="Upload institution logo"
          onChange={(event) => {
            void upload(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
        >
          {isUploading ? (
            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
          ) : (
            <ImageUp className="mr-1.5 h-4 w-4" />
          )}
          {isUploading ? `Uploading ${uploadProgress}%` : "Upload logo"}
        </Button>
        {fileId && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setPreviewUrl(null);
              onChange({ fileId: "" });
            }}
            disabled={isUploading}
          >
            <Trash2 className="mr-1.5 h-4 w-4" />
            Remove
          </Button>
        )}
      </div>
      {error && (
        <p className="text-danger basis-full text-xs" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className={cn(
          "text-xs font-medium",
          checked ? "text-primary" : "text-muted-foreground"
        )}
      >
        {checked ? "On" : "Off"}
      </span>
      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors",
          checked ? "bg-primary" : "bg-muted-foreground/30"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-[22px]" : "translate-x-0.5"
          )}
        />
      </button>
    </div>
  );
}
