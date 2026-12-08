import { uploadBufferToCloudinary } from "../utils/cloudinary.js";
import express from "express";
import { z } from "zod";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { uploadImage } from "../middleware/upload.js";
import { Follow } from "../models/Follow.js";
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
  serializePost,
  serializeUser,
} from "../utils/serializers.js";

const router = express.Router();

const optionalUrlSchema = z
  .string()
  .trim()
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
    { message: "Must be a valid http(s) URL or uploaded image path" },
  );

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters")
    .max(50)
    .optional(),
  bio: z
    .string()
    .trim()
    .max(240, "Bio cannot exceed 240 characters")
    .optional(),
  location: z
    .string()
    .trim()
    .max(60, "Location cannot exceed 60 characters")
    .optional(),
  website: optionalUrlSchema.optional(),
  avatarUrl: optionalUrlSchema.optional(),
  bannerUrl: optionalUrlSchema.optional(),
});

router.get(
  "/suggestions",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 5, 12);
    let excludedIds = [];

    if (req.user) {
      const following = await Follow.find({ follower: req.user._id })
        .select("following")
        .lean();
      excludedIds = [req.user._id, ...following.map((f) => f.following)];
    }

    const users = await User.find(
      excludedIds.length ? { _id: { $nin: excludedIds } } : {},
    )
      .select(PUBLIC_USER_FIELDS)
      .sort({ followersCount: -1, postsCount: -1 })
      .limit(limit)
      .lean();

    res.json({
      users: users.map((u) => serializeUser(u, { isFollowing: false })),
    });
  }),
);

router.patch(
  "/me",
  requireAuth,
  uploadImage.fields([
    { name: "avatar", maxCount: 1 },
    { name: "banner", maxCount: 1 },
  ]),
  asyncHandler(async (req, res) => {
    const parsed = updateProfileSchema.parse(req.body);
    const updates = { ...parsed };

    // if (req.files?.avatar?.[0]) {
    //   updates.avatarUrl = `/uploads/${req.files.avatar[0].filename}`;
    // }
    // if (req.files?.banner?.[0]) {
    //   updates.bannerUrl = `/uploads/${req.files.banner[0].filename}`;
    // }

    if (req.files?.avatar?.[0]) {
      const avatarFile = req.files.avatar[0];
      updates.avatarUrl = avatarFile.buffer
        ? await uploadBufferToCloudinary(
            avatarFile.buffer,
            "pulse-social/avatars",
          )
        : `/uploads/${avatarFile.filename}`;
    }

    if (req.files?.banner?.[0]) {
      const bannerFile = req.files.banner[0];
      updates.bannerUrl = bannerFile.buffer
        ? await uploadBufferToCloudinary(
            bannerFile.buffer,
            "pulse-social/banners",
          )
        : `/uploads/${bannerFile.filename}`;
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true },
    ).select("+email");

    res.json({ user: serializeUser(updated) });
  }),
);

router.get(
  "/:handle",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const handle = req.params.handle.toLowerCase().replace(/^@/, "");
    const user = await User.findOne({ handle })
      .select(PUBLIC_USER_FIELDS)
      .lean();

    if (!user) {
      throw new AppError(404, "User not found", "USER_NOT_FOUND");
    }

    let isFollowing = false;
    let followsYou = false;

    if (req.user && req.user._id.toString() !== user._id.toString()) {
      const [fwd, rev] = await Promise.all([
        Follow.exists({ follower: req.user._id, following: user._id }),
        Follow.exists({ follower: user._id, following: req.user._id }),
      ]);
      isFollowing = Boolean(fwd);
      followsYou = Boolean(rev);
    }

    res.json({
      user: serializeUser(user, { isFollowing, followsYou }),
    });
  }),
);

router.post(
  "/:handle/follow",
  requireAuth,
  asyncHandler(async (req, res) => {
    const handle = req.params.handle.toLowerCase().replace(/^@/, "");
    const target = await User.findOne({ handle });

    if (!target) {
      throw new AppError(404, "User not found", "USER_NOT_FOUND");
    }

    if (target._id.toString() === req.user._id.toString()) {
      throw new AppError(400, "You cannot follow yourself", "SELF_FOLLOW");
    }

    const existing = await Follow.findOneAndDelete({
      follower: req.user._id,
      following: target._id,
    });

    let isFollowing;
    if (existing) {
      isFollowing = false;
      await Promise.all([
        User.updateOne(
          { _id: target._id, followersCount: { $gt: 0 } },
          { $inc: { followersCount: -1 } },
        ),
        User.updateOne(
          { _id: req.user._id, followingCount: { $gt: 0 } },
          { $inc: { followingCount: -1 } },
        ),
        removeNotification({
          recipientId: target._id,
          actorId: req.user._id,
          type: "follow",
        }),
      ]);
    } else {
      isFollowing = true;
      await Follow.create({ follower: req.user._id, following: target._id });
      await Promise.all([
        User.updateOne({ _id: target._id }, { $inc: { followersCount: 1 } }),
        User.updateOne({ _id: req.user._id }, { $inc: { followingCount: 1 } }),
        createNotification({
          recipientId: target._id,
          actorId: req.user._id,
          type: "follow",
          previewText: "started following you",
        }),
      ]);
    }

    const refreshedTarget = await User.findById(target._id).select(
      "followersCount followingCount",
    );
    res.json({
      isFollowing,
      followersCount: refreshedTarget?.followersCount ?? 0,
      followingCount: refreshedTarget?.followingCount ?? 0,
    });
  }),
);

router.get(
  "/:handle/followers",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const handle = req.params.handle.toLowerCase().replace(/^@/, "");
    const target = await User.findOne({ handle }).select("_id");
    if (!target) {
      throw new AppError(404, "User not found", "USER_NOT_FOUND");
    }

    const follows = await Follow.find({ following: target._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("follower", PUBLIC_USER_FIELDS)
      .lean();

    const viewerFollowingSet = new Set();
    if (req.user) {
      const viewerFollows = await Follow.find({ follower: req.user._id })
        .select("following")
        .lean();
      viewerFollows.forEach((f) =>
        viewerFollowingSet.add(f.following.toString()),
      );
    }

    const users = follows
      .map((f) => f.follower)
      .filter(Boolean)
      .map((u) =>
        serializeUser(u, {
          isFollowing: viewerFollowingSet.has(u._id.toString()),
        }),
      );

    res.json({ users });
  }),
);

router.get(
  "/:handle/following",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const handle = req.params.handle.toLowerCase().replace(/^@/, "");
    const target = await User.findOne({ handle }).select("_id");
    if (!target) {
      throw new AppError(404, "User not found", "USER_NOT_FOUND");
    }

    const follows = await Follow.find({ follower: target._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("following", PUBLIC_USER_FIELDS)
      .lean();

    const viewerFollowingSet = new Set();
    if (req.user) {
      const viewerFollows = await Follow.find({ follower: req.user._id })
        .select("following")
        .lean();
      viewerFollows.forEach((f) =>
        viewerFollowingSet.add(f.following.toString()),
      );
    }

    const users = follows
      .map((f) => f.following)
      .filter(Boolean)
      .map((u) =>
        serializeUser(u, {
          isFollowing: viewerFollowingSet.has(u._id.toString()),
        }),
      );

    res.json({ users });
  }),
);

router.get(
  "/:handle/posts",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const handle = req.params.handle.toLowerCase().replace(/^@/, "");
    const target = await User.findOne({ handle }).select("_id");
    if (!target) {
      throw new AppError(404, "User not found", "USER_NOT_FOUND");
    }

    const tab = req.query.tab || "posts";
    const limit = Math.min(Math.max(Number(req.query.limit) || 12, 1), 30);
    const cursor = req.query.cursor ? new Date(req.query.cursor) : null;

    const query = {};
    if (tab === "media") {
      query.author = target._id;
      query["media.0"] = { $exists: true };
    } else if (tab === "likes") {
      query.likes = target._id;
    } else {
      query.$or = [{ author: target._id }, { reposts: target._id }];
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

export default router;
