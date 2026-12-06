import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Bookmark,
  Heart,
  MessageCircle,
  Repeat2,
  Share2,
  Trash2,
} from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest, resolveMediaUrl } from '../../lib/api';
import { formatCount, formatFullDate, formatRelativeTime } from '../../lib/format';
import { patchPostInCaches, removePostFromCaches } from '../../lib/postCache';
import type { Post } from '../../types';
import { Avatar, VerifiedBadge } from '../ui/Avatar';
import { ModalDialog } from '../ui/ModalDialog';
import { RichText } from '../ui/RichText';

interface PostCardProps {
  post: Post;
  isDetail?: boolean;
}

export function PostCard({ post, isDetail = false }: PostCardProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; alt: string } | null>(null);

  const isOwner = Boolean(user && post.author?._id === user._id);

  const toggleEngagement = useMutation({
    mutationFn: (action: 'like' | 'repost' | 'bookmark') =>
      apiRequest<Record<string, unknown>>(`/api/posts/${post._id}/${action}`, {
        method: 'POST',
      }),
    onMutate: async (action) => {
      await queryClient.cancelQueries({ queryKey: ['posts'] });
      await queryClient.cancelQueries({ queryKey: ['post', post._id] });

      const snapshot = { ...post };

      patchPostInCaches(queryClient, post._id, (current) => {
        if (action === 'like') {
          const next = !current.isLiked;
          return {
            ...current,
            isLiked: next,
            likesCount: Math.max(0, current.likesCount + (next ? 1 : -1)),
          };
        }
        if (action === 'repost') {
          const next = !current.isReposted;
          return {
            ...current,
            isReposted: next,
            repostsCount: Math.max(0, current.repostsCount + (next ? 1 : -1)),
          };
        }
        const next = !current.isBookmarked;
        return {
          ...current,
          isBookmarked: next,
          bookmarksCount: Math.max(0, current.bookmarksCount + (next ? 1 : -1)),
        };
      });

      return { snapshot };
    },
    onError: (err, _action, context) => {
      if (context?.snapshot) {
        patchPostInCaches(queryClient, post._id, () => context.snapshot);
      }
      showToast(err instanceof Error ? err.message : 'Action failed', 'error');
    },
    onSettled: (_data, _err, action) => {
      if (action === 'bookmark') {
        void queryClient.invalidateQueries({ queryKey: ['posts', 'bookmarks'] });
      }
      if (action === 'like' && user) {
        void queryClient.invalidateQueries({ queryKey: ['user-posts', user.handle, 'likes'] });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiRequest(`/api/posts/${post._id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setConfirmDeleteOpen(false);
      removePostFromCaches(queryClient, post._id);
      if (user) {
        void queryClient.invalidateQueries({ queryKey: ['profile', user.handle] });
      }
      void queryClient.invalidateQueries({ queryKey: ['trending'] });
      showToast('Post deleted', 'info');
      if (isDetail) {
        navigate('/');
      }
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Could not delete post', 'error');
    },
  });

  const handleAction = (e: React.MouseEvent, action: 'like' | 'repost' | 'bookmark') => {
    e.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    toggleEngagement.mutate(action);
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/post/${post._id}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Post link copied to clipboard', 'success');
    } catch {
      showToast('Link: ' + url, 'info');
    }
  };

  const author = post.author;

  return (
    <>
      <article
        onClick={() => {
          if (!isDetail) navigate(`/post/${post._id}`);
        }}
        className={`border-b border-zinc-200 px-4 py-4 transition dark:border-zinc-800 ${
          isDetail
            ? ''
            : 'cursor-pointer hover:bg-zinc-100/60 dark:hover:bg-zinc-900/50'
        }`}
      >
        <div className="flex gap-3">
          <Link
            to={`/u/${author.handle}`}
            onClick={(e) => e.stopPropagation()}
            className="shrink-0 self-start"
          >
            <Avatar src={author.avatarUrl} name={author.name} size="md" />
          </Link>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm">
                <Link
                  to={`/u/${author.handle}`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 truncate font-semibold text-zinc-950 hover:underline dark:text-zinc-50"
                >
                  <span className="truncate">{author.name}</span>
                  {author.verified ? <VerifiedBadge className="h-3.5 w-3.5" /> : null}
                </Link>
                <Link
                  to={`/u/${author.handle}`}
                  onClick={(e) => e.stopPropagation()}
                  className="truncate text-zinc-500 dark:text-zinc-400"
                >
                  @{author.handle}
                </Link>
                <span className="text-zinc-400 dark:text-zinc-600">·</span>
                <time
                  dateTime={post.createdAt}
                  title={formatFullDate(post.createdAt)}
                  className="text-xs text-zinc-500 dark:text-zinc-400"
                >
                  {formatRelativeTime(post.createdAt)}
                </time>
              </div>

              {isOwner && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setConfirmDeleteOpen(true);
                  }}
                  aria-label="Delete post"
                  title="Delete post"
                  className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>

            {post.content ? (
              <RichText
                text={post.content}
                className={`mt-1 text-zinc-900 dark:text-zinc-100 ${
                  isDetail ? 'text-[16px]' : 'text-[15px]'
                }`}
              />
            ) : null}

            {post.media && post.media.length > 0 && (
              <div
                className={`mt-3 grid gap-2 ${
                  post.media.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                }`}
              >
                {post.media.map((item, idx) => {
                  const src = resolveMediaUrl(item.url);
                  return (
                    <button
                      key={`${item.url}-${idx}`}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setLightboxImage({ url: src, alt: item.alt || 'Post media' });
                      }}
                      className={`group relative overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 text-left dark:border-zinc-800 dark:bg-zinc-900 ${
                        post.media.length === 1 ? 'aspect-[16/10]' : 'aspect-square'
                      }`}
                    >
                      <img
                        src={src}
                        alt={item.alt || 'Post attachment'}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                      />
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-3 flex items-center justify-between max-w-md text-xs text-zinc-500 dark:text-zinc-400">
              <Link
                to={`/post/${post._id}`}
                onClick={(e) => e.stopPropagation()}
                aria-label={`Replies (${post.commentsCount})`}
                className="group inline-flex items-center gap-1.5 rounded-full py-1 pr-2 transition hover:text-brand-600 dark:hover:text-indigo-400"
              >
                <span className="rounded-full p-1.5 transition group-hover:bg-brand-50 dark:group-hover:bg-indigo-950/60">
                  <MessageCircle className="h-4 w-4" />
                </span>
                <span className="tabular-nums">{formatCount(post.commentsCount)}</span>
              </Link>

              <button
                type="button"
                onClick={(e) => handleAction(e, 'repost')}
                aria-label={`Repost (${post.repostsCount})`}
                aria-pressed={post.isReposted}
                className={`group inline-flex items-center gap-1.5 rounded-full py-1 pr-2 transition ${
                  post.isReposted
                    ? 'font-medium text-emerald-600 dark:text-emerald-400'
                    : 'hover:text-emerald-600 dark:hover:text-emerald-400'
                }`}
              >
                <span className="rounded-full p-1.5 transition group-hover:bg-emerald-50 dark:group-hover:bg-emerald-950/50">
                  <Repeat2 className="h-4 w-4" />
                </span>
                <span className="tabular-nums">{formatCount(post.repostsCount)}</span>
              </button>

              <button
                type="button"
                onClick={(e) => handleAction(e, 'like')}
                aria-label={`Like (${post.likesCount})`}
                aria-pressed={post.isLiked}
                className={`group inline-flex items-center gap-1.5 rounded-full py-1 pr-2 transition ${
                  post.isLiked
                    ? 'font-medium text-rose-600 dark:text-rose-400'
                    : 'hover:text-rose-600 dark:hover:text-rose-400'
                }`}
              >
                <span className="rounded-full p-1.5 transition group-hover:bg-rose-50 dark:group-hover:bg-rose-950/50">
                  <Heart className={`h-4 w-4 ${post.isLiked ? 'fill-current' : ''}`} />
                </span>
                <span className="tabular-nums">{formatCount(post.likesCount)}</span>
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={(e) => handleAction(e, 'bookmark')}
                  aria-label="Bookmark post"
                  aria-pressed={post.isBookmarked}
                  className={`rounded-full p-1.5 transition ${
                    post.isBookmarked
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/50 dark:hover:text-amber-400'
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${post.isBookmarked ? 'fill-current' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share post link"
                  className="rounded-full p-1.5 transition hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  <Share2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>

      <ModalDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title="Delete post?"
        maxWidthClass="max-w-sm"
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          This will permanently remove your post and its replies. This action cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={() => setConfirmDeleteOpen(false)}
            className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate()}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
          >
            {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </ModalDialog>

      <ModalDialog
        open={Boolean(lightboxImage)}
        onClose={() => setLightboxImage(null)}
        title={lightboxImage?.alt || 'Image preview'}
        maxWidthClass="max-w-3xl"
      >
        {lightboxImage ? (
          <img
            src={lightboxImage.url}
            alt={lightboxImage.alt}
            className="max-h-[75dvh] w-full rounded-xl object-contain"
          />
        ) : null}
      </ModalDialog>
    </>
  );
}
