function parseHttpUrl(value: string): URL | null {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

function isHost(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

export function isDirectVideoUrl(value: string): boolean {
  const url = parseHttpUrl(value);
  return Boolean(url && /\.(mp4|m4v|webm|ogg|mov)(?:$|[?#])/i.test(url.pathname));
}

export function isDirectPdfUrl(value: string): boolean {
  const url = parseHttpUrl(value);
  return Boolean(url && /\.pdf$/i.test(url.pathname));
}

export function isDirectTextUrl(value: string): boolean {
  const url = parseHttpUrl(value);
  return Boolean(url && /\.(txt|md)$/i.test(url.pathname));
}

export function isDirectAudioUrl(value: string): boolean {
  const url = parseHttpUrl(value);
  if (!url) return false;
  if (
    isHost(url.hostname.toLowerCase(), "freemusicarchive.org") &&
    /^\/track\/[^/]+\/stream\/?$/.test(url.pathname)
  ) {
    return true;
  }
  return /\.(mp3|wav|ogg|m4a|aac|flac|opus|weba|webm)(?:$|[?#])/i.test(url.pathname);
}

export function normalizeVideoSourceUrl(value: string): string | null {
  const url = parseHttpUrl(value);
  if (!url) return null;
  return normalizeVideoUrl(url.href) ?? url.href;
}

export function normalizeFmaAudioUrl(value: string): string | null {
  const url = parseHttpUrl(value);
  if (!url || !isHost(url.hostname.toLowerCase(), "freemusicarchive.org")) {
    return null;
  }

  const path = url.pathname.split("/").filter(Boolean);
  if (path[0] === "track" && path[1] && path[2] === "stream") {
    return url.href;
  }
  if (path[0] !== "music" || path.length < 4) return null;

  const trackSlug = path.at(-1);
  return trackSlug
    ? `https://freemusicarchive.org/track/${encodeURIComponent(trackSlug)}/stream/`
    : null;
}

export function normalizeVideoUrl(value: string): string | null {
  const url = parseHttpUrl(value);
  if (!url) return null;

  const host = url.hostname.toLowerCase();
  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null;
  }

  if (host === "dai.ly") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    return id
      ? `https://www.dailymotion.com/embed/video/${encodeURIComponent(id)}`
      : null;
  }

  if (isHost(host, "dailymotion.com")) {
    const path = url.pathname.split("/").filter(Boolean);
    if (path[0] === "embed" && path[1] === "video" && path[2]) return url.href;
    if (path[0] === "video" && path[1]) {
      const id = path[1].split("_")[0];
      return `https://www.dailymotion.com/embed/video/${encodeURIComponent(id)}`;
    }
    return null;
  }

  if (isHost(host, "loom.com")) {
    const path = url.pathname.split("/").filter(Boolean);
    const id = path[0] === "embed" || path[0] === "share" ? path[1] : null;
    return id ? `https://www.loom.com/embed/${encodeURIComponent(id)}` : null;
  }

  if (isHost(host, "youtube.com") || isHost(host, "youtube-nocookie.com")) {
    const path = url.pathname.split("/").filter(Boolean);
    const id =
      (path[0] === "embed" || path[0] === "live" || path[0] === "shorts"
        ? path[1]
        : null) ?? url.searchParams.get("v");
    return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null;
  }

  if (isHost(host, "vimeo.com")) {
    const path = url.pathname.split("/").filter(Boolean);
    const id =
      host === "player.vimeo.com" && path[0] === "video"
        ? path[1]
        : path.find((part) => /^\d+$/.test(part));
    if (!id) return null;
    const privateHash =
      url.searchParams.get("h") ??
      (path[0] === id && path[1] && !/^\d+$/.test(path[1]) ? path[1] : null);
    const embedUrl = new URL(`https://player.vimeo.com/video/${id}`);
    if (privateHash) embedUrl.searchParams.set("h", privateHash);
    return embedUrl.href;
  }

  return isDirectVideoUrl(url.href) ? url.href : null;
}

export function normalizeEmbedUrl(value: string): string | null {
  const url = parseHttpUrl(value);
  if (!url) return null;

  const host = url.hostname.toLowerCase();
  const path = url.pathname.split("/").filter(Boolean);

  const fmaAudioUrl = normalizeFmaAudioUrl(url.href);
  if (fmaAudioUrl) return fmaAudioUrl;

  const videoUrl = normalizeVideoUrl(url.href);
  if (videoUrl && !isDirectVideoUrl(videoUrl)) return videoUrl;
  if (
    isDirectVideoUrl(url.href) ||
    isDirectAudioUrl(url.href) ||
    isDirectPdfUrl(url.href) ||
    isDirectTextUrl(url.href)
  ) {
    return url.href;
  }

  if (isHost(host, "spotify.com")) {
    if (host === "open.spotify.com" && path[0] === "embed" && path[1] && path[2]) {
      return url.href;
    }
    if (host === "open.spotify.com" && path.length >= 2) {
      const localized = path[0].startsWith("intl-");
      const type = localized ? path[1] : path[0];
      const id = localized ? path[2] : path[1];
      if (type && id && /^(track|album|playlist|episode|show|artist)$/.test(type)) {
        return `https://open.spotify.com/embed/${type}/${encodeURIComponent(id)}`;
      }
    }
  }

  if (isHost(host, "soundcloud.com")) {
    if (host === "w.soundcloud.com" && url.pathname === "/player/") return url.href;
    return `https://w.soundcloud.com/player/?url=${encodeURIComponent(url.href)}`;
  }

  if (host === "drive.google.com" && path[0] === "file" && path[1] === "d" && path[2]) {
    return `https://drive.google.com/file/d/${encodeURIComponent(path[2])}/preview`;
  }

  if (host === "docs.google.com" && path.length >= 3 && path[1] === "d" && path[2]) {
    const docType = path[0];
    const viewType: Record<string, string> = {
      document: "preview",
      presentation: "embed",
      spreadsheets: "preview",
    };
    if (viewType[docType]) {
      return `https://docs.google.com/${docType}/d/${encodeURIComponent(path[2])}/${viewType[docType]}`;
    }
  }

  if (
    (host === "google.com" || isHost(host, "google.com")) &&
    url.pathname.startsWith("/maps/embed")
  ) {
    return url.href;
  }

  return null;
}
