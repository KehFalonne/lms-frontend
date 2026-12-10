"use client";
import { use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Lock,
  MessageSquare,
  MoreHorizontal,
  Pin,
  PinOff,
  Trash2,
} from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Textarea } from "@/components/ui/textarea";
import { ChatInput } from "@/features/discussions/components/chat-input";
import { ChatMessage } from "@/features/discussions/components/chat-message";
import { DateDivider, dateKey } from "@/features/discussions/components/date-divider";
import {
  useDeletePost,
  useDeleteTopic,
  useTopic,
  useTopicPosts,
  useUpdatePost,
  useUpdateTopic,
} from "@/features/discussions/hooks/useDiscussions";
import { relativeTime } from "@/lib/utils/format";
import { ADMIN_ROLES } from "@/lib/constants/routes";
import { useAuthStore } from "@/stores/auth.store";
import type { DiscussionPost } from "@/features/discussions/types/discussion.types";

export default function TopicDetailPage({
  params,
}: {
  params: Promise<{ courseId: string; topicId: string }>;
}) {
  const { courseId, topicId } = use(params);
  const router = useRouter();
  const topicQ = useTopic(topicId);
  const postsQ = useTopicPosts(topicId);

  const currentUser = useAuthStore((s) => s.user);
  const [replyTo, setReplyTo] = useState<DiscussionPost | null>(null);
  const [editingPost, setEditingPost] = useState<DiscussionPost | null>(null);
  const [editBody, setEditBody] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const topic = topicQ.data?.data;
  const posts = useMemo(() => postsQ.data?.data ?? [], [postsQ.data]);

  const isAdmin =
    Boolean(currentUser?.isSuperuser) ||
    (currentUser?.roles ?? []).some((r) =>
      (ADMIN_ROLES as readonly string[]).includes(r)
    );
  // Lecturers/staff carry is_staff; admins carry admin roles.
  const canModerate = Boolean(
    currentUser && (currentUser.isStaff || currentUser.isSuperuser || isAdmin)
  );
  const isTopicAuthor = topic?.createdBy?.id === currentUser?.id;

  const updateTopic = useUpdateTopic(topicId);
  const deleteTopic = useDeleteTopic();
  const updatePost = useUpdatePost(topicId);
  const deletePost = useDeletePost(topicId);

  // ── Auto-scroll to bottom on new post ────────────────────────────
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastCountRef = useRef(0);
  useEffect(() => {
    if (posts.length > lastCountRef.current) {
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
    lastCountRef.current = posts.length;
  }, [posts.length]);

  // ── Map for quote lookups ────────────────────────────────────────
  const postsById = useMemo(() => {
    const m = new Map<string, DiscussionPost>();
    for (const p of posts) m.set(p.id, p);
    return m;
  }, [posts]);

  const handleDeleteTopic = () => {
    if (!window.confirm("Delete this topic and all its replies?")) return;
    deleteTopic.mutate(topicId, {
      onSuccess: () => router.push(`/courses/${courseId}/discussions`),
    });
  };

  const handleDeletePost = (post: DiscussionPost) => {
    if (!window.confirm("Delete this message?")) return;
    deletePost.mutate(post.id);
  };

  const openEditPost = (post: DiscussionPost) => {
    setEditingPost(post);
    setEditBody(post.body);
  };

  const saveEditPost = () => {
    if (!editingPost || !editBody.trim()) return;
    updatePost.mutate(
      { postId: editingPost.id, body: editBody.trim() },
      { onSuccess: () => setEditingPost(null) }
    );
  };

  // ── Loading ──────────────────────────────────────────────────────
  if (topicQ.isLoading || postsQ.isLoading) {
    return (
      <div className="flex h-[80vh] flex-col gap-3">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="mt-auto h-32 w-full" />
      </div>
    );
  }

  if (topicQ.isError) {
    return (
      <ErrorState
        title="Could not load topic"
        description={(topicQ.error as Error)?.message ?? "Please try again."}
        onRetry={() => topicQ.refetch()}
      />
    );
  }

  if (postsQ.isError) {
    return (
      <ErrorState
        title="Could not load messages"
        description={(postsQ.error as Error)?.message ?? "The messages request failed."}
        onRetry={() => postsQ.refetch()}
      />
    );
  }

  if (!topic) return <ErrorState title="Topic not found" />;

  const showTopicMenu = isTopicAuthor || canModerate;

  return (
    <div className="-mx-4 -my-4 flex h-[calc(100vh-8rem)] flex-col sm:-mx-6 sm:-my-6">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <header className="border-border/70 bg-background/95 flex h-14 items-center gap-3 border-b px-3 backdrop-blur sm:h-16 sm:px-5">
        <Link
          href={`/courses/${courseId}/discussions`}
          className="text-muted-foreground hover:text-foreground hover:bg-muted/60 -ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          aria-label="Back to discussions"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Link>

        {topic.createdBy ? (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-[10px] font-bold uppercase tracking-wide text-primary ring-1 ring-primary/15">
            {`${topic.createdBy.firstName?.[0] ?? ""}${topic.createdBy.lastName?.[0] ?? ""}`.toUpperCase()}
          </span>
        ) : (
          <span className="bg-primary/10 text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
            <MessageSquare className="h-5 w-5" aria-hidden />
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h1 className="truncate text-base font-semibold">{topic.title}</h1>
            {topic.isPinned && <Pin className="text-warning h-3.5 w-3.5 shrink-0" aria-hidden />}
            {topic.isLocked && (
              <Lock className="text-muted-foreground h-3.5 w-3.5 shrink-0" aria-hidden />
            )}
            {topic.isEdited && (
              <span className="text-muted-foreground text-[10px] italic">edited</span>
            )}
          </div>
          <p className="text-muted-foreground truncate text-[10px] font-semibold uppercase tracking-[0.16em]">
            <span className="tabular-nums">{posts.length}</span>{" "}
            {posts.length === 1 ? "message" : "messages"}
            {topic.createdBy && (
              <>
                {" "}· {topic.createdBy.firstName} {topic.createdBy.lastName} ·{" "}
                {relativeTime(topic.createdAt)}
              </>
            )}
          </p>
        </div>

        {showTopicMenu && (
          <div className="relative shrink-0">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              aria-label="Topic options"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden />
            </Button>
            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setMenuOpen(false)}
                  aria-hidden
                />
                <div className="border-border bg-background absolute right-0 z-20 mt-1 w-48 overflow-hidden rounded-xl border shadow-lg">
                  {canModerate && (
                    <>
                      <button
                        type="button"
                        className="hover:bg-muted flex w-full items-center gap-2 px-3 py-2 text-left text-sm"
                        onClick={() => {
                          setMenuOpen(false);
                          updateTopic.mutate({ isPinned: !topic.isPinned });
                        }}
                      >
                        {topic.isPinned ? (
                          <PinOff className="h-4 w-4" aria-hidden />
                        ) : (
                          <Pin className="h-4 w-4" aria-hidden />
                        )}
                        {topic.isPinned ? "Unpin topic" : "Pin topic"}
                      </button>
                      <button
                        type="button"
                        className="hover:bg-muted flex w-full items-center gap-2 px-3 py-2 text-left text-sm"
                        onClick={() => {
                          setMenuOpen(false);
                          updateTopic.mutate({ isLocked: !topic.isLocked });
                        }}
                      >
                        <Lock className="h-4 w-4" aria-hidden />
                        {topic.isLocked ? "Unlock topic" : "Lock topic"}
                      </button>
                      <div className="border-border border-t" />
                    </>
                  )}
                  {(isTopicAuthor || canModerate) && (
                    <button
                      type="button"
                      className="hover:bg-muted flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-danger"
                      onClick={() => {
                        setMenuOpen(false);
                        handleDeleteTopic();
                      }}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                      Delete topic
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </header>

      {/* ── Messages ───────────────────────────────────────────────── */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-3 py-4 [background-image:radial-gradient(hsl(var(--muted-foreground)/0.08)_1.1px,transparent_1.1px)] [background-size:22px_22px] sm:px-6"
      >
        {/* Pinned opening message from the topic */}
        <article className="border-primary/20 bg-primary/[0.05] dark:bg-primary/[0.08] dark:border-primary/25 mb-6 rounded-2xl border p-4 ring-1 ring-primary/10">
          <div className="flex items-start gap-3">
            <Avatar
              size="sm"
              fallback={
                topic.createdBy
                  ? `${topic.createdBy.firstName[0] ?? ""}${topic.createdBy.lastName[0] ?? ""}`.toUpperCase()
                  : "?"
              }
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold">
                  {topic.createdBy
                    ? `${topic.createdBy.firstName} ${topic.createdBy.lastName}`
                    : "Unknown"}
                </p>
                <span className="bg-primary/10 text-primary rounded-full px-2 py-0.5 text-[8px] font-semibold uppercase tracking-widest ring-1 ring-primary/20">
                  Topic
                </span>
                {topic.isEdited && (
                  <span className="text-muted-foreground text-[10px] italic">edited</span>
                )}
                <span className="text-muted-foreground text-[10px]">
                  {relativeTime(topic.createdAt)}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-foreground/90">
                {topic.body}
              </p>
            </div>
          </div>
        </article>

        {posts.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No replies yet"
            description="Be the first to respond."
          />
        ) : (
          <div className="mx-auto max-w-3xl">
            {renderMessages(
              posts,
              postsById,
              currentUser?.id,
              setReplyTo,
              canModerate,
              openEditPost,
              handleDeletePost
            )}
          </div>
        )}
      </div>

      {/* ── Input ─────────────────────────────────────────────────── */}
      {topic.isLocked ? (
        <div className="border-border/70 bg-background/95 flex items-center justify-center gap-2 border-t px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground backdrop-blur">
          <Lock className="h-4 w-4" aria-hidden />
          This topic is locked — you cannot reply.
        </div>
      ) : (
        <ChatInput
          topicId={topicId}
          replyTo={replyTo}
          onCancelReply={() => setReplyTo(null)}
        />
      )}

      {/* ── Edit post dialog ──────────────────────────────────────── */}
      <Dialog
        open={!!editingPost}
        onClose={() => !updatePost.isPending && setEditingPost(null)}
        title="Edit message"
        size="lg"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setEditingPost(null)}
              disabled={updatePost.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={saveEditPost}
              loading={updatePost.isPending}
              disabled={!editBody.trim()}
            >
              Save changes
            </Button>
          </>
        }
      >
        <Textarea
          value={editBody}
          onChange={(e) => setEditBody(e.target.value)}
          rows={6}
          placeholder="Edit your message..."
        />
      </Dialog>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────────────

const GROUP_WINDOW_MS = 5 * 60 * 1000;

function renderMessages(
  posts: DiscussionPost[],
  postsById: Map<string, DiscussionPost>,
  currentUserId: string | undefined,
  onReply: (post: DiscussionPost) => void,
  canModerate: boolean,
  onEdit: (post: DiscussionPost) => void,
  onDelete: (post: DiscussionPost) => void
) {
  const elements: React.ReactNode[] = [];
  let prevDateKey = "";
  let prevPost: DiscussionPost | null = null;

  for (const post of posts) {
    const thisDateKey = dateKey(post.createdAt);
    if (thisDateKey !== prevDateKey) {
      elements.push(<DateDivider key={`divider-${thisDateKey}`} date={post.createdAt} />);
      prevDateKey = thisDateKey;
      prevPost = null;
    }

    const isOwn = post.author?.id === currentUserId;
    const grouped =
      !!prevPost &&
      prevPost.author?.id === post.author?.id &&
      Math.abs(
        new Date(post.createdAt).getTime() - new Date(prevPost.createdAt).getTime()
      ) < GROUP_WINDOW_MS;

    elements.push(
      <ChatMessage
        key={post.id}
        post={post}
        parentPost={post.parentPost ? (postsById.get(post.parentPost) ?? null) : null}
        isOwn={isOwn}
        grouped={grouped}
        canModerate={canModerate}
        onReply={onReply}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );

    prevPost = post;
  }

  return elements;
}
