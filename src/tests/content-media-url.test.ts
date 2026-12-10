import { describe, expect, it } from "vitest";

import {
  isDirectAudioUrl,
  isDirectPdfUrl,
  isDirectTextUrl,
  isDirectVideoUrl,
  normalizeFmaAudioUrl,
  normalizeEmbedUrl,
  normalizeVideoSourceUrl,
  normalizeVideoUrl,
} from "@/features/content/utils/video-url";

describe("content media URLs", () => {
  it.each([
    ["https://youtu.be/abc123", "https://www.youtube.com/embed/abc123"],
    ["https://www.youtube.com/watch?v=abc123", "https://www.youtube.com/embed/abc123"],
    ["https://vimeo.com/123456", "https://player.vimeo.com/video/123456"],
    [
      "https://www.dailymotion.com/video/x8abcde_title",
      "https://www.dailymotion.com/embed/video/x8abcde",
    ],
    ["https://www.loom.com/share/abc123", "https://www.loom.com/embed/abc123"],
  ])("normalizes supported video URL %s", (source, expected) => {
    expect(normalizeVideoUrl(source)).toBe(expected);
  });

  it("uses native players for direct files and rejects webpage URLs as media", () => {
    const video = "https://cdn.example.test/lecture.mp4?token=abc";
    const audio = "https://cdn.example.test/lecture.m4a?token=abc";
    const pdf = "https://cdn.example.test/lecture.pdf?token=abc";
    const text = "https://cdn.example.test/notes.txt?token=abc";

    expect(isDirectVideoUrl(video)).toBe(true);
    expect(isDirectAudioUrl(audio)).toBe(true);
    expect(isDirectPdfUrl(pdf)).toBe(true);
    expect(isDirectTextUrl(text)).toBe(true);
    expect(normalizeVideoUrl(video)).toBe(video);
    expect(normalizeEmbedUrl(pdf)).toBe(pdf);
    expect(normalizeEmbedUrl(text)).toBe(text);
    expect(normalizeVideoUrl("https://news.example.test/article")).toBeNull();
    expect(normalizeEmbedUrl("https://news.example.test/article")).toBeNull();
    expect(normalizeVideoSourceUrl("https://news.example.test/article")).toBe(
      "https://news.example.test/article"
    );
  });

  it("normalizes common audio and document embed providers", () => {
    const fmaTrackUrl =
      "https://freemusicarchive.org/music/larry-w-jones/single/if-only-i-could-sing-like-john-denver/";
    const fmaStreamUrl =
      "https://freemusicarchive.org/track/if-only-i-could-sing-like-john-denver/stream/";

    expect(normalizeFmaAudioUrl(fmaTrackUrl)).toBe(fmaStreamUrl);
    expect(normalizeEmbedUrl(fmaTrackUrl)).toBe(fmaStreamUrl);
    expect(isDirectAudioUrl(fmaStreamUrl)).toBe(true);
    expect(normalizeEmbedUrl("https://open.spotify.com/intl-en/track/track-id")).toBe(
      "https://open.spotify.com/embed/track/track-id"
    );
    expect(normalizeEmbedUrl("https://soundcloud.com/artist/track")).toBe(
      "https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fartist%2Ftrack"
    );
    expect(normalizeEmbedUrl("https://drive.google.com/file/d/file-id/view")).toBe(
      "https://drive.google.com/file/d/file-id/preview"
    );
  });

  it("rejects unsafe protocols for embeddable media", () => {
    expect(normalizeVideoUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeEmbedUrl("data:text/html,unsafe")).toBeNull();
  });
});
