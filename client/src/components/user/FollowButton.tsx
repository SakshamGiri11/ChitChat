import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import type { User } from '../../types';

interface FollowButtonProps {
  handle: string;
  isFollowing: boolean;
  size?: 'sm' | 'md';
  onStatusChange?: (next: boolean) => void;
}

export function FollowButton({
  handle,
  isFollowing: initialIsFollowing,
  size = 'sm',
  onStatusChange,
}: FollowButtonProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [hovering, setHovering] = useState(false);

  const mutation = useMutation({
    mutationFn: () =>
      apiRequest<{ isFollowing: boolean; followersCount: number }>(`/api/users/${handle}/follow`, {
        method: 'POST',
      }),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['profile', handle] });
      await queryClient.cancelQueries({ queryKey: ['suggestions'] });

      const prevProfile = queryClient.getQueryData<{ user: User }>(['profile', handle]);
      const prevSuggestions = queryClient.getQueryData<{ users: User[] }>(['suggestions']);

      const nextFollowing = !initialIsFollowing;

      if (prevProfile?.user) {
        queryClient.setQueryData(['profile', handle], {
          user: {
            ...prevProfile.user,
            isFollowing: nextFollowing,
            followersCount: Math.max(
              0,
              prevProfile.user.followersCount + (nextFollowing ? 1 : -1)
            ),
          },
        });
      }

      if (prevSuggestions?.users) {
        queryClient.setQueryData(['suggestions'], {
          users: prevSuggestions.users.map((u) =>
            u.handle === handle ? { ...u, isFollowing: nextFollowing } : u
          ),
        });
      }

      onStatusChange?.(nextFollowing);

      return { prevProfile, prevSuggestions };
    },
    onError: (err, _vars, context) => {
      if (context?.prevProfile) {
        queryClient.setQueryData(['profile', handle], context.prevProfile);
      }
      if (context?.prevSuggestions) {
        queryClient.setQueryData(['suggestions'], context.prevSuggestions);
      }
      onStatusChange?.(initialIsFollowing);
      showToast(err instanceof Error ? err.message : 'Could not update follow status', 'error');
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['profile', handle] });
      void queryClient.invalidateQueries({ queryKey: ['suggestions'] });
      void queryClient.invalidateQueries({ queryKey: ['posts', 'following'] });
      void queryClient.invalidateQueries({ queryKey: ['search'] });
    },
  });

  if (user?.handle === handle) return null;

  const sizeClass =
    size === 'md' ? 'px-4 py-2 text-sm font-semibold' : 'px-3.5 py-1.5 text-xs font-semibold';

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    mutation.mutate();
  };

  if (initialIsFollowing) {
    return (
      <button
        type="button"
        onClick={handleClick}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        disabled={mutation.isPending}
        className={`rounded-full border transition ${sizeClass} ${
          hovering
            ? 'border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400'
            : 'border-zinc-300 bg-white text-zinc-900 hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100'
        }`}
      >
        {hovering ? 'Unfollow' : 'Following'}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={mutation.isPending}
      className={`rounded-full bg-zinc-950 text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 ${sizeClass}`}
    >
      Follow
    </button>
  );
}
