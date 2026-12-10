"use client";

import { use, useState } from "react";
import Link from "next/link";
import { MessagesSquare, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { GlassCard } from "@/components/ui/glass-card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  useCourseForums,
  useCreateForum,
  useDeleteForum,
  useUpdateForum,
} from "@/features/discussions/hooks/useDiscussions";
import type { DiscussionForum } from "@/features/discussions/types/discussion.types";
import { relativeTime } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

export default function LecturerDiscussionsPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = use(params);
  const { data, isLoading, isError, refetch } = useCourseForums(courseId);
  const forums = data?.data ?? [];

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<DiscussionForum | null>(null);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-primary flex items-center gap-2 text-[10px] font-semibold tracking-[0.22em] uppercase">
            <span aria-hidden className="bg-primary/50 h-px w-6" />
            Engagement
          </p>
          <h2 className="mt-2 text-xl font-semibold tracking-tight">Discussions</h2>
          <p className="text-muted-foreground mt-1 max-w-md text-sm leading-6">
            Create and manage forums where students discuss course topics.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="mr-1.5 h-4 w-4" /> New forum
        </Button>
      </header>

      {isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-28 w-full rounded-2xl" />
        </div>
      )}
      {isError && <ErrorState onRetry={() => refetch()} />}
      {!isLoading && !isError && forums.length === 0 && (
        <EmptyState
          icon={MessagesSquare}
          title="No forums yet"
          description="Create a forum to let students discuss this course."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              Create forum
            </Button>
          }
        />
      )}

      {!isLoading && !isError && forums.length > 0 && (
        <div className="space-y-3">
          {forums.map((forum) => (
            <ForumManageCard
              key={forum.id}
              forum={forum}
              courseId={courseId}
              onEdit={() => {
                setEditing(forum);
                setDialogOpen(true);
              }}
            />
          ))}
        </div>
      )}

      <ForumDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        courseId={courseId}
        forum={editing}
      />
    </div>
  );
}

function ForumManageCard({
  forum,
  courseId,
  onEdit,
}: {
  forum: DiscussionForum;
  courseId: string;
  onEdit: () => void;
}) {
  const update = useUpdateForum(courseId);
  const remove = useDeleteForum(courseId);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <GlassCard>
      <div className="flex items-start gap-3 p-4 sm:p-5">
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1",
            forum.isLocked
              ? "bg-muted text-muted-foreground ring-border"
              : "bg-primary/10 text-primary ring-primary/20"
          )}
        >
          <MessagesSquare className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/courses/${courseId}/discussions`}
              className="text-sm font-semibold hover:text-primary"
            >
              {forum.title}
            </Link>
            {forum.isLocked && <Badge variant="warning">Locked</Badge>}
          </div>
          {forum.description && (
            <p className="text-muted-foreground mt-1 line-clamp-2 text-sm">
              {forum.description}
            </p>
          )}
          <p className="text-muted-foreground mt-2 text-[10px] font-semibold uppercase tracking-[0.16em]">
            <span className="tabular-nums">{forum.topicCount}</span>{" "}
            {forum.topicCount === 1 ? "topic" : "topics"} · updated{" "}
            {relativeTime(forum.updatedAt)}
          </p>
        </div>
        <div className="relative shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            aria-label="Forum options"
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
                <button
                  type="button"
                  className="hover:bg-muted flex w-full items-center gap-2 px-3 py-2 text-left text-sm"
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit();
                  }}
                >
                  <Pencil className="h-4 w-4" aria-hidden />
                  Edit forum
                </button>
                <button
                  type="button"
                  className="hover:bg-muted flex w-full items-center gap-2 px-3 py-2 text-left text-sm"
                  onClick={() => {
                    setMenuOpen(false);
                    update.mutate({
                      forumId: forum.id,
                      payload: { isLocked: !forum.isLocked },
                    });
                  }}
                >
                  {forum.isLocked ? "Unlock forum" : "Lock forum"}
                </button>
                <div className="border-border border-t" />
                <button
                  type="button"
                  className="hover:bg-muted flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-danger"
                  onClick={() => {
                    setMenuOpen(false);
                    if (window.confirm(`Delete forum "${forum.title}"?`)) {
                      remove.mutate(forum.id);
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                  Delete forum
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </GlassCard>
  );
}

function ForumDialog({
  open,
  onClose,
  courseId,
  forum,
}: {
  open: boolean;
  onClose: () => void;
  courseId: string;
  forum: DiscussionForum | null;
}) {
  const create = useCreateForum(courseId);
  const update = useUpdateForum(courseId);
  const [title, setTitle] = useState(forum?.title ?? "");
  const [description, setDescription] = useState(forum?.description ?? "");
  const [isLocked, setIsLocked] = useState(forum?.isLocked ?? false);
  const pending = create.isPending || update.isPending;

  // Reset form whenever the dialog target changes
  const [prevKey, setPrevKey] = useState<string | null>(null);
  const key = forum?.id ?? "new";
  if (open && prevKey !== key) {
    setPrevKey(key);
    setTitle(forum?.title ?? "");
    setDescription(forum?.description ?? "");
    setIsLocked(forum?.isLocked ?? false);
  }
  if (!open && prevKey !== null) setPrevKey(null);

  const submit = () => {
    const payload = {
      title: title.trim(),
      description: description.trim(),
      isLocked,
    };
    if (forum) {
      update.mutate(
        { forumId: forum.id, payload },
        { onSuccess: onClose }
      );
    } else {
      create.mutate(payload, { onSuccess: onClose });
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => !pending && onClose()}
      title={forum ? "Edit forum" : "New forum"}
      description={
        forum
          ? "Update the forum details."
          : "Students will see this forum in the course discussions."
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button onClick={submit} loading={pending} disabled={!title.trim()}>
            {forum ? "Save changes" : "Create forum"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. General questions"
          aria-label="Forum title"
        />
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What is this forum for?"
          rows={3}
          aria-label="Forum description"
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isLocked}
            onChange={(e) => setIsLocked(e.target.checked)}
            className="h-4 w-4"
          />
          Lock forum (no new topics or replies)
        </label>
      </div>
    </Dialog>
  );
}
