import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { Comment } from '../models/Comment.js';
import { Notification } from '../models/Notification.js';
import { Post } from '../models/Post.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.post(
  '/:id/like',
  requireAuth,
  asyncHandler(async (req, res) => {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      throw new AppError(404, 'Comment not found', 'COMMENT_NOT_FOUND');
    }

    const userId = req.user._id;
    const alreadyLiked = comment.likes.some((id) => id.toString() === userId.toString());

    const updated = await Comment.findByIdAndUpdate(
      comment._id,
      alreadyLiked ? { $pull: { likes: userId } } : { $addToSet: { likes: userId } },
      { new: true }
    );
    updated.likesCount = updated.likes.length;
    await updated.save();

    res.json({
      isLiked: !alreadyLiked,
      likesCount: updated.likesCount,
    });
  })
);

router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      throw new AppError(404, 'Comment not found', 'COMMENT_NOT_FOUND');
    }

    if (comment.author.toString() !== req.user._id.toString()) {
      throw new AppError(403, 'You can only delete your own comments', 'FORBIDDEN');
    }

    const childReplies = await Comment.find({ parentComment: comment._id }).select('_id').lean();
    const deletedIds = [comment._id, ...childReplies.map((c) => c._id)];

    await Promise.all([
      Comment.deleteMany({ _id: { $in: deletedIds } }),
      Notification.deleteMany({ comment: { $in: deletedIds } }),
      Post.updateOne(
        { _id: comment.post },
        { $inc: { commentsCount: -deletedIds.length } }
      ),
      comment.parentComment
        ? Comment.updateOne(
            { _id: comment.parentComment, repliesCount: { $gt: 0 } },
            { $inc: { repliesCount: -1 } }
          )
        : Promise.resolve(),
    ]);

    // Clamp commentsCount to >= 0 just in case
    await Post.updateOne(
      { _id: comment.post, commentsCount: { $lt: 0 } },
      { $set: { commentsCount: 0 } }
    );

    res.json({ ok: true, deletedIds });
  })
);

export default router;
