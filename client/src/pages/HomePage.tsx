import { useInfiniteQuery } from "@tanstack/react-query";
import { Compass, Flame, Loader2, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PostCard } from "../components/post/PostCard";
import { PostComposer } from "../components/post/PostComposer";
import { EmptyState } from "../components/ui/EmptyState";
import { FeedSkeleton } from "../components/ui/Skeletons";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";
import type { FeedPage } from "../types";

export function HomePage() {
  const { user } = useAuth();
  const [feedTab, setFeedTab] = useState<"explore" | "following">("explore");
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const effectiveTab = user ? feedTab : "explore";

  const {
    data,
    isLoading,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: ["posts", effectiveTab, user?._id || "anon"],
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ filter: effectiveTab, limit: "10" });
      if (pageParam) params.set("cursor", pageParam);
      return apiRequest<FeedPage>(`/api/posts/feed?${params.toString()}`);
    },
    initialPageParam: "" as string,
    getNextPageParam: (lastPage) => lastPage.nextCursor || undefined,
  });

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void fetchNextPage();
        }
      },
      { rootMargin: "240px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const posts = data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div>
      <div className="sticky top-0 z-30 border-b border-zinc-200 bg-white/85 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/85">
        <div className="flex">
          <button
            type="button"
            onClick={() => setFeedTab("explore")}
            className={`relative flex-1 py-3.5 text-center text-sm font-semibold transition hover:bg-zinc-100/70 dark:hover:bg-zinc-900/60 ${
              effectiveTab === "explore"
                ? "text-zinc-950 dark:text-zinc-50"
                : "text-zinc-500 dark:text-zinc-400"
            }`}
          >
            For You
            {effectiveTab === "explore" && (
              <span className="absolute bottom-0 left-1/2 h-1 w-14 -translate-x-1/2 rounded-full bg-brand-600" />
            )}
          </button>

          {user && (
            <button
              type="button"
              onClick={() => setFeedTab("following")}
              className={`relative flex-1 py-3.5 text-center text-sm font-semibold transition hover:bg-zinc-100/70 dark:hover:bg-zinc-900/60 ${
                effectiveTab === "following"
                  ? "text-zinc-950 dark:text-zinc-50"
                  : "text-zinc-500 dark:text-zinc-400"
              }`}
            >
              Following
              {effectiveTab === "following" && (
                <span className="absolute bottom-0 left-1/2 h-1 w-14 -translate-x-1/2 rounded-full bg-brand-600" />
              )}
            </button>
          )}
        </div>
      </div>

      {user ? (
        <PostComposer />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-brand-50/50 px-4 py-3.5 dark:border-zinc-800 dark:bg-indigo-950/20">
          <div>
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Join the conversation on ChitChat
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Sign in with one click using a demo account to post, reply, and
              follow creators.
            </p>
          </div>
          <Link
            to="/login"
            className="rounded-full bg-brand-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700"
          >
            Sign in / Demo
          </Link>
        </div>
      )}

      {isLoading ? (
        <FeedSkeleton count={5} />
      ) : isError ? (
        <EmptyState
          icon={Flame}
          title="Could not load feed"
          description={
            error instanceof Error ? error.message : "Something went wrong"
          }
          action={
            <button
              type="button"
              onClick={() => void refetch()}
              className="rounded-full bg-zinc-900 px-4 py-2 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
            >
              Try again
            </button>
          }
        />
      ) : posts.length === 0 ? (
        <EmptyState
          icon={effectiveTab === "following" ? Users : Compass}
          title={
            effectiveTab === "following"
              ? "Your Following feed is quiet"
              : "No posts yet"
          }
          description={
            effectiveTab === "following"
              ? "Follow more people in Explore to see their posts and reposts here."
              : "Be the first to share an update with the community."
          }
          action={
            effectiveTab === "following" ? (
              <Link
                to="/explore"
                className="rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
              >
                Explore creators
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          {posts.map((post) => (
            <PostCard key={post._id} post={post} />
          ))}

          <div ref={sentinelRef} className="flex justify-center py-6">
            {hasNextPage ? (
              <button
                type="button"
                onClick={() => void fetchNextPage()}
                disabled={isFetchingNextPage}
                className="inline-flex items-center gap-2 rounded-full border border-zinc-200 px-5 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
              >
                {isFetchingNextPage ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Loading more...
                  </>
                ) : (
                  "Load more posts"
                )}
              </button>
            ) : (
              <p className="text-xs text-zinc-400 dark:text-zinc-600">
                You’ve reached the end
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
