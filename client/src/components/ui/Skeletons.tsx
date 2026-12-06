export function PostSkeleton() {
  return (
    <div className="animate-pulse border-b border-zinc-200 px-4 py-4 dark:border-zinc-800">
      <div className="flex gap-3">
        <div className="h-10 w-10 shrink-0 rounded-full bg-zinc-200 dark:bg-zinc-800" />
        <div className="flex-1 space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="h-3.5 w-28 rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-3 w-20 rounded bg-zinc-200 dark:bg-zinc-800" />
          </div>
          <div className="space-y-1.5">
            <div className="h-3.5 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-3.5 w-4/5 rounded bg-zinc-200 dark:bg-zinc-800" />
          </div>
          <div className="flex gap-8 pt-2">
            <div className="h-4 w-10 rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-4 w-10 rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-4 w-10 rounded bg-zinc-200 dark:bg-zinc-800" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function FeedSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div>
      {Array.from({ length: count }).map((_, idx) => (
        <PostSkeleton key={idx} />
      ))}
    </div>
  );
}

export function ProfileHeaderSkeleton() {
  return (
    <div className="animate-pulse border-b border-zinc-200 dark:border-zinc-800">
      <div className="h-40 w-full bg-zinc-200 dark:bg-zinc-800 sm:h-48" />
      <div className="px-4 pb-5">
        <div className="-mt-12 flex items-end justify-between">
          <div className="h-24 w-24 rounded-full border-4 border-white bg-zinc-300 dark:border-zinc-950 dark:bg-zinc-700" />
          <div className="h-9 w-28 rounded-full bg-zinc-200 dark:bg-zinc-800" />
        </div>
        <div className="mt-3 space-y-2">
          <div className="h-5 w-40 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-3.5 w-24 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-4 w-3/4 rounded bg-zinc-200 dark:bg-zinc-800" />
        </div>
      </div>
    </div>
  );
}
