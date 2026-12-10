/**
 * Client-side thumbnail generation for uploaded videos.
 *
 * VIDEO → captures a frame near the start of the video onto a canvas.
 * Returns a PNG Blob suitable for uploadFile().
 */

const THUMB_WIDTH = 640;
const THUMB_HEIGHT = 360;

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

export async function generateVideoThumbnail(file: File): Promise<Blob | null> {
  const url = URL.createObjectURL(file);
  try {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = url;

    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("Cannot read video metadata"));
    });

    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0) return null;
    // Capture a frame near the beginning of the video.
    video.currentTime = Math.min(Math.max(duration * 0.02, 0.1), duration - 0.1);

    await new Promise<void>((resolve, reject) => {
      video.onseeked = () => resolve();
      video.onerror = () => reject(new Error("Cannot seek video"));
      setTimeout(() => reject(new Error("Seek timed out")), 8000);
    });

    const canvas = document.createElement("canvas");
    canvas.width = THUMB_WIDTH;
    canvas.height = THUMB_HEIGHT;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Cover-fit the frame
    const scale = Math.max(
      THUMB_WIDTH / video.videoWidth,
      THUMB_HEIGHT / video.videoHeight
    );
    const w = video.videoWidth * scale;
    const h = video.videoHeight * scale;
    ctx.drawImage(
      video,
      (THUMB_WIDTH - w) / 2,
      (THUMB_HEIGHT - h) / 2,
      w,
      h
    );
    return await canvasToPngBlob(canvas);
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Generate a thumbnail PNG from the first frames of a video file. */
export function generateMediaThumbnail(file: File): Promise<Blob | null> {
  return generateVideoThumbnail(file);
}

/** Extract the YouTube video ID from a watch/youtu.be/embed URL. */
export function getYouTubeVideoId(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = value.match(
    /(?:youtube(?:-nocookie)?\.com\/(?:embed|live|shorts|watch\?v=)|youtu\.be\/)([\w-]{6,})/
  );
  return match ? match[1] : null;
}

/** YouTube thumbnail URL for an embed URL like youtube.com/embed/{id}. */
export function youtubeThumbnailUrl(embedUrl: string | null | undefined): string | null {
  const id = getYouTubeVideoId(embedUrl);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
}
