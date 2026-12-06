import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AtSign,
  Bell,
  CheckCheck,
  Heart,
  MessageCircle,
  Repeat2,
  UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '../components/ui/Avatar';
import { EmptyState } from '../components/ui/EmptyState';
import { FeedSkeleton } from '../components/ui/Skeletons';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import type { NotificationItem } from '../types';

const TYPE_META: Record<
  NotificationItem['type'],
  { label: string; icon: typeof Heart; colorClass: string }
> = {
  like: { label: 'liked your post', icon: Heart, colorClass: 'text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400' },
  comment: { label: 'commented on your post', icon: MessageCircle, colorClass: 'text-brand-600 bg-brand-50 dark:bg-indigo-950/50 dark:text-indigo-400' },
  reply: { label: 'replied to your comment', icon: MessageCircle, colorClass: 'text-brand-600 bg-brand-50 dark:bg-indigo-950/50 dark:text-indigo-400' },
  repost: { label: 'reposted your post', icon: Repeat2, colorClass: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-400' },
  follow: { label: 'started following you', icon: UserPlus, colorClass: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/50 dark:text-cyan-400' },
  mention: { label: 'mentioned you in a post', icon: AtSign, colorClass: 'text-violet-600 bg-violet-50 dark:bg-violet-950/50 dark:text-violet-400' },
};

export function NotificationsPage() {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', filter],
    queryFn: () =>
      apiRequest<{ items: NotificationItem[]; unreadCount: number }>(
        `/api/notifications?filter=${filter}`
      ),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => apiRequest('/api/notifications/read-all', { method: 'PATCH' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
      showToast('All notifications marked as read', 'success');
    },
  });

  const handleOpen = (item: NotificationItem) => {
    if (!item.read) {
      markReadMutation.mutate(item._id);
    }
    if (item.post?._id) {
      navigate(`/post/${item.post._id}`);
    } else if (item.actor?.handle) {
      navigate(`/u/${item.actor.handle}`);
    }
  };

  const items = data?.items ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  return (
    <div>
      <div className="sticky top-0 z-30 border-b border-zinc-200 bg-white/85 px-4 pt-3 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/85">
        <div className="flex items-center justify-between pb-3">
          <h1 className="text-lg font-bold">Notifications</h1>
          {unreadCount > 0 && (
            <button
              type="button"
              disabled={markAllMutation.isPending}
              onClick={() => markAllMutation.mutate()}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
        </div>

        <div className="flex">
          {(['all', 'unread'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              className={`relative flex-1 py-2.5 text-center text-sm font-semibold capitalize ${
                filter === t
                  ? 'text-zinc-950 dark:text-zinc-50'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {t}
              {t === 'unread' && unreadCount > 0 ? ` (${unreadCount})` : ''}
              {filter === t && (
                <span className="absolute bottom-0 left-1/2 h-1 w-12 -translate-x-1/2 rounded-full bg-brand-600" />
              )}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <FeedSkeleton count={5} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === 'unread' ? 'You’re all caught up' : 'No notifications yet'}
          description={
            filter === 'unread'
              ? 'No unread notifications right now.'
              : 'Likes, replies, reposts, mentions, and new followers will appear here.'
          }
        />
      ) : (
        <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {items.map((item) => {
            const meta = TYPE_META[item.type] || TYPE_META.like;
            const Icon = meta.icon;
            return (
              <button
                key={item._id}
                type="button"
                onClick={() => handleOpen(item)}
                className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-zinc-50 dark:hover:bg-zinc-900/50 ${
                  item.read ? '' : 'bg-brand-50/35 dark:bg-indigo-950/15'
                }`}
              >
                <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${meta.colorClass}`}>
                  <Icon className="h-4 w-4" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Avatar src={item.actor.avatarUrl} name={item.actor.name} size="xs" />
                      <p className="text-sm">
                        <span className="font-semibold text-zinc-950 dark:text-zinc-50">
                          {item.actor.name}
                        </span>{' '}
                        <span className="text-zinc-600 dark:text-zinc-400">{meta.label}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-zinc-400">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                      {!item.read && (
                        <span
                          aria-label="Unread"
                          className="h-2 w-2 rounded-full bg-brand-600"
                        />
                      )}
                    </div>
                  </div>

                  {item.previewText && item.type !== 'follow' && (
                    <p className="mt-1.5 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">
                      {item.previewText}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
