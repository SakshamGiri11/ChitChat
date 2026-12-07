import express from "express";
import { z } from "zod";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { uploadImage } from "../middleware/upload.js";
import { Comment } from "../models/Comment.js";
import { Follow } from "../models/Follow.js";
import { Notification } from "../models/Notification.js";
import { Post } from "../models/Post.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  createNotification,
  removeNotification,
} from "../utils/notifications.js";
import {
  PUBLIC_USER_FIELDS,
  serializeComment,
  serializePost,
} from "../utils/serializers.js";
import { extractTagsAndMentions } from "../utils/textParser.js";

const router = express.Router();

const createPostSchema = z.object({
  content: z
    .string()
    .trim()
    .max(500, "Post cannot exceed 500 characters")
    .optional()
    .default(""),
  imageUrl: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine(
      (val) => {
        if (!val) return true;
        if (val.startsWith("/uploads/")) return true;
        try {
          const parsed = new URL(val);
          return parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          return false;
        }
      },
      { message: "Image URL must be a valid http(s) URL" },
    ),
  imageAlt: z
    .string()
    .trim()
    .max(200, "Alt text cannot exceed 200 characters")
    .optional()
    .default(""),
});

const createCommentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Reply cannot be empty")
    .max(400, "Reply cannot exceed 400 characters"),
  parentCommentId: z.string().trim().optional().nullable(),
});

router.get(
  "/feed",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const filter = req.query.filter || "explore";
    const tag = req.query.tag
      ? String(req.query.tag).toLowerCase().replace(/^#/, "")
      : "";
    const limit = Math.min(Math.max(Number(req.query.limit) || 12, 1), 30);
    const cursor = req.query.cursor ? new Date(req.query.cursor) : null;

    const query = {};

    if (filter === "following") {
      if (!req.user) {
        throw new AppError(
          401,
          "Sign in to view your Following feed",
          "UNAUTHORIZED",
        );
      }
      const follows = await Follow.find({ follower: req.user._id })
        .select("following")
        .lean();
      const authorIds = [req.user._id, ...follows.map((f) => f.following)];
      query.$or = [
        { author: { $in: authorIds } },
        { reposts: { $in: authorIds } },
      ];
    } else if (filter === "bookmarks") {
      if (!req.user) {
        throw new AppError(
          401,
          "Sign in to view your Bookmarks",
          "UNAUTHORIZED",
        );
      }
      query.bookmarks = req.user._id;
    }

    if (tag) {
      query.tags = tag;
    }

    if (cursor && !Number.isNaN(cursor.getTime())) {
      query.createdAt = { $lt: cursor };
    }

    const docs = await Post.find(query)
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1)
      .populate("author", PUBLIC_USER_FIELDS)
      .lean();

    const hasMore = docs.length > limit;
    const sliced = hasMore ? docs.slice(0, limit) : docs;
    const nextCursor = hasMore
      ? sliced[sliced.length - 1].createdAt.toISOString()
      : null;

    res.json({
      items: sliced.map((p) => serializePost(p, req.user?._id)),
      nextCursor,
      hasMore,
    });
  }),
);

router.post(
  "/",
  requireAuth,
  uploadImage.array("images", 4),
  asyncHandler(async (req, res) => {
    const parsed = createPostSchema.parse(req.body);
    const media = [];

    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        // media.push({
        //   url: `/uploads/${file.filename}`,
        //   alt: parsed.imageAlt || 'Uploaded attachment',
        // });

        const url = file.buffer
          ? await uploadBufferToCloudinary(file.buffer, "pulse-social/posts")
          : `/uploads/${file.filename}`;
        media.push({ url, alt: parsed.imageAlt || "Uploaded attachment" });
      }
    } else if (parsed.imageUrl) {
      media.push({
        url: parsed.imageUrl,
        alt: parsed.imageAlt || "Post image",
      });
    }

    if (!parsed.content && media.length === 0) {
      throw new AppError(
        400,
        "Post must include text or at least one image",
        "EMPTY_POST",
      );
    }

    const { tags, mentions } = extractTagsAndMentions(parsed.content);

    const post = await Post.create({
      author: req.user._id,
      content: parsed.content,
      media,
      tags,
      mentions,
    });

    await User.updateOne({ _id: req.user._id }, { $inc: { postsCount: 1 } });

    if (mentions.length > 0) {
      const mentionedUsers = await User.find({
        handle: { $in: mentions },
      }).select("_id");
      await Promise.all(
        mentionedUsers.map((u) =>
          createNotification({
            recipientId: u._id,
            actorId: req.user._id,
            type: "mention",
            postId: post._id,
            previewText: parsed.content,
          }),
        ),
      );
    }

    const populated = await Post.findById(post._id)
      .populate("author", PUBLIC_USER_FIELDS)
      .lean();
    res.status(201).json({
      post: serializePost(populated, req.user._id),
    });
  }),
);

router.get(
  "/:id",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id)
      .populate("author", PUBLIC_USER_FIELDS)
      .lean();
    if (!post) {
      throw new AppError(404, "Post not found", "POST_NOT_FOUND");
    }
    res.json({ post: serializePost(post, req.user?._id) });
  }),
);

router.delete(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id);
    if (!post) {
      throw new AppError(404, "Post not found", "POST_NOT_FOUND");
    }

    if (post.author.toString() !== req.user._id.toString()) {
      throw new AppError(
        403,
        "You can only delete your own posts",
        "FORBIDDEN",
      );
    }

    await Promise.all([
      Post.deleteOne({ _id: post._id }),
      Comment.deleteMany({ post: post._id }),
      Notification.deleteMany({ post: post._id }),
      User.updateOne(
        { _id: req.user._id, postsCount: { $gt: 0 } },
        { $inc: { postsCount: -1 } },
      ),
    ]);

    res.json({ ok: true, id: post._id });
  }),
);

router.post(
  "/:id/like",
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id);
    if (!post) {
      throw new AppError(404, "Post not found", "POST_NOT_FOUND");
    }

    const userId = req.user._id;
    const alreadyLiked = post.likes.some(
      (id) => id.toString() === userId.toString(),
    );

    let updated;
    if (alreadyLiked) {
      updated = await Post.findByIdAndUpdate(
        post._id,
        { $pull: { likes: userId } },
        { new: true },
      );
      updated.likesCount = updated.likes.length;
      await updated.save();
      await removeNotification({
        recipientId: post.author,
        actorId: userId,
        type: "like",
        postId: post._id,
      });
    } else {
      updated = await Post.findByIdAndUpdate(
        post._id,
        { $addToSet: { likes: userId } },
        { new: true },
      );
      updated.likesCount = updated.likes.length;
      await updated.save();
      await createNotification({
        recipientId: post.author,
        actorId: userId,
        type: "like",
        postId: post._id,
        previewText: post.content || "your post",
      });
    }

    res.json({
      isLiked: !alreadyLiked,
      likesCount: updated.likesCount,
    });
  }),
);

router.post(
  "/:id/repost",
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id);
    if (!post) {
      throw new AppError(404, "Post not found", "POST_NOT_FOUND");
    }

    const userId = req.user._id;
    const alreadyReposted = post.reposts.some(
      (id) => id.toString() === userId.toString(),
    );

    let updated;
    if (alreadyReposted) {
      updated = await Post.findByIdAndUpdate(
        post._id,
        { $pull: { reposts: userId } },
        { new: true },
      );
      updated.repostsCount = updated.reposts.length;
      await updated.save();
      await removeNotification({
        recipientId: post.author,
        actorId: userId,
        type: "repost",
        postId: post._id,
      });
    } else {
      updated = await Post.findByIdAndUpdate(
        post._id,
        { $addToSet: { reposts: userId } },
        { new: true },
      );
      updated.repostsCount = updated.reposts.length;
      await updated.save();
      await createNotification({
        recipientId: post.author,
        actorId: userId,
        type: "repost",
        postId: post._id,
        previewText: post.content || "your post",
      });
    }

    res.json({
      isReposted: !alreadyReposted,
      repostsCount: updated.repostsCount,
    });
  }),
);

router.post(
  "/:id/bookmark",
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id);
    if (!post) {
      throw new AppError(404, "Post not found", "POST_NOT_FOUND");
    }

    const userId = req.user._id;
    const alreadyBookmarked = post.bookmarks.some(
      (id) => id.toString() === userId.toString(),
    );

    const updated = await Post.findByIdAndUpdate(
      post._id,
      alreadyBookmarked
        ? { $pull: { bookmarks: userId } }
        : { $addToSet: { bookmarks: userId } },
      { new: true },
    );
    updated.bookmarksCount = updated.bookmarks.length;
    await updated.save();

    res.json({
      isBookmarked: !alreadyBookmarked,
      bookmarksCount: updated.bookmarksCount,
    });
  }),
);

router.get(
  "/:id/comments",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const postExists = await Post.exists({ _id: req.params.id });
    if (!postExists) {
      throw new AppError(404, "Post not found", "POST_NOT_FOUND");
    }

    const comments = await Comment.find({ post: req.params.id })
      .sort({ createdAt: 1 })
      .populate("author", PUBLIC_USER_FIELDS)
      .lean();

    res.json({
      comments: comments.map((c) => serializeComment(c, req.user?._id)),
    });
  }),
);

router.post(
  "/:id/comments",
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id);
    if (!post) {
      throw new AppError(404, "Post not found", "POST_NOT_FOUND");
    }

    const parsed = createCommentSchema.parse(req.body);
    let parentComment = null;

    if (parsed.parentCommentId) {
      parentComment = await Comment.findOne({
        _id: parsed.parentCommentId,
        post: post._id,
      });
      if (!parentComment) {
        throw new AppError(
          404,
          "Parent comment not found",
          "COMMENT_NOT_FOUND",
        );
      }
    }

    const comment = await Comment.create({
      post: post._id,
      author: req.user._id,
      parentComment: parentComment ? parentComment._id : null,
      content: parsed.content,
    });

    await Post.updateOne({ _id: post._id }, { $inc: { commentsCount: 1 } });

    if (parentComment) {
      await Comment.updateOne(
        { _id: parentComment._id },
        { $inc: { repliesCount: 1 } },
      );
      await createNotification({
        recipientId: parentComment.author,
        actorId: req.user._id,
        type: "reply",
        postId: post._id,
        commentId: comment._id,
        previewText: parsed.content,
      });
    } else {
      await createNotification({
        recipientId: post.author,
        actorId: req.user._id,
        type: "comment",
        postId: post._id,
        commentId: comment._id,
        previewText: parsed.content,
      });
    }

    const populated = await Comment.findById(comment._id)
      .populate("author", PUBLIC_USER_FIELDS)
      .lean();

    res.status(201).json({
      comment: serializeComment(populated, req.user._id),
    });
  }),
);

export default router;
