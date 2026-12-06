import { useInfiniteQuery } from '@tanstack/react-query';
import { Bookmark, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PostCard } from '../components/post/PostCard';
import { EmptyState } from '../components/ui/EmptyState';
import { FeedSkeleton } from '../components/ui/Skeletons';
import { apiRequest } from '../lib/api';
import type { FeedPage } from '../types';

export function BookmarksPage() {
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ['posts', 'bookmarks'],
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ filter: 'bookmarks', limit: '12' });
      if (pageParam) params.set('cursor', pageParam);
      return apiRequest<FeedPage>(`/api/posts/feed?${params.toString()}`);
    },
    initialPageParam: '' as string,
    getNextPageParam: (lastPage) => lastPage.nextCursor || undefined,
  });

  const posts = data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div>
      <div className="sticky top-0 z-30 border-b border-zinc-200 bg-white/85 px-4 py-3.5 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/85">
        <h1 className="text-lg font-bold">Bookmarks</h1>
        <p className="text-xs text-zinc-500">Posts you saved for later</p>
      </div>

      {isLoading ? (
        <FeedSkeleton count={4} />
      ) : posts.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No bookmarks yet"
          description="Tap the bookmark icon on any post to save it here for quick reference."
          action={
            <Link
              to="/"
              className="rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
            >
              Browse feed
            </Link>
          }
        />
      ) : (
        <>
          {posts.map((post) => (
            <PostCard key={post._id} post={post} />
          ))}
          {hasNextPage && (
            <div className="flex justify-center py-6">
              <button
                type="button"
                onClick={() => void fetchNextPage()}
                disabled={isFetchingNextPage}
                className="inline-flex items-center gap-2 rounded-full border border-zinc-200 px-5 py-2 text-xs font-semibold dark:border-zinc-800"
              >
                {isFetchingNextPage ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Load more
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
