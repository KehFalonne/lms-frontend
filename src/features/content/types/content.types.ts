export type ContentType =
  "TEXT" | "VIDEO" | "AUDIO" | "PDF" | "DOCUMENT" | "LINK" | "EMBED" | "FILE";

export type ProgressStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";

export interface AudioChapter {
  title: string;
  startSeconds: number;
}

export interface ContentItemSummary {
  id: string;
  title: string;
  contentType: ContentType;
  description: string;
  body: string;
  transcript: string;
  externalUrl: string;
  allowDownload: boolean;
  chapters: AudioChapter[];
  attachmentIds: string[];
  fileId: string | null;
  thumbnailFileId: string | null;
  position: number;
  isRequired: boolean;
  progressStatus: ProgressStatus;
}

export interface ModuleWithContent {
  id: string;
  title: string;
  description: string;
  position: number;
  contentItems: ContentItemSummary[];
}

export interface CourseModule {
  id: string;
  title: string;
  description: string;
  position: number;
  availabilityStart: string | null;
  availabilityEnd: string | null;
  isPublished: boolean;
  contentCount: number;
}

export interface ManageContentItem {
  id: string;
  title: string;
  contentType: ContentType;
  description: string;
  body: string;
  transcript: string;
  externalUrl: string;
  allowDownload: boolean;
  chapters: AudioChapter[];
  attachmentIds: string[];
  fileId: string | null;
  thumbnailFileId?: string | null;
  fileName?: string | null;
  fileSizeBytes?: number | null;
  fileMimeType?: string | null;
  pdfAccessibilityWarning?: string | null;
  pdfVersions?: {
    versionNumber: number;
    fileName: string;
    fileSizeBytes: number | null;
    createdAt: string;
  }[];
  audioVersions?: {
    versionNumber: number;
    fileName: string;
    fileSizeBytes: number | null;
    createdAt: string;
  }[];
  position: number;
  isRequired: boolean;
  isPublished: boolean;
}

export interface ContentItemDetail {
  id: string;
  courseModuleId: string;
  title: string;
  contentType: ContentType;
  description: string;
  body: string;
  transcript: string;
  externalUrl: string;
  allowDownload: boolean;
  chapters: AudioChapter[];
  attachmentIds: string[];
  fileId: string | null;
  thumbnailFileId?: string | null;
  fileName?: string | null;
  fileSizeBytes?: number | null;
  fileMimeType?: string | null;
  pdfAccessibilityWarning?: string | null;
  pdfVersions?: {
    versionNumber: number;
    fileName: string;
    fileSizeBytes: number | null;
    createdAt: string;
  }[];
  audioVersions?: {
    versionNumber: number;
    fileName: string;
    fileSizeBytes: number | null;
    createdAt: string;
  }[];
  position: number;
  isRequired: boolean;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}
