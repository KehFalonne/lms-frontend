import { del, get, patch, post, put } from "@/lib/api/client";
import type { ApiResponse } from "@/types/api.types";
import type {
  ContentItemDetail,
  ContentType,
  ModuleWithContent,
  ProgressStatus,
  CourseModule,
  ManageContentItem,
  AudioChapter,
} from "../types/content.types";

export async function getContentTree(offeringId: string) {
  return get<ApiResponse<ModuleWithContent[]>>(
    `/my/course-offerings/${offeringId}/content-tree/`
  );
}

export async function getContentItem(contentId: string) {
  return get<ApiResponse<ContentItemDetail>>(`/content/${contentId}/`);
}

export async function getContentProgress(contentId: string) {
  return get<ApiResponse<{ status: ProgressStatus; progressPercent: number }>>(
    `/content/${contentId}/progress/`
  );
}

export async function getLecturerContentProgress(offeringId: string) {
  return get<
    ApiResponse<{
      modules: { id: string; title: string }[];
      rows: {
        studentId: string;
        studentName: string;
        studentNumber: string;
        moduleId: string;
        moduleTitle: string;
        contentId: string;
        contentTitle: string;
        contentType: ContentType;
        isRequired: boolean;
        status: ProgressStatus;
        progressPercent: number;
        startedAt: string | null;
        completedAt: string | null;
        lastAccessedAt: string | null;
        opened: boolean;
        downloaded: boolean;
        viewed: boolean;
      }[];
      academicGrading: { enabled: boolean; message: string };
    }>
  >(`/course-offerings/${offeringId}/content-progress/`);
}

export async function getCourseProgressInsights(offeringId: string) {
  return get<
    ApiResponse<{
      moduleBreakdown: {
        moduleId: string;
        title: string;
        position: number;
        itemCount: number;
        completedCount: number;
        completionPercent: number;
        startedCount: number;
      }[];
      atRiskStudents: {
        studentId: string;
        name: string;
        universityId: string;
        completionPercent: number;
        assessmentAverage: number | null;
        lastActivityAt: string | null;
        reasons: string[];
      }[];
      weakestModule: { moduleId: string; title: string; completionPercent: number } | null;
      enrolledCount: number;
    }>
  >(`/course-offerings/${offeringId}/progress-insights/`);
}

export async function setContentProgress(
  contentId: string,
  status: ProgressStatus,
  progressPercent?: number
) {
  return put<
    ApiResponse<{ id: string; status: ProgressStatus; progressPercent: number }>
  >(`/content/${contentId}/progress/`, {
    status,
    ...(progressPercent !== undefined && { progressPercent }),
  });
}

export async function sendContentHeartbeat(contentId: string, seconds = 30) {
  return post<
    ApiResponse<{ engagedSeconds: number; status: ProgressStatus }>
  >(`/content/${contentId}/progress/heartbeat/`, { seconds });
}

export async function importContentFromUrl(url: string) {
  return post<
    ApiResponse<{
      title: string;
      html: string;
      detectedType: string;
      url: string;
    }>
  >("/content/import-url/", {
    url,
  });
}

export async function getModules(offeringId: string) {
  return get<ApiResponse<CourseModule[]>>(`/course-offerings/${offeringId}/modules/`);
}

export async function createModule(
  offeringId: string,
  payload: { title: string; description: string }
) {
  return post<ApiResponse<CourseModule>>(
    `/course-offerings/${offeringId}/modules/`,
    payload
  );
}

export async function updateModule(
  moduleId: string,
  payload: { title?: string; description?: string; isPublished?: boolean }
) {
  return patch<ApiResponse<CourseModule>>(`/modules/${moduleId}/`, {
    ...(payload.title !== undefined && { title: payload.title }),
    ...(payload.description !== undefined && { description: payload.description }),
    ...(payload.isPublished !== undefined && { is_published: payload.isPublished }),
  });
}

export async function getModuleContent(moduleId: string) {
  return get<ApiResponse<ManageContentItem[]>>(`/modules/${moduleId}/content/`);
}

export async function createContentItem(
  moduleId: string,
  payload: {
    title: string;
    contentType: ContentType;
    description: string;
    body: string;
    transcript: string;
    allowDownload: boolean;
    chapters: AudioChapter[];
    attachmentIds: string[];
    externalUrl: string;
    fileId?: string;
    thumbnailFileId?: string;
    isRequired: boolean;
  }
) {
  return post<ApiResponse<ManageContentItem>>(`/modules/${moduleId}/content/`, {
    title: payload.title,
    content_type: payload.contentType,
    description: payload.description,
    body: payload.body,
    transcript: payload.transcript,
    allow_download: payload.allowDownload,
    chapters: payload.chapters,
    attachment_ids: payload.attachmentIds,
    external_url: payload.externalUrl,
    ...(payload.fileId !== undefined && { file_id: payload.fileId }),
    ...(payload.thumbnailFileId !== undefined && {
      thumbnail_file_id: payload.thumbnailFileId,
    }),
    is_required: payload.isRequired,
  });
}

export async function updateContentItem(
  contentId: string,
  payload: Partial<Parameters<typeof createContentItem>[1]>
) {
  const { contentType, externalUrl, fileId, thumbnailFileId, isRequired, transcript, allowDownload, chapters, attachmentIds, ...rest } = payload;
  return patch<ApiResponse<ManageContentItem>>(`/content/${contentId}/`, {
    ...rest,
    ...(contentType !== undefined && { content_type: contentType }),
    ...(externalUrl !== undefined && { external_url: externalUrl }),
    ...(fileId !== undefined && { file_id: fileId }),
    ...(thumbnailFileId !== undefined && { thumbnail_file_id: thumbnailFileId }),
    ...(transcript !== undefined && { transcript }),
    ...(allowDownload !== undefined && { allow_download: allowDownload }),
    ...(chapters !== undefined && { chapters }),
    ...(attachmentIds !== undefined && { attachment_ids: attachmentIds }),
    ...(isRequired !== undefined && { is_required: isRequired }),
  });
}

export async function publishContentItem(contentId: string, published: boolean) {
  return post<ApiResponse<ManageContentItem>>(
    `/content/${contentId}/${published ? "publish" : "unpublish"}/`
  );
}

export async function deleteContentItem(contentId: string) {
  return del<ApiResponse<unknown>>(`/content/${contentId}/`);
}
