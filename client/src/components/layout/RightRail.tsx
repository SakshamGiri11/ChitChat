import { useQuery } from "@tanstack/react-query";
import { Search, Sparkles, TrendingUp } from "lucide-react";
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { apiRequest } from "../../lib/api";
import type { TrendingTag, User } from "../../types";
import { Avatar, VerifiedBadge } from "../ui/Avatar";
import { FollowButton } from "../user/FollowButton";

export function RightRail() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState("");

  const { data: trendingData } = useQuery({
    queryKey: ["trending"],
    queryFn: () => apiRequest<{ tags: TrendingTag[] }>("/api/search/trending"),
    staleTime: 60_000,
  });

  const { data: suggestionsData } = useQuery({
    queryKey: ["suggestions", user?._id || "anon"],
    queryFn: () =>
      apiRequest<{ users: User[] }>("/api/users/suggestions?limit=4"),
    staleTime: 30_000,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchText.trim();
    if (!q) {
      navigate("/explore");
      return;
    }
    navigate(`/explore?q=${encodeURIComponent(q)}`);
  };

  return (
    <aside className="sticky top-0 hidden h-dvh w-80 shrink-0 overflow-y-auto py-4 pl-6 xl:block">
      <form onSubmit={handleSearch} className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input
          type="search"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search ChitChat..."
          aria-label="Search users and posts"
          className="w-full rounded-full border border-zinc-200 bg-zinc-100/80 py-2.5 pl-10 pr-4 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-brand-600 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-950"
        />
      </form>

      <section className="mt-5 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
          <TrendingUp className="h-4 w-4 text-brand-600 dark:text-indigo-400" />
          <h2>Trending topics</h2>
        </div>

        {trendingData?.tags && trendingData.tags.length > 0 ? (
          <ul className="space-y-2.5">
            {trendingData.tags.slice(0, 6).map((item) => (
              <li key={item.tag}>
                <Link
                  to={`/explore?tag=${encodeURIComponent(item.tag)}`}
                  className="group flex items-center justify-between rounded-lg px-2 py-1.5 transition hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
                >
                  <span className="text-sm font-medium text-zinc-800 group-hover:text-brand-600 dark:text-zinc-200 dark:group-hover:text-indigo-400">
                    #{item.tag}
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {item.count} {item.count === 1 ? "post" : "posts"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-zinc-500">No trending tags yet.</p>
        )}
      </section>

      <section className="mt-4 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
          <Sparkles className="h-4 w-4 text-brand-600 dark:text-indigo-400" />
          <h2>Who to follow</h2>
        </div>

        {suggestionsData?.users && suggestionsData.users.length > 0 ? (
          <ul className="space-y-3">
            {suggestionsData.users.map((person) => (
              <li
                key={person._id}
                className="flex items-center justify-between gap-2.5"
              >
                <Link
                  to={`/u/${person.handle}`}
                  className="flex min-w-0 flex-1 items-center gap-2.5 group"
                >
                  <Avatar src={person.avatarUrl} name={person.name} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="truncate text-sm font-semibold text-zinc-900 group-hover:underline dark:text-zinc-100">
                        {person.name}
                      </span>
                      {person.verified ? (
                        <VerifiedBadge className="h-3.5 w-3.5" />
                      ) : null}
                    </div>
                    <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                      @{person.handle}
                    </p>
                  </div>
                </Link>
                <FollowButton
                  handle={person.handle}
                  isFollowing={Boolean(person.isFollowing)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-zinc-500">
            You’re caught up with everyone here!
          </p>
        )}
      </section>

      <p className="mt-4 px-2 text-xs text-zinc-400 dark:text-zinc-600">
        Chit Chat · MERN Social Platform
      </p>
    </aside>
  );
}
