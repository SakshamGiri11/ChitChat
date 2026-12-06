import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { FeedPage, Post } from "../types";

export function patchPostInCaches(
  queryClient: QueryClient,
  postId: string,
  updater: (post: Post) => Post,
) {
  // Update single post detail cache
  queryClient.setQueryData<{ post: Post }>(["post", postId], (old) => {
    if (!old?.post) return old;
    return { post: updater(old.post) };
  });

  // Update all infinite feed/profile post lists
  queryClient.setQueriesData<InfiniteData<FeedPage>>(
    {
      predicate: (q) =>
        q.queryKey[0] === "posts" || q.queryKey[0] === "user-posts",
    },
    (old) => {
      if (!old?.pages) return old;
      return {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          items: page.items.map((item) =>
            item._id === postId ? updater(item) : item,
          ),
        })),
      };
    },
  );

  // Update search results cache
  queryClient.setQueriesData<{ users: unknown[]; posts: Post[] }>(
    { predicate: (q) => q.queryKey[0] === "search" },
    (old) => {
      if (!old?.posts) return old;
      return {
        ...old,
        posts: old.posts.map((item) =>
          item._id === postId ? updater(item) : item,
        ),
      };
    },
  );
}

export function removePostFromCaches(queryClient: QueryClient, postId: string) {
  queryClient.removeQueries({ queryKey: ["post", postId] });

  queryClient.setQueriesData<InfiniteData<FeedPage>>(
    {
      predicate: (q) =>
        q.queryKey[0] === "posts" || q.queryKey[0] === "user-posts",
    },
    (old) => {
      if (!old?.pages) return old;
      return {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          items: page.items.filter((item) => item._id !== postId),
        })),
      };
    },
  );
}
