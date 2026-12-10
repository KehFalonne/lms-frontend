"use client";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock3,
  Download,
  ExternalLink,
  FileText,
  ChevronLeft,
  ChevronRight,
  PlayCircle,
  Printer,
  Search,
  StickyNote,
  X,
} from "lucide-react";
  
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GlassCard, TONE_CHIP } from "@/components/ui/glass-card";
import { Input } from "@/components/ui/input";
import { downloadFile, getDownloadUrl } from "@/features/files/api/files.api";
import { useContentProgress, useMarkProgress } from "../hooks/useContent";
import type {
  AudioChapter,
  ContentItemDetail,
  ContentType,
} from "../types/content.types";
import {
  isDirectAudioUrl,
  isDirectPdfUrl,
  isDirectTextUrl,
  isDirectVideoUrl,
  normalizeFmaAudioUrl,
  normalizeEmbedUrl,
  normalizeVideoUrl,
} from "../utils/video-url";
import { sendContentHeartbeat } from "../api/content.api";
import {
  getYouTubeVideoId,
  youtubeThumbnailUrl,
} from "../utils/media-thumbnail";
import { cn } from "@/lib/utils/cn";
import {
  countTextMatches,
  highlightContentHtml,
  sanitizeContentHtml,
} from "../utils/content-html";

const ICONS: Record<ContentType, typeof FileText> = {
  TEXT: FileText,
  PDF: FileText,
  DOCUMENT: FileText,
  VIDEO: PlayCircle,
  AUDIO: PlayCircle,
  LINK: ExternalLink,
  EMBED: ExternalLink,
  FILE: FileText,
};

const TYPE_TONES: Record<ContentType, string> = {
  TEXT: TONE_CHIP.primary,
  PDF: TONE_CHIP.warning,
  DOCUMENT: TONE_CHIP.warning,
  FILE: TONE_CHIP.warning,
  VIDEO: TONE_CHIP.info,
  AUDIO: TONE_CHIP.success,
  LINK: TONE_CHIP.info,
  EMBED: TONE_CHIP.primary,
};

interface Props {
  item: ContentItemDetail;
  offeringId: string;
}

export function ContentViewer({ item, offeringId }: Props) {
  const markProgress = useMarkProgress(offeringId);
  const savePlaybackProgress = useMarkProgress(offeringId);
  const progressQuery = useContentProgress(item.id);
  const savedProgress = progressQuery.data?.data.progressPercent ?? 0;
  const [localProgress, setLocalProgress] = useState(savedProgress);
  const progressStatus = progressQuery.data?.data.status ?? "NOT_STARTED";
  const isCompleted = progressStatus === "COMPLETED";
  // Classify EMBED content the same way the backend does — direct media
  // files are tracked like VIDEO/AUDIO, document previews complete on view,
  // and hosted iframes (YouTube etc.) require dwell time.
  const embedKind = (() => {
    if (item.contentType !== "EMBED") return null;
    const raw = getSafeExternalUrl(item.externalUrl) ?? "";
    if (isDirectVideoUrl(raw) || isDirectAudioUrl(raw)) return "media";
    // YouTube embeds are play-tracked via the IFrame API — treat as media.
    if (getYouTubeVideoId(raw)) return "media";
    if (isDirectPdfUrl(raw) || isDirectTextUrl(raw)) return "document";
    return "iframe";
  })();
  const embedNeedsDwell = embedKind === "iframe";
  // PDFs render in a browser viewer we can't introspect — require the
  // preview to stay on screen for a minimum dwell instead.
  const pdfNeedsDwell = item.contentType === "PDF";
  const dwellTracked = embedNeedsDwell || pdfNeedsDwell;
  const dwellSecondsRequired = embedNeedsDwell ? 60 : 30;
  const [embedSeconds, setEmbedSeconds] = useState(0);
  useEffect(() => {
    if (!dwellTracked) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      // Only count dwell while the embedded frame is actually on screen —
      // scrolling past it or having it hidden must not build progress.
      const frame = document.querySelector("[data-embed-frame]");
      if (!frame) return;
      const rect = frame.getBoundingClientRect();
      const onScreen =
        rect.bottom > 0 &&
        rect.top < window.innerHeight &&
        rect.height > 0;
      if (onScreen) {
        setEmbedSeconds((seconds) => seconds + 1);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [dwellTracked]);
  // Dwell maps onto a 0–100 engagement percent (60s embeds / 30s PDFs = 100%).
  const embedPercent = Math.min(
    100,
    (embedSeconds / dwellSecondsRequired) * 100
  );

  const requiresTrackedMediaCompletion =
    (item.contentType === "VIDEO" &&
      (Boolean(item.fileId) || isDirectVideoUrl(item.externalUrl))) ||
    (item.contentType === "AUDIO" &&
      (Boolean(item.fileId) || isDirectAudioUrl(item.externalUrl))) ||
    (item.contentType === "EMBED" && embedKind === "media");
  const requiresReadingCompletion = item.contentType === "TEXT";
  const requiresLinkOpen = item.contentType === "LINK";
  const requiresTrackedCompletion =
    requiresTrackedMediaCompletion || requiresReadingCompletion || requiresLinkOpen;
  // Keep in sync with ContentProgressView._completion_threshold (backend).
  const completionThreshold = requiresLinkOpen
    ? 100
    : requiresReadingCompletion
      ? 90
      : requiresTrackedMediaCompletion
        ? item.isRequired
          ? 90
          : 50
        : embedNeedsDwell || pdfNeedsDwell
          ? 100
          : null;
  const effectiveProgress = Math.max(localProgress, embedPercent);
  const canMarkComplete =
    !isCompleted &&
    (completionThreshold === null || effectiveProgress >= completionThreshold);

  // Engagement heartbeat — report ~30s of visible time every 30s so the
  // backend accumulates real active-time (engaged_seconds) for this lesson.
  useEffect(() => {
    if (isCompleted) return;
    const beat = () => {
      if (document.visibilityState !== "visible") return;
      void sendContentHeartbeat(item.id, 30).catch(() => {});
    };
    const timer = window.setInterval(beat, 30_000);
    return () => window.clearInterval(timer);
  }, [item.id, isCompleted]);

  useEffect(() => {
    setLocalProgress((previous) => Math.max(previous, savedProgress));
  }, [savedProgress]);

  useEffect(() => {
    if (!progressQuery.isSuccess || isCompleted) return;
    savePlaybackProgress.mutate({ contentId: item.id, status: "IN_PROGRESS" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id, progressQuery.isSuccess, isCompleted]);

  const Icon = ICONS[item.contentType] ?? FileText;

  return (
    <div className="space-y-6 pb-24 sm:pb-20">
      {/* ── Lesson header ──────────────────────────────────────── */}
      <GlassCard className="p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <span
            className={cn(
              "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ring-1",
              TYPE_TONES[item.contentType] ?? TONE_CHIP.primary
            )}
          >
            <Icon className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">{item.contentType}</Badge>
              {item.isRequired && <Badge variant="warning">Required</Badge>}
              {isCompleted && <Badge variant="success">Completed</Badge>}
            </div>
            <h1 className="mt-2 text-xl font-semibold tracking-tight break-words sm:text-2xl">
              {item.title}
            </h1>
            {item.description && (
              <p className="text-muted-foreground mt-1.5 text-sm leading-6">
                {item.description}
              </p>
            )}
            {item.contentType === "TEXT" && item.body && (
              <p className="text-muted-foreground mt-2 flex items-center gap-1.5 text-xs">
                <Clock3 className="h-3.5 w-3.5" aria-hidden />
                Estimated reading time: {getReadingTimeMinutes(item.body)} min
              </p>
            )}
          </div>
        </div>
      </GlassCard>

      {/* ── Lesson body ────────────────────────────────────────── */}
      <GlassCard className="p-5 sm:p-7">
        <ContentBody
          item={item}
          progressPercent={localProgress}
          onProgress={(progressPercent) => {
            // Never report progress until the server state has loaded —
            // otherwise the mount-time reading check fires with `isCompleted = false`
            // and demotes an already-COMPLETED lesson back to IN_PROGRESS.
            if (!progressQuery.isSuccess || isCompleted) return;
            setLocalProgress((previous) => Math.max(previous, progressPercent));
            savePlaybackProgress.mutate({
              contentId: item.id,
              status: "IN_PROGRESS",
              progressPercent,
            });
          }}
        />
      </GlassCard>

      {/* ── Completion bar ─────────────────────────────────────── */}
      <div
        data-completion-actions
        className="fixed inset-x-3 bottom-3 z-30 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[24rem]"
      >
        <div className="border-border bg-background/90 flex w-full flex-col gap-3 rounded-2xl border p-4 shadow-[0_16px_48px_-16px_hsl(var(--foreground)/0.4)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1",
                isCompleted ? TONE_CHIP.success : TONE_CHIP.primary
              )}
            >
              {isCompleted ? (
                <CheckCircle2 className="h-5 w-5" aria-hidden />
              ) : (
                <Icon className="h-5 w-5" aria-hidden />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="truncate text-sm font-semibold">
                  {isCompleted ? "Lesson completed" : item.title}
                </span>
                {item.isRequired && !isCompleted && (
                  <Badge variant="warning">Required</Badge>
                )}
                {isCompleted && <Badge variant="success">Completed</Badge>}
              </div>
              {!isCompleted && completionThreshold !== null && (
                <div className="mt-1.5 flex items-center gap-2">
                  <div
                    className="bg-muted h-1.5 min-w-16 flex-1 overflow-hidden rounded-full"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={effectiveProgress}
                    aria-label="Lesson progress"
                  >
                    <div
                      className="bg-primary h-full rounded-full transition-[width] duration-500"
                      style={{
                        width: `${Math.min(100, effectiveProgress)}%`,
                      }}
                    />
                  </div>
                  <span className="text-muted-foreground shrink-0 text-[11px] font-medium tabular-nums">
                    {Math.round(effectiveProgress)}%
                    {canMarkComplete
                      ? " · ready"
                      : ` · ${completionThreshold}% needed`}
                  </span>
                </div>
              )}
              {!isCompleted && completionThreshold === null && (
                <p className="text-muted-foreground mt-0.5 text-[11px]">
                  Completion records learning progress only — no academic marks.
                </p>
              )}
              {requiresLinkOpen && !isCompleted && !canMarkComplete && (
                <p className="text-muted-foreground mt-0.5 text-[11px]">
                  Open the resource above to unlock completion.
                </p>
              )}
              {embedNeedsDwell && !isCompleted && !canMarkComplete && (
                <p className="text-muted-foreground mt-0.5 text-[11px]">
                  Watch the embedded content for at least one minute to unlock
                  completion.
                </p>
              )}
              {pdfNeedsDwell && !isCompleted && !canMarkComplete && (
                <p className="text-muted-foreground mt-0.5 text-[11px]">
                  Keep the PDF preview open for at least 30 seconds to unlock
                  completion.
                </p>
              )}
            </div>
          </div>
          <Button
            type="button"
            onClick={() =>
              markProgress.mutate({
                contentId: item.id,
                status: "COMPLETED",
                // Tracked content records the real percent reached; untracked
                // types (PDF, files, embeds) complete by virtue of being viewed.
                progressPercent:
                  requiresTrackedCompletion || dwellTracked
                    ? Math.max(effectiveProgress, completionThreshold ?? 0)
                    : 100,
              })
            }
            loading={markProgress.isPending}
            disabled={!canMarkComplete || progressQuery.isLoading}
            variant={isCompleted ? "outline" : "primary"}
            size="sm"
            className="w-full shrink-0 sm:w-auto"
          >
            <CheckCircle2 className="mr-1.5 h-4 w-4" />
            {isCompleted ? "Completed" : "Mark complete"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ContentBody({
  item,
  progressPercent,
  onProgress,
}: {
  item: ContentItemDetail;
  progressPercent: number;
  onProgress: (progressPercent: number) => void;
}) {
  const [linkCopied, setLinkCopied] = useState(false);
  const fileUrl = useQuery({
    queryKey: ["content-file-url", item.fileId],
    queryFn: () =>
      getDownloadUrl(item.fileId!).then((response) => response.data.downloadUrl),
    enabled: Boolean(item.fileId),
    staleTime: 8 * 60 * 1000,
  }).data;
  const thumbnailUrl = useQuery({
    queryKey: ["content-thumb-url", item.thumbnailFileId],
    queryFn: () =>
      getDownloadUrl(item.thumbnailFileId!).then(
        (response) => response.data.downloadUrl
      ),
    enabled: Boolean(item.thumbnailFileId),
    staleTime: 8 * 60 * 1000,
  }).data;
  const rawExternalUrl = getSafeExternalUrl(item.externalUrl);
  const externalUrl =
    fileUrl ??
    (item.contentType === "VIDEO"
      ? normalizeVideoUrl(item.externalUrl)
      : item.contentType === "EMBED"
        ? normalizeEmbedUrl(item.externalUrl)
        : item.contentType === "AUDIO"
          ? normalizeFmaAudioUrl(item.externalUrl) ?? rawExternalUrl
        : rawExternalUrl);

  switch (item.contentType) {
    case "TEXT":
      return (
        <TextLessonBody
          body={item.body}
          attachmentIds={item.attachmentIds ?? []}
          storageKey={item.id}
          onProgress={onProgress}
        />
      );

    case "VIDEO":
      if (externalUrl && (isDirectVideoUrl(externalUrl) || Boolean(item.fileId))) {
        return (
          <DirectVideoPlayer
            src={externalUrl}
            title={item.title}
            poster={thumbnailUrl ?? youtubeThumbnailUrl(item.externalUrl)}
            progressPercent={progressPercent}
            onProgress={onProgress}
          />
        );
      }
      if (externalUrl) {
        return (
          <div className="space-y-3">
            <div className="aspect-video w-full overflow-hidden rounded-md bg-black">
              <iframe
                src={externalUrl}
                title={item.title}
                className="h-full w-full"
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <ExternalResourceLink
              url={rawExternalUrl ?? externalUrl}
              label="If playback is blocked, open the video on its original site."
            />
          </div>
        );
      }
      if (rawExternalUrl) {
        return (
          <ExternalResourceCard
            url={rawExternalUrl}
            message="This link is not a supported video embed or direct video file. Open it on its original site, or use a supported player link or direct video-file URL."
          />
        );
      }
      return (
        <p className="text-muted-foreground text-sm">No valid video source available.</p>
      );

    case "EMBED":
      if (externalUrl) {
        if (isDirectVideoUrl(externalUrl)) {
          return (
            <DirectVideoPlayer
              src={externalUrl}
              title={item.title}
              poster={thumbnailUrl ?? youtubeThumbnailUrl(item.externalUrl)}
              progressPercent={progressPercent}
              onProgress={onProgress}
            />
          );
        }
        if (isDirectAudioUrl(externalUrl)) {
          return (
            <div className="space-y-3">
              <AudioPlayer
                src={externalUrl}
                title={item.title}
                progressPercent={progressPercent}
                onProgress={onProgress}
                chapters={item.chapters ?? []}
                mimeType={item.fileMimeType ?? undefined}
              />
              {rawExternalUrl && rawExternalUrl !== externalUrl && (
                <ExternalResourceLink
                  url={rawExternalUrl}
                  label="View track details and license:"
                />
              )}
            </div>
          );
        }
        if (isDirectPdfUrl(externalUrl)) {
          return (
            <div className="space-y-3">
              <div className="border-border h-[70vh] min-h-[480px] overflow-hidden rounded-md border">
                <iframe
                  src={externalUrl}
                  title={item.title}
                  className="h-full w-full"
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </div>
              <ExternalResourceLink
                url={rawExternalUrl ?? externalUrl}
                label="If the PDF preview is unavailable, open the source:"
              />
            </div>
          );
        }
        if (isDirectTextUrl(externalUrl)) {
          return (
            <div className="space-y-3">
              <iframe
                src={externalUrl}
                title={item.title}
                className="border-border h-[70vh] min-h-[320px] w-full rounded-md border bg-background"
                loading="lazy"
                sandbox=""
                referrerPolicy="strict-origin-when-cross-origin"
              />
              <ExternalResourceLink
                url={rawExternalUrl ?? externalUrl}
                label="If the text preview is unavailable, open the source:"
              />
            </div>
          );
        }
        const ytId =
          getYouTubeVideoId(externalUrl) ?? getYouTubeVideoId(rawExternalUrl);
        if (ytId) {
          return (
            <YouTubeEmbedPlayer
              videoId={ytId}
              embedUrl={externalUrl ?? rawExternalUrl}
              title={item.title}
              progressPercent={progressPercent}
              onProgress={onProgress}
            />
          );
        }
        return (
          <div className="space-y-3">
            <div
              data-embed-frame
              className="aspect-video w-full overflow-hidden rounded-md bg-black"
            >
              <iframe
                src={externalUrl}
                title={item.title}
                className="h-full w-full"
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                allowFullScreen
              />
            </div>
            <ExternalResourceLink
              url={rawExternalUrl ?? externalUrl}
              label="If this embed is blocked by your browser, open it on its original site."
            />
          </div>
        );
      }
      return rawExternalUrl ? (
        <ExternalResourceCard
          url={rawExternalUrl}
          message="This website does not provide an embeddable player. Open it on its original site, or add it as a Link resource."
        />
      ) : (
        <p className="text-muted-foreground text-sm">No valid embed source available.</p>
      );

    case "AUDIO":
      return externalUrl && (isDirectAudioUrl(externalUrl) || Boolean(item.fileId)) ? (
        <div className="space-y-3">
          {item.fileName && (
            <p className="text-muted-foreground text-xs">
              {item.fileName}
              {item.fileSizeBytes ? ` · ${formatBytes(item.fileSizeBytes)}` : ""}
            </p>
          )}
          <AudioPlayer
            src={externalUrl}
            title={item.title}
            progressPercent={progressPercent}
            onProgress={onProgress}
            chapters={item.chapters ?? []}
            mimeType={item.fileMimeType ?? undefined}
          />
          {rawExternalUrl && rawExternalUrl !== externalUrl && (
            <ExternalResourceLink
              url={rawExternalUrl}
              label="View track details and license:"
            />
          )}
          {item.transcript?.trim() && (
            <details className="border-border rounded-md border p-4">
              <summary className="cursor-pointer text-sm font-medium">
                Show transcript
              </summary>
              <p className="text-muted-foreground mt-3 text-sm leading-6 whitespace-pre-wrap">
                {item.transcript}
              </p>
            </details>
          )}
          {item.fileId && item.allowDownload !== false && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void downloadFile(item.fileId!, item.fileName ?? undefined)}
            >
              <Download className="h-4 w-4" />
              Download audio
            </Button>
          )}
        </div>
      ) : rawExternalUrl ? (
        <ExternalResourceCard
          url={rawExternalUrl}
          message="This link is not a direct audio file, so it cannot play in the audio player. Paste a direct audio-file URL or upload the audio."
        />
      ) : (
        <p className="text-muted-foreground text-sm">No audio source available.</p>
      );

    case "PDF":
      return externalUrl ? (
        <div data-embed-frame className="space-y-3">
          {item.fileName && (
            <p className="text-muted-foreground text-xs">
              {item.fileName}
              {item.fileSizeBytes ? ` · ${formatBytes(item.fileSizeBytes)}` : ""}
            </p>
          )}
          <div className="border-border hidden h-[70vh] min-h-[480px] overflow-hidden rounded-md border bg-slate-100 sm:block dark:bg-slate-800">
            <iframe src={externalUrl} title={item.title} className="h-full w-full" />
          </div>
          <div className="border-border bg-muted/30 rounded-md border p-4 text-sm sm:hidden">
            <p className="font-medium">PDF preview</p>
            <p className="text-muted-foreground mt-1">
              Open the PDF in a new tab for the best mobile reading experience.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() => window.open(externalUrl, "_blank", "noopener,noreferrer")}
            >
              <ExternalLink className="h-4 w-4" />
              Open PDF
            </Button>
            {item.fileId && (
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  void downloadFile(item.fileId!, item.fileName ?? undefined)
                }
              >
                <Download className="h-4 w-4" />
                Download PDF
              </Button>
            )}
          </div>
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">
          No PDF file or valid PDF URL is available.
        </p>
      );

    case "DOCUMENT":
    case "FILE":
      return (
        <div className="border-border rounded-md border border-dashed p-8 text-center">
          <p className="text-muted-foreground mb-3 text-sm">
            Preview unavailable. Use the download button below.
          </p>
          <Button
            type="button"
            onClick={() => {
              if (item.fileId) {
                void downloadFile(item.fileId);
              }
            }}
            disabled={!item.fileId}
          >
            <Download className="h-4 w-4" />
            Download file
          </Button>
        </div>
      );

    case "LINK":
      return externalUrl ? (
        <div className="border-border bg-surface/40 max-w-2xl rounded-xl border p-5">
          <div className="flex items-start gap-3">
            <div className="bg-primary/10 text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
              <ExternalLink className="h-5 w-5" aria-hidden />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold">External resource</p>
              <p className="text-muted-foreground mt-1 text-xs">
                {getUrlHost(externalUrl)}
              </p>
              <p className="text-muted-foreground mt-2 text-sm break-all">
                {externalUrl}
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() => {
                window.open(externalUrl, "_blank", "noopener,noreferrer");
                onProgress(100);
              }}
            >
              <ExternalLink className="h-4 w-4" aria-hidden />
              Open resource
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (!navigator.clipboard) return;
                void navigator.clipboard.writeText(externalUrl).then(() => {
                  setLinkCopied(true);
                  window.setTimeout(() => setLinkCopied(false), 1800);
                });
              }}
            >
              {linkCopied ? "Copied" : "Copy link"}
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">No link provided.</p>
      );

    default:
      return (
        <div
          className="lesson-document lesson-content"
          dangerouslySetInnerHTML={{ __html: sanitizeContentHtml(item.body || "") }}
        />
      );
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getReadingTimeMinutes(value: string): number {
  const text = value
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const words = text ? text.split(" ").length : 0;
  return Math.max(1, Math.ceil(words / 200));
}

function TextLessonBody({
  body,
  attachmentIds,
  storageKey,
  onProgress,
}: {
  body: string;
  attachmentIds: string[];
  storageKey: string;
  onProgress: (progressPercent: number) => void;
}) {
  type LessonHeading = { title: string; level: number; index: number };
  const articleRef = useRef<HTMLElement>(null);
  const lastReported = useRef(0);
  const onProgressRef = useRef(onProgress);
  const [search, setSearch] = useState("");
  const [activeMatch, setActiveMatch] = useState(0);
  const [headings, setHeadings] = useState<LessonHeading[]>([]);
  const [activeHeadingIndex, setActiveHeadingIndex] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [savedNote, setSavedNote] = useState("");
  const [isMobileOutlineOpen, setIsMobileOutlineOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [mobileSearchPosition, setMobileSearchPosition] = useState({ x: 0, y: 0 });
  const mobileSearchDrag = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);
  const saveScrollTimer = useRef<number | null>(null);
  const elapsedMsRef = useRef(0);
  onProgressRef.current = onProgress;

  // Estimated reading time from word count (~200 wpm), floored at 30s.
  const estimatedReadingMs = useMemo(() => {
    const text = (body || "")
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const words = text ? text.split(" ").length : 0;
    return Math.max(30_000, (words / 200) * 60_000);
  }, [body]);

  // Accumulate visible time only — background tabs don't count as reading.
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        elapsedMsRef.current += 1000;
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const savedNote = window.localStorage.getItem(`lesson-note-${storageKey}`) ?? "";
    setNote(savedNote);
    setSavedNote(savedNote);
  }, [storageKey]);

  function saveLessonNote() {
    const nextNote = note.trim();
    if (nextNote) {
      window.localStorage.setItem(`lesson-note-${storageKey}`, nextNote);
    } else {
      window.localStorage.removeItem(`lesson-note-${storageKey}`);
    }
    setNote(nextNote);
    setSavedNote(nextNote);
  }

  function downloadLessonHtml() {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Lesson</title></head><body>${sanitizeContentHtml(body || "<p>No content yet.</p>")}</body></html>`;
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "lesson.html";
    link.click();
    URL.revokeObjectURL(url);
  }

  useEffect(() => {
    const savedPosition = window.sessionStorage.getItem(
      `lesson-search-icon-position-${storageKey}`
    );
    if (savedPosition) {
      try {
        const parsed = JSON.parse(savedPosition) as { x?: number; y?: number };
        if (typeof parsed.x === "number" && typeof parsed.y === "number") {
          setMobileSearchPosition({ x: parsed.x, y: parsed.y });
          return;
        }
      } catch {
        window.sessionStorage.removeItem(`lesson-search-icon-position-${storageKey}`);
      }
    }
    setMobileSearchPosition({
      x: Math.max(12, window.innerWidth - 56),
      y: Math.max(88, window.innerHeight * 0.35),
    });
  }, [storageKey]);

  function startMobileSearchDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    mobileSearchDrag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: mobileSearchPosition.x,
      originY: mobileSearchPosition.y,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveMobileSearchIcon(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = mobileSearchDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;
    if (Math.abs(deltaX) > 4 || Math.abs(deltaY) > 4) drag.moved = true;
    if (!drag.moved) return;

    const nextPosition = {
      x: Math.max(8, Math.min(drag.originX + deltaX, window.innerWidth - 52)),
      y: Math.max(72, Math.min(drag.originY + deltaY, window.innerHeight - 56)),
    };
    setMobileSearchPosition(nextPosition);
    window.sessionStorage.setItem(
      `lesson-search-icon-position-${storageKey}`,
      JSON.stringify(nextPosition)
    );
  }

  function finishMobileSearchDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = mobileSearchDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (!drag.moved) setIsMobileSearchOpen((open) => !open);
    mobileSearchDrag.current = null;
    event.currentTarget.releasePointerCapture(event.pointerId);
  }

  useEffect(() => {
    const scrollStorageKey = `lesson-scroll-position-${storageKey}`;
    const savedScroll = window.localStorage.getItem(scrollStorageKey);
    if (savedScroll) {
      const scrollY = Number(savedScroll);
      if (Number.isFinite(scrollY) && scrollY > 0) {
        const restoreTimer = window.setTimeout(() => {
          window.scrollTo({ top: scrollY, behavior: "auto" });
        }, 80);

        return () => window.clearTimeout(restoreTimer);
      }
    }
  }, [body, storageKey]);

  useEffect(() => {
    const scrollStorageKey = `lesson-scroll-position-${storageKey}`;

    function persistScrollPosition() {
      window.localStorage.setItem(scrollStorageKey, String(window.scrollY));
    }

    function rememberScrollPosition() {
      if (saveScrollTimer.current) return;
      saveScrollTimer.current = window.setTimeout(() => {
        persistScrollPosition();
        saveScrollTimer.current = null;
      }, 150);
    }

    window.addEventListener("scroll", rememberScrollPosition, { passive: true });
    window.addEventListener("pagehide", persistScrollPosition);
    return () => {
      window.removeEventListener("scroll", rememberScrollPosition);
      window.removeEventListener("pagehide", persistScrollPosition);
      if (saveScrollTimer.current) {
        window.clearTimeout(saveScrollTimer.current);
        saveScrollTimer.current = null;
      }
      persistScrollPosition();
    };
  }, [storageKey]);

  useEffect(() => {
    setActiveMatch(0);
  }, [search]);

  useEffect(() => {
    articleRef.current?.querySelectorAll("mark").forEach((mark, index) => {
      mark.classList.toggle("lesson-search-active", index === activeMatch);
    });
  }, [search, activeMatch, body]);

  useEffect(() => {
    const article = articleRef.current;
    if (!article) return;

    setHeadings(
      Array.from(article.querySelectorAll("h1, h2, h3"))
        .map((heading, index) => ({
          title: heading.textContent?.trim() ?? "",
          level: Number(heading.tagName.substring(1)),
          index,
        }))
        .filter((heading) => heading.title)
    );
  }, [body, search]);

  useEffect(() => {
    const article = articleRef.current;
    if (
      !article ||
      headings.length === 0 ||
      typeof IntersectionObserver === "undefined"
    ) {
      return;
    }

    const headingElements = Array.from(article.querySelectorAll("h1, h2, h3"));
    const observer = new IntersectionObserver(
      (entries) => {
        const visibleHeading = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (!visibleHeading) return;
        const nextIndex = headingElements.indexOf(visibleHeading.target as Element);
        if (nextIndex >= 0) setActiveHeadingIndex(nextIndex);
      },
      { rootMargin: "-18% 0px -68% 0px", threshold: [0, 1] }
    );

    headingElements.forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, [body, search, headings.length]);

  const matchCount = countTextMatches(body, search);

  function goToMatch(index: number) {
    if (!articleRef.current || matchCount === 0) return;
    const nextIndex = (index + matchCount) % matchCount;
    const matches = articleRef.current.querySelectorAll("mark");
    matches[nextIndex]?.scrollIntoView({ behavior: "smooth", block: "center" });
    setActiveMatch(nextIndex);
  }

  function goToHeading(index: number) {
    setActiveHeadingIndex(index);
    articleRef.current
      ?.querySelectorAll("h1, h2, h3")
      .item(index)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  useEffect(() => {
    function reportReadingProgress() {
      const article = articleRef.current;
      if (!article) return;
      const rect = article.getBoundingClientRect();
      const articleTop = rect.top + window.scrollY;
      const articleHeight = Math.max(article.scrollHeight, rect.height);
      const viewportBottom = window.scrollY + window.innerHeight;
      const scrollPercent = Math.max(
        0,
        Math.min(100, Math.round(((viewportBottom - articleTop) / articleHeight) * 100))
      );
      // Progress requires BOTH reaching the scroll depth AND spending the
      // estimated reading time on the page — scrolling to the bottom in two
      // seconds no longer completes the lesson.
      const timePercent = Math.min(
        100,
        Math.round((elapsedMsRef.current / estimatedReadingMs) * 100)
      );
      const percent = Math.min(scrollPercent, timePercent);
      if (
        percent >= lastReported.current + 5 ||
        (percent === 100 && lastReported.current < 100)
      ) {
        lastReported.current = percent;
        onProgressRef.current(percent);
      }
    }

    reportReadingProgress();
    window.addEventListener("scroll", reportReadingProgress, { passive: true });
    window.addEventListener("resize", reportReadingProgress);
    return () => {
      window.removeEventListener("scroll", reportReadingProgress);
      window.removeEventListener("resize", reportReadingProgress);
    };
  }, []);

  const searchPanel = (
    <div
      className="w-full space-y-2 lg:sticky lg:top-32 lg:z-10"
      role="search"
      aria-label="Search lesson content"
    >
      <div className="relative">
        <Search
          className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
          aria-hidden
        />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setSearch("");
              event.currentTarget.blur();
              return;
            }
            if (event.key === "Enter" && matchCount > 0) {
              event.preventDefault();
              goToMatch(activeMatch + (event.shiftKey ? -1 : 1));
            }
          }}
          placeholder="Search this lesson"
          aria-label="Search this lesson"
          className={`hover:border-border hover:bg-background/95 focus:border-border focus:bg-background/95 sm:border-border sm:bg-background border-transparent bg-transparent pl-9 opacity-60 transition-all duration-200 hover:opacity-100 focus:opacity-100 sm:opacity-100 ${search ? "pr-10" : ""}`}
        />
        {search && (
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground absolute right-2 inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors"
            onClick={() => setSearch("")}
            aria-label="Clear lesson search"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>
      {search.trim() && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-muted-foreground text-xs">
            {matchCount} match{matchCount === 1 ? "" : "es"} found
            {matchCount > 0 && ` · ${activeMatch + 1} of ${matchCount}`}
          </p>
          {matchCount > 0 && (
            <div className="flex gap-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => goToMatch(activeMatch - 1)}
              >
                Previous
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => goToMatch(activeMatch + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div
        className={
          headings.length > 0
            ? "grid w-full gap-8 lg:grid-cols-[minmax(18rem,21rem)_minmax(0,52rem)_minmax(16rem,20rem)] lg:items-start"
            : "grid w-full gap-8 lg:grid-cols-[minmax(0,52rem)_minmax(16rem,20rem)] lg:items-start"
        }
      >
        {headings.length > 0 && (
          <aside className="border-border hidden rounded-lg border p-3 lg:sticky lg:top-32 lg:block lg:max-h-[calc(100vh-9rem)] lg:self-start lg:overflow-y-auto">
            <details open>
              <summary className="cursor-pointer text-sm font-medium">
                On this page
              </summary>
              <nav aria-label="Lesson sections" className="mt-2 space-y-1">
                {headings.map((heading) => (
                  <button
                    key={`${heading.index}-${heading.title}`}
                    type="button"
                    className={`block w-full rounded px-2 py-1 text-left text-sm transition-colors ${
                      activeHeadingIndex === heading.index
                        ? "bg-primary/10 text-primary font-medium"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                    style={{ paddingLeft: `${(heading.level - 1) * 0.75 + 0.5}rem` }}
                    onClick={() => goToHeading(heading.index)}
                  >
                    {heading.title}
                  </button>
                ))}
              </nav>
            </details>
          </aside>
        )}
        {headings.length > 0 && (
          <div className="fixed top-1/2 left-0 z-30 -translate-y-1/2 lg:hidden">
            <div
              className={`border-border bg-background/95 max-h-[65vh] w-[min(18rem,calc(100vw-2rem))] overflow-y-auto rounded-r-xl border p-3 shadow-xl backdrop-blur transition-all duration-200 ease-out ${
                isMobileOutlineOpen
                  ? "translate-x-0 opacity-100"
                  : "pointer-events-none -translate-x-full opacity-0"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">On this page</p>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  onClick={() => setIsMobileOutlineOpen(false)}
                  aria-label="Close lesson sections"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                </Button>
              </div>
              <nav aria-label="Lesson sections" className="mt-2 space-y-1">
                {headings.map((heading) => (
                  <button
                    key={`mobile-${heading.index}-${heading.title}`}
                    type="button"
                    className={`block w-full rounded px-2 py-2 text-left text-sm transition-colors ${
                      activeHeadingIndex === heading.index
                        ? "bg-primary/10 text-primary font-medium"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                    style={{ paddingLeft: `${(heading.level - 1) * 0.75 + 0.5}rem` }}
                    onClick={() => {
                      setIsMobileOutlineOpen(false);
                      goToHeading(heading.index);
                    }}
                  >
                    {heading.title}
                  </button>
                ))}
              </nav>
            </div>
            <Button
              type="button"
              size="icon"
              variant="primary"
              className={`absolute top-1/2 left-0 h-10 w-8 -translate-y-1/2 rounded-l-none rounded-r-lg shadow-lg transition-all duration-200 ease-out ${
                isMobileOutlineOpen
                  ? "pointer-events-none -translate-x-4 opacity-0"
                  : "translate-x-0 opacity-100"
              }`}
              onClick={() => setIsMobileOutlineOpen(true)}
              aria-label="Open lesson sections"
              aria-expanded={isMobileOutlineOpen}
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        )}
        <aside className="hidden lg:sticky lg:top-32 lg:col-start-3 lg:block">
          {searchPanel}
        </aside>
        <div className="pointer-events-none fixed inset-0 z-30 lg:hidden">
          <div
            className={`bg-background/95 pointer-events-auto fixed top-28 right-3 w-[min(22rem,calc(100vw-1.5rem))] rounded-lg p-2 shadow-xl backdrop-blur transition-all duration-200 ease-out ${
              isMobileSearchOpen
                ? "translate-y-0 scale-100 opacity-100"
                : "pointer-events-none -translate-y-2 scale-95 opacity-0"
            }`}
          >
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="absolute top-2 right-2 z-10 h-8 w-8"
              onClick={() => setIsMobileSearchOpen(false)}
              aria-label="Close lesson search"
            >
              <X className="h-4 w-4" aria-hidden />
            </Button>
            {searchPanel}
          </div>
          <Button
            type="button"
            size="icon"
            variant="primary"
            className={`pointer-events-auto fixed h-10 w-10 rounded-full shadow-lg transition-all duration-200 ease-out ${
              isMobileSearchOpen ? "scale-90 opacity-0" : "scale-100 opacity-100"
            }`}
            style={{ left: mobileSearchPosition.x, top: mobileSearchPosition.y }}
            onPointerDown={startMobileSearchDrag}
            onPointerMove={moveMobileSearchIcon}
            onPointerUp={finishMobileSearchDrag}
            onPointerCancel={finishMobileSearchDrag}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                setIsMobileSearchOpen((open) => !open);
              }
            }}
            aria-label="Move or open lesson search"
            aria-expanded={isMobileSearchOpen}
          >
            <Search className="h-4 w-4" aria-hidden />
          </Button>
        </div>
        <div
          className={
            headings.length > 0
              ? "max-w-full min-w-0 lg:col-start-2"
              : "lesson-document min-w-0 lg:col-start-1"
          }
        >
          <div
            data-lesson-actions
            className="mb-5 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => window.print()}
              >
                <Printer className="h-4 w-4" aria-hidden />
                Print lesson
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={downloadLessonHtml}
              >
                <Download className="h-4 w-4" aria-hidden />
                Download HTML
              </Button>
            </div>
            {savedNote && <span className="text-success text-xs">Note saved</span>}
          </div>
          <details
            data-lesson-actions
            className="border-border mb-6 rounded-lg border p-3"
          >
            <summary className="flex cursor-pointer items-center gap-2 text-sm font-medium">
              <StickyNote className="h-4 w-4" aria-hidden />
              My lesson note
            </summary>
            <div className="mt-3 space-y-2">
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Write a private note about this lesson..."
                aria-label="Private lesson note"
                rows={4}
                className="border-border bg-background placeholder:text-muted-foreground focus-visible:ring-primary w-full resize-y rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-2"
              />
              <div className="flex justify-end">
                <Button type="button" size="sm" onClick={saveLessonNote}>
                  Save note
                </Button>
              </div>
            </div>
          </details>
          <article
            ref={articleRef}
            data-print-content
            className="lesson-content"
            dangerouslySetInnerHTML={{
              __html: highlightContentHtml(body || "<p>No content yet.</p>", search),
            }}
          />
          {attachmentIds.length > 0 && (
            <section className="border-border mt-6 rounded-md border p-4">
              <h2 className="text-sm font-semibold">Lesson attachments</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {attachmentIds.map((fileId, index) => (
                  <Button
                    key={fileId}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void downloadFile(fileId, `lesson-attachment-${index + 1}`)
                    }
                  >
                    <Download className="h-4 w-4" />
                    Download attachment {index + 1}
                  </Button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function getSafeExternalUrl(value: string | null | undefined): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function ExternalResourceLink({ url, label }: { url: string; label: string }) {
  return (
    <p className="text-muted-foreground text-sm">
      {label}{" "}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary underline underline-offset-2"
      >
        Open resource
      </a>
    </p>
  );
}

function ExternalResourceCard({ url, message }: { url: string; message: string }) {
  return (
    <div className="border-border bg-surface/40 max-w-2xl space-y-3 rounded-xl border p-5">
      <div>
        <p className="text-sm font-semibold">External resource</p>
        <p className="text-muted-foreground mt-1 text-xs">{getUrlHost(url)}</p>
        <p className="text-muted-foreground mt-2 text-sm">{message}</p>
      </div>
      <p className="text-muted-foreground break-all text-xs">{url}</p>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="bg-primary text-primary-foreground inline-flex min-h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium"
      >
        <ExternalLink className="h-4 w-4" aria-hidden />
        Open resource
      </a>
    </div>
  );
}

function getUrlHost(value: string): string {
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return "External website";
  }
}

type YTPlayer = {
  getPlayerState: () => number;
  getCurrentTime: () => number;
  getDuration: () => number;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  destroy: () => void;
};

/**
 * YouTube embed with real playback tracking via the IFrame API.
 * Progress only accumulates while the video state is PLAYING, and only
 * forward-watch deltas ≤2s count (seeks are ignored) — same rules as
 * DirectVideoPlayer.
 */
function YouTubeEmbedPlayer({
  videoId,
  embedUrl,
  title,
  progressPercent,
  onProgress,
}: {
  videoId: string;
  embedUrl: string | null;
  title: string;
  progressPercent: number;
  onProgress: (progressPercent: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const [apiFailed, setApiFailed] = useState(false);
  const tracked = useRef(progressPercent);
  const lastPos = useRef(0);
  const lastSaved = useRef(progressPercent);
  const hasResumed = useRef(false);
  const isReady = useRef(false);
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;

  useEffect(() => {
    setApiFailed(false);
    let cancelled = false;
    let fallbackTimer: number | undefined;

    const boot = () => {
      const YT = (window as unknown as { YT?: any }).YT;
      if (
        cancelled ||
        !containerRef.current ||
        !YT?.Player ||
        playerRef.current
      ) {
        return;
      }
      isReady.current = false;
      playerRef.current = new YT.Player(containerRef.current, {
        videoId,
        width: "100%",
        height: "100%",
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
        events: {
          onReady: (event: {
            target: YTPlayer & {
              getDuration?: () => number;
              getIframe?: () => HTMLIFrameElement;
            };
          }) => {
            isReady.current = true;
            // The API injects its own iframe — force it to fill the
            // aspect-video container instead of its default size.
            const iframe = event.target.getIframe?.();
            if (iframe) {
              iframe.style.width = "100%";
              iframe.style.height = "100%";
              iframe.style.border = "0";
              iframe.style.display = "block";
            }
            const duration = event.target.getDuration?.() ?? 0;
            if (
              !hasResumed.current &&
              progressPercent > 0 &&
              progressPercent < 100 &&
              duration > 0
            ) {
              event.target.seekTo((duration * progressPercent) / 100, true);
              hasResumed.current = true;
            }
          },
        },
      }) as unknown as YTPlayer;
    };

    const w = window as unknown as {
      YT?: { Player?: unknown };
      onYouTubeIframeAPIReady?: () => void;
    };
    if (w.YT?.Player) {
      boot();
    } else {
      if (!document.getElementById("yt-iframe-api")) {
        const tag = document.createElement("script");
        tag.id = "yt-iframe-api";
        tag.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(tag);
      }
      const previous = w.onYouTubeIframeAPIReady;
      w.onYouTubeIframeAPIReady = () => {
        previous?.();
        boot();
      };
    }
    // If the API never loads (blocked network), fall back to a plain iframe.
    fallbackTimer = window.setTimeout(() => {
      if (!playerRef.current && !cancelled) setApiFailed(true);
    }, 8000);

    return () => {
      cancelled = true;
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
      try {
        playerRef.current?.destroy();
      } catch {
        /* already destroyed */
      }
      playerRef.current = null;
      isReady.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  // Poll once per second: accumulate only while PLAYING.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const player = playerRef.current;
      const YT = (window as unknown as { YT?: any }).YT;
      if (!player || !YT?.PlayerState || !isReady.current) return;
      if (typeof player.getPlayerState !== "function") return;
      const state = player.getPlayerState();
      const current = player.getCurrentTime();
      if (state === YT.PlayerState.PLAYING) {
        const delta = current - lastPos.current;
        lastPos.current = current;
        const duration = player.getDuration();
        if (!Number.isFinite(duration) || duration <= 0) return;
        if (delta > 0 && delta <= 2) {
          tracked.current = Math.min(
            100,
            tracked.current + (delta / duration) * 100
          );
          const percent = Math.round(tracked.current);
          if (percent >= lastSaved.current + 5 || percent === 100) {
            lastSaved.current = percent;
            onProgressRef.current(percent);
          }
        }
      } else {
        lastPos.current = current;
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    tracked.current = Math.max(tracked.current, progressPercent);
    lastSaved.current = Math.max(lastSaved.current, progressPercent);
  }, [progressPercent]);

  if (apiFailed && embedUrl) {
    return (
      <div className="space-y-3">
        <div
          data-embed-frame
          className="aspect-video w-full overflow-hidden rounded-md bg-black"
        >
          <iframe
            src={embedUrl}
            title={title}
            className="h-full w-full"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>
    );
  }

  return (
    // YT.Player replaces the inner div with its own iframe — keep the
    // aspect-ratio wrapper outside so the shape survives.
    <div className="aspect-video w-full overflow-hidden rounded-md bg-black">
      <div ref={containerRef} className="h-full w-full" aria-label={title} />
    </div>
  );
}

function DirectVideoPlayer({
  src,
  title,
  poster,
  progressPercent,
  onProgress,
}: {
  src: string;
  title: string;
  poster?: string | null;
  progressPercent: number;
  onProgress: (progressPercent: number) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const lastSavedProgress = useRef(progressPercent);
  const hasResumed = useRef(false);
  const lastPosition = useRef(0);
  const trackedProgress = useRef(progressPercent);

  function changePlaybackRate(value: string) {
    const rate = Number(value);
    setPlaybackRate(rate);
    if (videoRef.current) videoRef.current.playbackRate = rate;
  }

  if (hasError) {
    return (
      <div className="border-danger/30 bg-danger/5 text-danger rounded-lg border p-6 text-center">
        <p className="font-medium">This video could not be loaded.</p>
        <p className="mt-1 text-sm">
          The video may be unavailable or the server may not allow playback.
        </p>
        <p className="mt-2 text-sm">
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground underline underline-offset-2"
          >
            Open video source
          </a>
        </p>
        <button
          type="button"
          className="text-foreground mt-3 underline"
          onClick={() => {
            setHasError(false);
            setIsLoading(true);
            videoRef.current?.load();
          }}
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-lg bg-black shadow-sm">
        {isLoading && (
          <div className="text-muted-foreground absolute inset-0 z-10 flex items-center justify-center bg-black">
            Loading video…
          </div>
        )}
        <video
          ref={videoRef}
          src={src}
          poster={poster ?? undefined}
          controls
          preload="metadata"
          playsInline
          className="max-h-[70vh] w-full"
          onCanPlay={() => setIsLoading(false)}
          onError={() => {
            setIsLoading(false);
            setHasError(true);
          }}
          aria-label={title}
          onLoadedMetadata={(event) => {
            setIsLoading(false);
            if (!hasResumed.current && progressPercent > 0 && progressPercent < 100) {
              event.currentTarget.currentTime =
                (event.currentTarget.duration * progressPercent) / 100;
              hasResumed.current = true;
            }
            lastPosition.current = event.currentTarget.currentTime;
          }}
          onTimeUpdate={(event) => {
            const duration = event.currentTarget.duration;
            if (!Number.isFinite(duration) || duration <= 0) return;
            const current = event.currentTarget.currentTime;
            const forwardSeconds = current - lastPosition.current;
            lastPosition.current = current;
            // Count only genuine forward playback. timeupdate fires several
            // times per second, so a delta beyond ~2s means the user seeked —
            // don't credit skipped content as watched.
            if (forwardSeconds > 0 && forwardSeconds <= 2) {
              trackedProgress.current = Math.min(
                100,
                trackedProgress.current + (forwardSeconds / duration) * 100
              );
            }
            const percent = Math.round(trackedProgress.current);
            if (percent >= lastSavedProgress.current + 5 || percent === 100) {
              lastSavedProgress.current = percent;
              onProgress(percent);
            }
          }}
          onEnded={() => {
            lastSavedProgress.current = 100;
            onProgress(100);
          }}
        />
      </div>
      <div className="flex items-center justify-end gap-2">
        <label
          htmlFor={`playback-rate-${title}`}
          className="text-muted-foreground text-xs"
        >
          Speed
        </label>
        <select
          id={`playback-rate-${title}`}
          value={playbackRate}
          onChange={(event) => changePlaybackRate(event.target.value)}
          className="border-border bg-background rounded-md border px-2 py-1 text-xs"
        >
          <option value="0.75">0.75×</option>
          <option value="1">Normal</option>
          <option value="1.25">1.25×</option>
          <option value="1.5">1.5×</option>
          <option value="2">2×</option>
        </select>
      </div>
    </div>
  );
}

function formatChapterTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");
  return `${minutes}:${remaining}`;
}

function AudioPlayer({
  src,
  title,
  progressPercent,
  onProgress,
  chapters,
  mimeType,
}: {
  src: string;
  title: string;
  progressPercent: number;
  onProgress: (progressPercent: number) => void;
  chapters: AudioChapter[];
  mimeType?: string;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const lastSavedProgress = useRef(progressPercent);
  const trackedProgress = useRef(progressPercent);
  const lastPlaybackPosition = useRef<number | null>(null);
  const hasResumed = useRef(false);
  const chapterSeekTarget = useRef<number | null>(null);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [currentProgress, setCurrentProgress] = useState(progressPercent);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setCurrentProgress(progressPercent);
    lastSavedProgress.current = progressPercent;
    trackedProgress.current = progressPercent;
    lastPlaybackPosition.current = null;
    hasResumed.current = false;
    setHasError(false);
  }, [src]);

  useEffect(() => {
    setCurrentProgress((previous) => Math.max(previous, progressPercent));
    trackedProgress.current = Math.max(trackedProgress.current, progressPercent);
    if (
      hasResumed.current ||
      progressPercent <= 0 ||
      progressPercent >= 100 ||
      !audioRef.current
    ) {
      return;
    }
    const duration = audioRef.current.duration;
    if (Number.isFinite(duration) && duration > 0) {
      audioRef.current.currentTime = (duration * progressPercent) / 100;
      hasResumed.current = true;
    }
  }, [progressPercent]);

  function changePlaybackRate(value: string) {
    const rate = Number(value);
    setPlaybackRate(rate);
    if (audioRef.current) audioRef.current.playbackRate = rate;
  }

  return (
    <div className="space-y-3">
      <audio
        ref={audioRef}
        controls
        preload="metadata"
        className="w-full"
        aria-label={title}
        onError={() => setHasError(true)}
        onLoadedMetadata={(event) => {
          if (!hasResumed.current && progressPercent > 0 && progressPercent < 100) {
            const duration = event.currentTarget.duration;
            if (Number.isFinite(duration) && duration > 0) {
              event.currentTarget.currentTime = (duration * progressPercent) / 100;
            }
            hasResumed.current = true;
          }
          lastPlaybackPosition.current = event.currentTarget.currentTime;
        }}
        onTimeUpdate={(event) => {
          const duration = event.currentTarget.duration;
          if (!Number.isFinite(duration) || duration <= 0) return;
          if (chapterSeekTarget.current !== null) {
            if (event.currentTarget.currentTime <= chapterSeekTarget.current + 0.5) {
              return;
            }
            chapterSeekTarget.current = null;
            lastPlaybackPosition.current = event.currentTarget.currentTime;
            return;
          }
          const previousPosition = lastPlaybackPosition.current;
          lastPlaybackPosition.current = event.currentTarget.currentTime;
          if (previousPosition === null) return;
          const forwardSeconds = event.currentTarget.currentTime - previousPosition;
          // Same rule as video: only genuine forward playback counts. A delta
          // beyond ~2s means the user seeked — don't credit skipped audio.
          if (forwardSeconds <= 0 || forwardSeconds > 2) return;
          trackedProgress.current = Math.min(
            100,
            trackedProgress.current + (forwardSeconds / duration) * 100
          );
          const percent = Math.round(trackedProgress.current);
          // Progress represents the furthest point listened to, not the
          // current cursor position. Replaying must not reduce completion.
          setCurrentProgress((previous) => Math.max(previous, percent));
          if (percent >= lastSavedProgress.current + 5 || percent === 100) {
            lastSavedProgress.current = percent;
            onProgress(percent);
          }
        }}
        onEnded={() => {
          lastSavedProgress.current = 100;
          setCurrentProgress(100);
          onProgress(100);
        }}
      >
        <source src={src} type={mimeType === "audio/x-m4a" ? "audio/mp4" : mimeType} />
      </audio>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Listening progress</span>
          <span className="font-medium">{currentProgress}%</span>
        </div>
        <div
          className="bg-muted h-2 overflow-hidden rounded-full"
          role="progressbar"
          aria-label="Audio listening progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={currentProgress}
        >
          <div
            className="bg-primary h-full rounded-full transition-[width]"
            style={{ width: `${currentProgress}%` }}
          />
        </div>
      </div>
      {hasError && (
        <ExternalResourceCard
          url={src}
          message="This audio source could not be played here. Open it directly or upload a supported audio file."
        />
      )}
      <div className="flex items-center justify-end gap-2">
        <label
          htmlFor={`audio-playback-rate-${title}`}
          className="text-muted-foreground text-xs"
        >
          Speed
        </label>
        <select
          id={`audio-playback-rate-${title}`}
          value={playbackRate}
          onChange={(event) => changePlaybackRate(event.target.value)}
          className="border-border bg-background rounded-md border px-2 py-1 text-xs"
        >
          <option value="0.75">0.75×</option>
          <option value="1">Normal</option>
          <option value="1.25">1.25×</option>
          <option value="1.5">1.5×</option>
          <option value="2">2×</option>
        </select>
      </div>
      {chapters.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Chapters</p>
          <div className="flex flex-wrap gap-2">
            {chapters.map((chapter) => (
              <button
                key={`${chapter.title}-${chapter.startSeconds}`}
                type="button"
                className="border-border hover:bg-muted rounded-md border px-3 py-1.5 text-left text-xs"
                onClick={() => {
                  if (audioRef.current) {
                    chapterSeekTarget.current = chapter.startSeconds;
                    audioRef.current.currentTime = chapter.startSeconds;
                    void audioRef.current.play();
                  }
                }}
              >
                {formatChapterTime(chapter.startSeconds)} · {chapter.title}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
