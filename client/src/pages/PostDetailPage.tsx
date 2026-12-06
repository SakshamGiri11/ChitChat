import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Heart, Loader2, MessageCircle, Reply, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PostCard } from '../components/post/PostCard';
import { Avatar, VerifiedBadge } from '../components/ui/Avatar';
import { EmptyState } from '../components/ui/EmptyState';
import { ModalDialog } from '../components/ui/ModalDialog';
import { RichText } from '../components/ui/RichText';
import { PostSkeleton } from '../components/ui/Skeletons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import { patchPostInCaches } from '../lib/postCache';
import type { CommentItem, Post } from '../types';

export function PostDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [replyText, setReplyText] = useState('');
  const [replyingTo, setReplyingTo] = useState<CommentItem | null>(null);
  const [nestedReplyText, setNestedReplyText] = useState('');
  const [commentToDelete, setCommentToDelete] = useState<CommentItem | null>(null);

  const { data: postData, isLoading: loadingPost, isError } = useQuery({
    queryKey: ['post', id],
    queryFn: () => apiRequest<{ post: Post }>(`/api/posts/${id}`),
    enabled: Boolean(id),
  });

  const { data: commentsData, isLoading: loadingComments } = useQuery({
    queryKey: ['comments', id],
    queryFn: () => apiRequest<{ comments: CommentItem[] }>(`/api/posts/${id}/comments`),
    enabled: Boolean(id),
  });

  const createCommentMutation = useMutation({
    mutationFn: (payload: { content: string; parentCommentId?: string | null }) =>
      apiRequest<{ comment: CommentItem }>(`/api/posts/${id}/comments`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (_res, vars) => {
      if (vars.parentCommentId) {
        setReplyingTo(null);
        setNestedReplyText('');
      } else {
        setReplyText('');
      }
      patchPostInCaches(queryClient, id, (p) => ({
        ...p,
        commentsCount: p.commentsCount + 1,
      }));
      void queryClient.invalidateQueries({ queryKey: ['comments', id] });
      showToast('Reply posted', 'success');
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Could not post reply', 'error');
    },
  });

  const likeCommentMutation = useMutation({
    mutationFn: (commentId: string) =>
      apiRequest<{ isLiked: boolean; likesCount: number }>(`/api/comments/${commentId}/like`, {
        method: 'POST',
      }),
    onMutate: async (commentId) => {
      await queryClient.cancelQueries({ queryKey: ['comments', id] });
      const prev = queryClient.getQueryData<{ comments: CommentItem[] }>(['comments', id]);
      if (prev) {
        queryClient.setQueryData(['comments', id], {
          comments: prev.comments.map((c) => {
            if (c._id !== commentId) return c;
            const next = !c.isLiked;
            return {
              ...c,
              isLiked: next,
              likesCount: Math.max(0, c.likesCount + (next ? 1 : -1)),
            };
          }),
        });
      }
      return { prev };
    },
    onError: (_err, _id, context) => {
      if (context?.prev) {
        queryClient.setQueryData(['comments', id], context.prev);
      }
    },
  });

  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: string) =>
      apiRequest<{ ok: boolean; deletedIds: string[] }>(`/api/comments/${commentId}`, {
        method: 'DELETE',
      }),
    onSuccess: (res) => {
      setCommentToDelete(null);
      const removedCount = res.deletedIds?.length || 1;
      patchPostInCaches(queryClient, id, (p) => ({
        ...p,
        commentsCount: Math.max(0, p.commentsCount - removedCount),
      }));
      void queryClient.invalidateQueries({ queryKey: ['comments', id] });
      showToast('Reply deleted', 'info');
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Failed to delete reply', 'error');
    },
  });

  const { topLevel, repliesMap } = useMemo(() => {
    const all = commentsData?.comments ?? [];
    const parents: CommentItem[] = [];
    const map = new Map<string, CommentItem[]>();

    for (const c of all) {
      if (c.parentComment) {
        const list = map.get(c.parentComment) || [];
        list.push(c);
        map.set(c.parentComment, list);
      } else {
        parents.push(c);
      }
    }
    return { topLevel: parents, repliesMap: map };
  }, [commentsData]);

  const handleTopReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || createCommentMutation.isPending) return;
    createCommentMutation.mutate({ content: replyText.trim() });
  };

  const renderComment = (c: CommentItem, isChild = false) => {
    const isAuthor = Boolean(user && c.author._id === user._id);
    const childReplies = repliesMap.get(c._id) || [];

    return (
      <div
        key={c._id}
        className={
          isChild
            ? 'mt-3 border-l-2 border-zinc-200 pl-3.5 dark:border-zinc-800'
            : 'border-b border-zinc-200 px-4 py-3.5 dark:border-zinc-800'
        }
      >
        <div className="flex gap-2.5">
          <Link to={`/u/${c.author.handle}`} className="shrink-0">
            <Avatar src={c.author.avatarUrl} name={c.author.name} size="sm" />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs">
                <Link
                  to={`/u/${c.author.handle}`}
                  className="inline-flex items-center gap-1 font-semibold text-zinc-950 hover:underline dark:text-zinc-50"
                >
                  {c.author.name}
                  {c.author.verified ? <VerifiedBadge className="h-3.5 w-3.5" /> : null}
                </Link>
                <span className="text-zinc-500">@{c.author.handle}</span>
                <span className="text-zinc-400">·</span>
                <span className="text-zinc-500">{formatRelativeTime(c.createdAt)}</span>
              </div>

              {isAuthor && (
                <button
                  type="button"
                  onClick={() => setCommentToDelete(c)}
                  aria-label="Delete reply"
                  className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <RichText text={c.content} className="mt-1 text-sm text-zinc-900 dark:text-zinc-100" />

            <div className="mt-2 flex items-center gap-4 text-xs text-zinc-500">
              <button
                type="button"
                onClick={() => {
                  if (!user) return navigate('/login');
                  likeCommentMutation.mutate(c._id);
                }}
                className={`inline-flex items-center gap-1 transition ${
                  c.isLiked ? 'font-medium text-rose-600 dark:text-rose-400' : 'hover:text-rose-600'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${c.isLiked ? 'fill-current' : ''}`} />
                <span className="tabular-nums">{c.likesCount}</span>
              </button>

              {!isChild && user && (
                <button
                  type="button"
                  onClick={() => {
                    setReplyingTo(replyingTo?._id === c._id ? null : c);
                    setNestedReplyText('');
                  }}
                  className="inline-flex items-center gap-1 hover:text-brand-600 dark:hover:text-indigo-400"
                >
                  <Reply className="h-3.5 w-3.5" />
                  Reply
                </button>
              )}
            </div>

            {replyingTo?._id === c._id && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!nestedReplyText.trim()) return;
                  createCommentMutation.mutate({
                    content: nestedReplyText.trim(),
                    parentCommentId: c._id,
                  });
                }}
                className="mt-3 flex gap-2"
              >
                <input
                  type="text"
                  autoFocus
                  maxLength={400}
                  value={nestedReplyText}
                  onChange={(e) => setNestedReplyText(e.target.value)}
                  placeholder={`Reply to @${c.author.handle}...`}
                  className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-sm focus:border-brand-600 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900"
                />
                <button
                  type="submit"
                  disabled={!nestedReplyText.trim() || createCommentMutation.isPending}
                  className="rounded-xl bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  Reply
                </button>
              </form>
            )}

            {childReplies.map((child) => renderComment(child, true))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-zinc-200 bg-white/85 px-4 py-3 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/85">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="rounded-full p-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-base font-bold">Post</h1>
      </div>

      {loadingPost ? (
        <PostSkeleton />
      ) : isError || !postData?.post ? (
        <EmptyState
          icon={MessageCircle}
          title="Post not found"
          description="This post may have been deleted or the link is incorrect."
          action={
            <Link
              to="/"
              className="rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Back to Home
            </Link>
          }
        />
      ) : (
        <>
          <PostCard post={postData.post} isDetail />

          {user ? (
            <form
              onSubmit={handleTopReplySubmit}
              className="flex items-start gap-3 border-b border-zinc-200 px-4 py-3.5 dark:border-zinc-800"
            >
              <Avatar src={user.avatarUrl} name={user.name} size="sm" />
              <div className="flex flex-1 gap-2">
                <input
                  type="text"
                  maxLength={400}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a reply..."
                  aria-label="Write a reply"
                  className="flex-1 rounded-full border border-zinc-200 bg-zinc-50 px-4 py-2 text-sm focus:border-brand-600 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:focus:bg-zinc-950"
                />
                <button
                  type="submit"
                  disabled={!replyText.trim() || createCommentMutation.isPending}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  {createCommentMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  Reply
                </button>
              </div>
            </form>
          ) : (
            <div className="border-b border-zinc-200 px-4 py-3 text-center text-xs text-zinc-500 dark:border-zinc-800">
              <Link to="/login" className="font-semibold text-brand-600 hover:underline">
                Sign in
              </Link>{' '}
              to join the conversation.
            </div>
          )}

          {loadingComments ? (
            <PostSkeleton />
          ) : topLevel.length === 0 ? (
            <EmptyState
              icon={MessageCircle}
              title="No replies yet"
              description="Be the first to share your thoughts on this post."
            />
          ) : (
            <div>{topLevel.map((c) => renderComment(c, false))}</div>
          )}
        </>
      )}

      <ModalDialog
        open={Boolean(commentToDelete)}
        onClose={() => setCommentToDelete(null)}
        title="Delete reply?"
        maxWidthClass="max-w-sm"
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Are you sure you want to delete this reply? Any nested responses to it will also be removed.
        </p>
        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={() => setCommentToDelete(null)}
            className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium dark:border-zinc-700"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleteCommentMutation.isPending}
            onClick={() => commentToDelete && deleteCommentMutation.mutate(commentToDelete._id)}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            Delete
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
