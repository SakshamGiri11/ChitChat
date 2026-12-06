import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  Heart,
  Image as ImageIcon,
  Link as LinkIcon,
  Loader2,
  MapPin,
  MessageSquare,
  UserX,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PostCard } from "../components/post/PostCard";
import { Avatar, VerifiedBadge } from "../components/ui/Avatar";
import { EmptyState } from "../components/ui/EmptyState";
import { ModalDialog } from "../components/ui/ModalDialog";
import {
  FeedSkeleton,
  ProfileHeaderSkeleton,
} from "../components/ui/Skeletons";
import { EditProfileModal } from "../components/user/EditProfileModal";
import { FollowButton } from "../components/user/FollowButton";
import { useAuth } from "../context/AuthContext";
import { apiRequest, resolveMediaUrl } from "../lib/api";
import { formatCount, formatJoinDate } from "../lib/format";
import type { FeedPage, User } from "../types";

export function ProfilePage() {
  const { handle = "" } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();

  const [tab, setTab] = useState<"posts" | "media" | "likes">("posts");
  const [editOpen, setEditOpen] = useState(false);
  const [connectionsModal, setConnectionsModal] = useState<
    "followers" | "following" | null
  >(null);

  const normalizedHandle = handle.toLowerCase().replace(/^@/, "");

  const {
    data: profileData,
    isLoading: loadingProfile,
    isError,
  } = useQuery({
    queryKey: ["profile", normalizedHandle],
    queryFn: () => apiRequest<{ user: User }>(`/api/users/${normalizedHandle}`),
    enabled: Boolean(normalizedHandle),
  });

  const {
    data: postsData,
    isLoading: loadingPosts,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["user-posts", normalizedHandle, tab],
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ tab, limit: "10" });
      if (pageParam) params.set("cursor", pageParam);
      return apiRequest<FeedPage>(
        `/api/users/${normalizedHandle}/posts?${params.toString()}`,
      );
    },
    initialPageParam: "" as string,
    getNextPageParam: (lastPage) => lastPage.nextCursor || undefined,
    enabled: Boolean(profileData?.user),
  });

  const { data: connectionsData, isLoading: loadingConnections } = useQuery({
    queryKey: ["connections", normalizedHandle, connectionsModal],
    queryFn: () =>
      apiRequest<{ users: User[] }>(
        `/api/users/${normalizedHandle}/${connectionsModal}`,
      ),
    enabled: Boolean(connectionsModal && normalizedHandle),
  });

  const profile = profileData?.user;
  const isOwnProfile = Boolean(
    currentUser && profile && currentUser._id === profile._id,
  );
  const posts = postsData?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div>
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-zinc-200 bg-white/85 px-4 py-2.5 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/85">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="rounded-full p-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-base font-bold leading-tight">
            {profile ? profile.name : `@${normalizedHandle}`}
          </h1>
          {profile && (
            <p className="text-xs text-zinc-500">
              {formatCount(profile.postsCount)}{" "}
              {profile.postsCount === 1 ? "post" : "posts"}
            </p>
          )}
        </div>
      </div>

      {loadingProfile ? (
        <ProfileHeaderSkeleton />
      ) : isError || !profile ? (
        <EmptyState
          icon={UserX}
          title="Account not found"
          description={`We couldn’t find anyone with the handle @${normalizedHandle}.`}
          action={
            <Link
              to="/explore"
              className="rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Explore ChitChat
            </Link>
          }
        />
      ) : (
        <>
          <div>
            <div className="h-40 w-full overflow-hidden bg-gradient-to-r from-brand-600 via-indigo-500 to-cyan-500 sm:h-48">
              {profile.bannerUrl ? (
                <img
                  src={resolveMediaUrl(profile.bannerUrl)}
                  alt={`${profile.name}'s banner`}
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>

            <div className="px-4 pb-4">
              <div className="-mt-12 flex items-end justify-between sm:-mt-14">
                <Avatar
                  src={profile.avatarUrl}
                  name={profile.name}
                  size="xl"
                  className="border-4 border-white dark:border-zinc-950"
                />

                <div className="pb-1">
                  {isOwnProfile ? (
                    <button
                      type="button"
                      onClick={() => setEditOpen(true)}
                      className="rounded-full border border-zinc-300 bg-white px-4 py-1.5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                    >
                      Edit profile
                    </button>
                  ) : (
                    <FollowButton
                      handle={profile.handle}
                      isFollowing={Boolean(profile.isFollowing)}
                      size="md"
                    />
                  )}
                </div>
              </div>

              <div className="mt-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2 className="text-xl font-extrabold tracking-tight">
                    {profile.name}
                  </h2>
                  {profile.verified ? (
                    <VerifiedBadge className="h-5 w-5" />
                  ) : null}
                  {profile.followsYou && (
                    <span className="ml-1 rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                      Follows you
                    </span>
                  )}
                </div>
                <p className="text-sm text-zinc-500">@{profile.handle}</p>

                {profile.bio && (
                  <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                    {profile.bio}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {profile.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {profile.location}
                    </span>
                  )}
                  {profile.website && (
                    <a
                      href={profile.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-brand-600 hover:underline dark:text-indigo-400"
                    >
                      <LinkIcon className="h-3.5 w-3.5" />
                      {profile.website.replace(/^https?:\/\//, "")}
                    </a>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Joined {formatJoinDate(profile.createdAt)}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-4 text-sm">
                  <button
                    type="button"
                    onClick={() => setConnectionsModal("following")}
                    className="hover:underline"
                  >
                    <span className="font-bold text-zinc-950 dark:text-zinc-50">
                      {formatCount(profile.followingCount)}
                    </span>{" "}
                    <span className="text-zinc-500">Following</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConnectionsModal("followers")}
                    className="hover:underline"
                  >
                    <span className="font-bold text-zinc-950 dark:text-zinc-50">
                      {formatCount(profile.followersCount)}
                    </span>{" "}
                    <span className="text-zinc-500">Followers</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Profile Tabs */}
            <div className="flex border-y border-zinc-200 dark:border-zinc-800">
              {(
                [
                  { id: "posts", label: "Posts" },
                  { id: "media", label: "Media" },
                  { id: "likes", label: "Likes" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`relative flex-1 py-3 text-center text-sm font-semibold transition hover:bg-zinc-50 dark:hover:bg-zinc-900/50 ${
                    tab === t.id
                      ? "text-zinc-950 dark:text-zinc-50"
                      : "text-zinc-500 dark:text-zinc-400"
                  }`}
                >
                  {t.label}
                  {tab === t.id && (
                    <span className="absolute bottom-0 left-1/2 h-1 w-12 -translate-x-1/2 rounded-full bg-brand-600" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {loadingPosts ? (
            <FeedSkeleton count={4} />
          ) : posts.length === 0 ? (
            <EmptyState
              icon={
                tab === "media"
                  ? ImageIcon
                  : tab === "likes"
                    ? Heart
                    : MessageSquare
              }
              title={`No ${tab} yet`}
              description={
                tab === "media"
                  ? `@${profile.handle} hasn’t shared any photos yet.`
                  : tab === "likes"
                    ? `@${profile.handle} hasn’t liked any posts yet.`
                    : `@${profile.handle} hasn’t posted yet.`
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
                    {isFetchingNextPage ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : null}
                    Load more
                  </button>
                </div>
              )}
            </>
          )}

          {isOwnProfile && (
            <EditProfileModal
              open={editOpen}
              onClose={() => setEditOpen(false)}
              profile={profile}
            />
          )}

          <ModalDialog
            open={Boolean(connectionsModal)}
            onClose={() => setConnectionsModal(null)}
            title={connectionsModal === "followers" ? "Followers" : "Following"}
            maxWidthClass="max-w-md"
          >
            {loadingConnections ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-zinc-400" />
              </div>
            ) : !connectionsData?.users.length ? (
              <p className="py-6 text-center text-sm text-zinc-500">
                No {connectionsModal} yet.
              </p>
            ) : (
              <ul className="max-h-96 divide-y divide-zinc-100 overflow-y-auto dark:divide-zinc-800">
                {connectionsData.users.map((person) => (
                  <li
                    key={person._id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <Link
                      to={`/u/${person.handle}`}
                      onClick={() => setConnectionsModal(null)}
                      className="flex min-w-0 flex-1 items-center gap-2.5"
                    >
                      <Avatar
                        src={person.avatarUrl}
                        name={person.name}
                        size="sm"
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
                      </div>
                    </Link>
                    <FollowButton
                      handle={person.handle}
                      isFollowing={Boolean(person.isFollowing)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </ModalDialog>
        </>
      )}
    </div>
  );
}
