import { Notification } from '../models/Notification.js';

export async function createNotification({
  recipientId,
  actorId,
  type,
  postId = null,
  commentId = null,
  previewText = '',
}) {
  if (!recipientId || !actorId || recipientId.toString() === actorId.toString()) {
    return null;
  }

  const snippet = previewText.slice(0, 130);

  if (type === 'like' || type === 'repost' || type === 'follow') {
    return Notification.findOneAndUpdate(
      {
        recipient: recipientId,
        actor: actorId,
        type,
        post: postId,
      },
      {
        $set: {
          read: false,
          previewText: snippet,
          updatedAt: new Date(),
        },
        $setOnInsert: {
          recipient: recipientId,
          actor: actorId,
          type,
          post: postId,
          comment: commentId,
        },
      },
      { upsert: true, new: true }
    );
  }

  return Notification.create({
    recipient: recipientId,
    actor: actorId,
    type,
    post: postId,
    comment: commentId,
    previewText: snippet,
  });
}

export async function removeNotification({ recipientId, actorId, type, postId = null }) {
  if (!recipientId || !actorId) return;
  await Notification.deleteMany({
    recipient: recipientId,
    actor: actorId,
    type,
    post: postId,
  });
}
