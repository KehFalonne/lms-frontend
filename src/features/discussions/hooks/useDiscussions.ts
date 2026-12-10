"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  createForum,
  createPost,
  createTopic,
  deleteForum,
  deletePost,
  deleteTopic,
  getCourseForums,
  getForumTopics,
  getTopic,
  getTopicPosts,
  updateForum,
  updatePost,
  updateTopic,
  type CreatePostPayload,
  type CreateTopicPayload,
} from "../api/discussions.api";
import { normalizeError } from "@/lib/api/errors";
import { useWsStatus } from "@/websocket/ws-provider";

export function useCourseForums(offeringId: string | null) {
  return useQuery({
    queryKey: ["course-forums", offeringId],
    queryFn: () => getCourseForums(offeringId!),
    enabled: !!offeringId,
    staleTime: 30_000,
  });
}

export function useForumTopics(forumId: string | null) {
  return useQuery({
    queryKey: ["forum-topics", forumId],
    queryFn: () => getForumTopics(forumId!),
    enabled: !!forumId,
    staleTime: 20_000,
  });
}

export function useTopic(topicId: string | null) {
  return useQuery({
    queryKey: ["topic", topicId],
    queryFn: () => getTopic(topicId!),
    enabled: !!topicId,
    staleTime: 20_000,
  });
}

export function useTopicPosts(topicId: string | null) {
  const wsStatus = useWsStatus();
  return useQuery({
    queryKey: ["topic-posts", topicId],
    queryFn: () => getTopicPosts(topicId!),
    enabled: !!topicId,
    staleTime: 15_000,
    // Live via WS; poll every 15s only when disconnected
    refetchInterval: wsStatus === "connected" ? false : 15_000,
  });
}

export function useCreateForum(offeringId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      title: string;
      description?: string;
      isLocked?: boolean;
    }) => createForum(offeringId, payload),
    onSuccess: () => {
      toast.success("Forum created");
      qc.invalidateQueries({ queryKey: ["course-forums", offeringId] });
    },
    onError: (err) => toast.error(normalizeError(err).message),
  });
}

export function useUpdateForum(offeringId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      forumId,
      payload,
    }: {
      forumId: string;
      payload: Parameters<typeof updateForum>[1];
    }) => updateForum(forumId, payload),
    onSuccess: () => {
      toast.success("Forum updated");
      qc.invalidateQueries({ queryKey: ["course-forums", offeringId] });
    },
    onError: (err) => toast.error(normalizeError(err).message),
  });
}

export function useDeleteForum(offeringId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteForum,
    onSuccess: () => {
      toast.success("Forum deleted");
      qc.invalidateQueries({ queryKey: ["course-forums", offeringId] });
    },
    onError: (err) => toast.error(normalizeError(err).message),
  });
}

export function useCreateTopic(forumId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateTopicPayload) => createTopic(forumId, payload),
    onSuccess: () => {
      toast.success("Topic created");
      qc.invalidateQueries({ queryKey: ["forum-topics", forumId] });
      qc.invalidateQueries({ queryKey: ["course-forums"] });
    },
    onError: (err) => toast.error(normalizeError(err).message),
  });
}

export function useUpdateTopic(topicId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Parameters<typeof updateTopic>[1]) =>
      updateTopic(topicId, payload),
    onSuccess: () => {
      toast.success("Topic updated");
      qc.invalidateQueries({ queryKey: ["topic", topicId] });
      qc.invalidateQueries({ queryKey: ["forum-topics"] });
      qc.invalidateQueries({ queryKey: ["course-forums"] });
    },
    onError: (err) => toast.error(normalizeError(err).message),
  });
}

export function useDeleteTopic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteTopic,
    onSuccess: () => {
      toast.success("Topic deleted");
      qc.invalidateQueries({ queryKey: ["forum-topics"] });
      qc.invalidateQueries({ queryKey: ["course-forums"] });
    },
    onError: (err) => toast.error(normalizeError(err).message),
  });
}

export function useCreatePost(topicId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreatePostPayload) => createPost(topicId, payload),
    onSuccess: () => {
      toast.success("Reply posted");
      qc.invalidateQueries({ queryKey: ["topic-posts", topicId] });
      qc.invalidateQueries({ queryKey: ["topic", topicId] });
    },
    onError: (err) => toast.error(normalizeError(err).message),
  });
}

export function useUpdatePost(topicId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ postId, body }: { postId: string; body: string }) =>
      updatePost(postId, body),
    onSuccess: () => {
      toast.success("Message updated");
      qc.invalidateQueries({ queryKey: ["topic-posts", topicId] });
    },
    onError: (err) => toast.error(normalizeError(err).message),
  });
}

export function useDeletePost(topicId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deletePost,
    onSuccess: () => {
      toast.success("Message deleted");
      qc.invalidateQueries({ queryKey: ["topic-posts", topicId] });
    },
    onError: (err) => toast.error(normalizeError(err).message),
  });
}
