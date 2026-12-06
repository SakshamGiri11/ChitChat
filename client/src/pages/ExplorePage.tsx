import { useQuery } from "@tanstack/react-query";
import { Hash, Search, TrendingUp, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PostCard } from "../components/post/PostCard";
import { Avatar, VerifiedBadge } from "../components/ui/Avatar";
import { EmptyState } from "../components/ui/EmptyState";
import { FeedSkeleton } from "../components/ui/Skeletons";
import { FollowButton } from "../components/user/FollowButton";
import { apiRequest } from "../lib/api";
import type { FeedPage, Post, TrendingTag, User } from "../types";

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const activeTag = searchParams.get("tag") || "";

  const [inputValue, setInputValue] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [tab, setTab] = useState<"all" | "users" | "posts">("all");

  useEffect(() => {
    setInputValue(initialQuery);
    setDebouncedQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(inputValue.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [inputValue]);

  const { data: trendingData } = useQuery({
    queryKey: ["trending"],
    queryFn: () => apiRequest<{ tags: TrendingTag[] }>("/api/search/trending"),
  });

  const { data: searchData, isLoading: isSearching } = useQuery({
    queryKey: ["search", debouncedQuery, tab],
    queryFn: () =>
      apiRequest<{ users: User[]; posts: Post[] }>(
        `/api/search?q=${encodeURIComponent(debouncedQuery)}&type=${tab}`,
      ),
    enabled: debouncedQuery.length > 0 && !activeTag,
  });

  const { data: tagFeedData, isLoading: isLoadingTag } = useQuery({
    queryKey: ["tag-feed", activeTag],
    queryFn: () =>
      apiRequest<FeedPage>(
        `/api/posts/feed?filter=explore&tag=${encodeURIComponent(activeTag)}&limit=25`,
      ),
    enabled: Boolean(activeTag),
  });

  const clearTag = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("tag");
    setSearchParams(next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (inputValue.trim()) next.set("q", inputValue.trim());
    setSearchParams(next);
  };

  return (
    <div>
      <div className="sticky top-0 z-30 border-b border-zinc-200 bg-white/85 px-4 py-3 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/85">
        <form onSubmit={handleSubmit} className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              if (activeTag) clearTag();
            }}
            placeholder="Search people, @handles, posts, or #topics..."
            aria-label="Search ChitChat"
            className="w-full rounded-full border border-zinc-200 bg-zinc-100 py-2.5 pl-10 pr-4 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-brand-600 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-950"
          />
        </form>

        {activeTag ? (
          <div className="mt-2.5 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Hash className="h-3.5 w-3.5" />
              {activeTag}
              <button
                type="button"
                onClick={clearTag}
                aria-label="Clear tag filter"
                className="ml-1 rounded-full p-0.5 hover:bg-brand-100 dark:hover:bg-indigo-900"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          </div>
        ) : debouncedQuery ? (
          <div className="mt-2.5 flex gap-2">
            {(["all", "users", "posts"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold capitalize transition ${
                  tab === t
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-400"
                }`}
              >
                {t === "users" ? "People" : t}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {activeTag ? (
        isLoadingTag ? (
          <FeedSkeleton count={4} />
        ) : tagFeedData?.items.length ? (
          tagFeedData.items.map((post) => (
            <PostCard key={post._id} post={post} />
          ))
        ) : (
          <EmptyState
            icon={Hash}
            title={`No posts tagged #${activeTag}`}
            description="Try exploring another topic or searching by keyword."
          />
        )
      ) : debouncedQuery ? (
        isSearching ? (
          <FeedSkeleton count={4} />
        ) : !searchData?.users.length && !searchData?.posts.length ? (
          <EmptyState
            icon={Search}
            title={`No results for "${debouncedQuery}"`}
            description="Try a different keyword, name, or @handle."
          />
        ) : (
          <div>
            {searchData.users.length > 0 && (
              <section className="border-b border-zinc-200 dark:border-zinc-800">
                <h2 className="px-4 pt-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  People
                </h2>
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                  {searchData.users.map((person) => (
                    <div
                      key={person._id}
                      className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-zinc-50 dark:hover:bg-zinc-900/40"
                    >
                      <Link
                        to={`/u/${person.handle}`}
                        className="flex min-w-0 flex-1 items-center gap-3"
                      >
                        <Avatar
                          src={person.avatarUrl}
                          name={person.name}
                          size="md"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="truncate text-sm font-semibold">
                              {person.name}
                            </span>
                            {person.verified ? (
                              <VerifiedBadge className="h-3.5 w-3.5" />
                            ) : null}
                          </div>
                          <p className="truncate text-xs text-zinc-500">
                            @{person.handle}
                          </p>
                          {person.bio && (
                            <p className="mt-0.5 truncate text-xs text-zinc-600 dark:text-zinc-400">
                              {person.bio}
                            </p>
                          )}
                        </div>
                      </Link>
                      <FollowButton
                        handle={person.handle}
                        isFollowing={Boolean(person.isFollowing)}
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {searchData.posts.length > 0 && (
              <section>
                <h2 className="px-4 pt-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Posts
                </h2>
                {searchData.posts.map((post) => (
                  <PostCard key={post._id} post={post} />
                ))}
              </section>
            )}
          </div>
        )
      ) : (
        <div className="p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold">
            <TrendingUp className="h-4 w-4 text-brand-600 dark:text-indigo-400" />
            <h1>Trending hashtags</h1>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {trendingData?.tags.map((item) => (
              <button
                key={item.tag}
                type="button"
                onClick={() => setSearchParams({ tag: item.tag })}
                className="flex items-center justify-between rounded-xl border border-zinc-200 p-3.5 text-left transition hover:border-brand-500 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
              >
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    #{item.tag}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {item.count} {item.count === 1 ? "post" : "posts"}
                  </p>
                </div>
                <Hash className="h-4 w-4 text-zinc-400" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
