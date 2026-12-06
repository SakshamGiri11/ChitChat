export interface User {
  _id: string;
  name: string;
  handle: string;
  email?: string;
  bio: string;
  avatarUrl: string;
  bannerUrl: string;
  location: string;
  website: string;
  verified: boolean;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  createdAt: string;
  isFollowing?: boolean;
  followsYou?: boolean;
  unreadNotificationsCount?: number;
}

export interface MediaItem {
  url: string;
  alt: string;
}

export interface Post {
  _id: string;
  author: User;
  content: string;
  media: MediaItem[];
  tags: string[];
  mentions: string[];
  likesCount: number;
  repostsCount: number;
  commentsCount: number;
  bookmarksCount: number;
  isLiked: boolean;
  isReposted: boolean;
  isBookmarked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CommentItem {
  _id: string;
  post: string;
  author: User;
  parentComment: string | null;
  content: string;
  likesCount: number;
  repliesCount: number;
  isLiked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  _id: string;
  recipient: string;
  actor: User;
  type: 'like' | 'comment' | 'reply' | 'repost' | 'follow' | 'mention';
  post?: {
    _id: string;
    content: string;
    media?: MediaItem[];
    createdAt: string;
  } | null;
  comment?: string | null;
  previewText: string;
  read: boolean;
  createdAt: string;
}

export interface FeedPage {
  items: Post[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface TrendingTag {
  tag: string;
  count: number;
}
