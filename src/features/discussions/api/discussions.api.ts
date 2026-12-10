import { del, get, patch, post } from "@/lib/api/client";
import type { ApiResponse } from "@/types/api.types";
import type {
  DiscussionForum,
  DiscussionPost,
  DiscussionTopic,
} from "../types/discussion.types";

export async function getCourseForums(offeringId: string) {
  return get<ApiResponse<DiscussionForum[]>>(`/course-offerings/${offeringId}/forums/`);
}

export async function createForum(
  offeringId: string,
  payload: { title: string; description?: string; isLocked?: boolean }
) {
  return post<ApiResponse<DiscussionForum>>(
    `/course-offerings/${offeringId}/forums/`,
    payload
  );
}

export async function updateForum(
  forumId: string,
  payload: Partial<{ title: string; description: string; isLocked: boolean }>
) {
  return patch<ApiResponse<DiscussionForum>>(`/forums/${forumId}/`, {
    ...(payload.title !== undefined && { title: payload.title }),
    ...(payload.description !== undefined && { description: payload.description }),
    ...(payload.isLocked !== undefined && { is_locked: payload.isLocked }),
  });
}

export async function deleteForum(forumId: string) {
  return del<ApiResponse<unknown>>(`/forums/${forumId}/`);
}

export async function getForumTopics(forumId: string) {
  return get<ApiResponse<DiscussionTopic[]>>(`/forums/${forumId}/topics/`);
}

export async function getTopic(topicId: string) {
  return get<ApiResponse<DiscussionTopic>>(`/topics/${topicId}/`);
}

export async function updateTopic(
  topicId: string,
  payload: Partial<{
    title: string;
    body: string;
    isPinned: boolean;
    isLocked: boolean;
  }>
) {
  return patch<ApiResponse<DiscussionTopic>>(`/topics/${topicId}/`, {
    ...(payload.title !== undefined && { title: payload.title }),
    ...(payload.body !== undefined && { body: payload.body }),
    ...(payload.isPinned !== undefined && { is_pinned: payload.isPinned }),
    ...(payload.isLocked !== undefined && { is_locked: payload.isLocked }),
  });
}

export async function deleteTopic(topicId: string) {
  return del<ApiResponse<unknown>>(`/topics/${topicId}/`);
}

export async function getTopicPosts(topicId: string) {
  return get<ApiResponse<DiscussionPost[]>>(`/topics/${topicId}/posts/`);
}

export interface CreateTopicPayload {
  title: string;
  body: string;
}

export async function createTopic(forumId: string, payload: CreateTopicPayload) {
  return post<ApiResponse<DiscussionTopic>>(`/forums/${forumId}/topics/`, payload);
}

export interface CreatePostPayload {
  body: string;
  parentPost?: string;
}

export async function createPost(topicId: string, payload: CreatePostPayload) {
  return post<ApiResponse<DiscussionPost>>(`/topics/${topicId}/posts/`, payload);
}

export async function updatePost(postId: string, body: string) {
  return patch<ApiResponse<DiscussionPost>>(`/posts/${postId}/`, { body });
}

export async function deletePost(postId: string) {
  return del<ApiResponse<unknown>>(`/posts/${postId}/`);
}
