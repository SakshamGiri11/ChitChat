export const PUBLIC_USER_FIELDS = 'name handle bio avatarUrl bannerUrl location website verified followersCount followingCount postsCount createdAt';

export function serializeUser(userDoc, extra = {}) {
  const user = typeof userDoc.toObject === 'function' ? userDoc.toObject() : { ...userDoc };
  delete user.passwordHash;
  delete user.tokenVersion;
  delete user.__v;
  return {
    ...user,
    ...extra,
  };
}

export function serializePost(postDoc, viewerId = null) {
  const post = typeof postDoc.toObject === 'function' ? postDoc.toObject() : postDoc;
  const viewerStr = viewerId ? viewerId.toString() : null;

  const likes = (post.likes || []).map((id) => id.toString());
  const reposts = (post.reposts || []).map((id) => id.toString());
  const bookmarks = (post.bookmarks || []).map((id) => id.toString());

  return {
    _id: post._id,
    author: post.author,
    content: post.content,
    media: post.media || [],
    tags: post.tags || [],
    mentions: post.mentions || [],
    likesCount: post.likesCount ?? likes.length,
    repostsCount: post.repostsCount ?? reposts.length,
    commentsCount: post.commentsCount ?? 0,
    bookmarksCount: post.bookmarksCount ?? bookmarks.length,
    isLiked: viewerStr ? likes.includes(viewerStr) : false,
    isReposted: viewerStr ? reposts.includes(viewerStr) : false,
    isBookmarked: viewerStr ? bookmarks.includes(viewerStr) : false,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

export function serializeComment(commentDoc, viewerId = null) {
  const comment = typeof commentDoc.toObject === 'function' ? commentDoc.toObject() : commentDoc;
  const viewerStr = viewerId ? viewerId.toString() : null;
  const likes = (comment.likes || []).map((id) => id.toString());

  return {
    _id: comment._id,
    post: comment.post,
    author: comment.author,
    parentComment: comment.parentComment || null,
    content: comment.content,
    likesCount: comment.likesCount ?? likes.length,
    repliesCount: comment.repliesCount ?? 0,
    isLiked: viewerStr ? likes.includes(viewerStr) : false,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
  };
}
