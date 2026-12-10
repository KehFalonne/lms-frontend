import { get, post } from "@/lib/api/client";
import type { ApiResponse } from "@/types/api.types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

interface UploadTarget {
  fileId: string;
  uploadUrl: string;
  method: "PUT" | "POST";
  storageKey: string;
  headers: Record<string, string>;
}

/**
 * Request a presigned upload URL from the backend.
 */
async function requestUploadUrl(
  filename: string,
  sizeBytes: number,
  mimeType: string,
  prefix: string
): Promise<UploadTarget> {
  const res = await post<ApiResponse<UploadTarget>>("/files/upload-url/", {
    filename,
    sizeBytes,
    mimeType: mimeType || "application/octet-stream",
    prefix,
  });
  return res.data;
}

/**
 * Upload the raw file to the target URL. Uses XHR so we can report progress.
 */
function uploadToTarget(
  target: UploadTarget,
  file: File,
  onProgress?: (pct: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const isLocal = target.uploadUrl.startsWith("/");
    const url = isLocal ? new URL(API_BASE).origin + target.uploadUrl : target.uploadUrl;

    const xhr = new XMLHttpRequest();
    xhr.open(target.method, url, true);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`Upload failed (${xhr.status})`));
    };

    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.ontimeout = () => reject(new Error("Upload timed out"));

    if (isLocal) {
      const fd = new FormData();
      fd.append("file", file);
      xhr.send(fd);
    } else {
      for (const [k, v] of Object.entries(target.headers ?? {})) {
        xhr.setRequestHeader(k, v);
      }
      xhr.send(file);
    }
  });
}

/**
 * Mark the upload as complete on the backend.
 */
async function completeUpload(fileId: string): Promise<void> {
  await post("/files/complete/", { fileId });
}

/**
 * End-to-end upload: request → put → complete. Returns the backend file ID.
 */
export async function uploadFile(
  file: File,
  onProgress?: (pct: number) => void,
  prefix = "uploads"
): Promise<string> {
  const target = await requestUploadUrl(file.name, file.size, file.type, prefix);
  await uploadToTarget(target, file, onProgress);
  await completeUpload(target.fileId);
  return target.fileId;
}

/**
 * Fetch a signed download URL and open it.
 */
export async function downloadFile(fileId: string, filename?: string): Promise<void> {
  const res = await getDownloadUrl(fileId);
  const anchor = document.createElement("a");
  anchor.href = res.data.downloadUrl;
  anchor.download = filename ?? "download";
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export async function getDownloadUrl(fileId: string) {
  const response = await get<ApiResponse<{ downloadUrl: string; expiresIn: number }>>(
    `/files/${fileId}/download-url/`
  );
  return {
    ...response,
    data: {
      ...response.data,
      downloadUrl: resolveFileUrl(response.data.downloadUrl),
    },
  };
}

function resolveFileUrl(value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  return `${new URL(API_BASE).origin}${value.startsWith("/") ? value : `/${value}`}`;
}

let dynamicMaxSizeMB: number | null = null;
const sizeLimitListeners = new Set<() => void>();

/** Called by the settings layer once public settings load. */
export function setFileSizeLimitMB(mb: number | null) {
  const next = mb && mb > 0 ? mb : null;
  if (next === dynamicMaxSizeMB) return;
  dynamicMaxSizeMB = next;
  sizeLimitListeners.forEach((fn) => fn());
}

export function subscribeFileSizeLimit(fn: () => void): () => void {
  sizeLimitListeners.add(fn);
  return () => sizeLimitListeners.delete(fn);
}

export function getMaxUploadSizeMB(): number {
  return dynamicMaxSizeMB ?? FILE_LIMITS.maxSizeMB;
}

export const FILE_LIMITS = {
  maxSizeMB: 50,
  allowedExtensions: [
    "pdf",
    "doc",
    "docx",
    "xls",
    "xlsx",
    "ppt",
    "pptx",
    "txt",
    "md",
    "csv",
    "jpg",
    "jpeg",
    "png",
    "gif",
    "webp",
    "svg",
    "mp3",
    "m4a",
    "mp4",
    "wav",
    "webm",
    "mov",
    "zip",
    "tar",
    "gz",
  ],
};

export function validateFile(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!FILE_LIMITS.allowedExtensions.includes(ext)) {
    return `Extension .${ext} is not allowed.`;
  }
  const maxMB = getMaxUploadSizeMB();
  if (file.size > maxMB * 1024 * 1024) {
    return `File exceeds ${maxMB} MB.`;
  }
  if (file.size === 0) {
    return "File is empty.";
  }
  return null;
}
