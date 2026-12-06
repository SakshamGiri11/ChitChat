import express from 'express';
import { optionalAuth } from '../middleware/auth.js';
import { Follow } from '../models/Follow.js';
import { Post } from '../models/Post.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { PUBLIC_USER_FIELDS, serializePost, serializeUser } from '../utils/serializers.js';
import { escapeRegex } from '../utils/textParser.js';

const router = express.Router();

router.get(
  '/trending',
  asyncHandler(async (_req, res) => {
    const tags = await Post.aggregate([
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 }, latest: { $max: '$createdAt' } } },
      { $sort: { count: -1, latest: -1 } },
      { $limit: 8 },
      { $project: { _id: 0, tag: '$_id', count: 1 } },
    ]);

    res.json({ tags });
  })
);

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const raw = String(req.query.q || '').trim();
    const type = req.query.type || 'all';

    if (!raw) {
      return res.json({ users: [], posts: [] });
    }

    const cleanTerm = raw.replace(/^[@#]/, '');
    const regex = new RegExp(escapeRegex(cleanTerm), 'i');

    const [users, posts] = await Promise.all([
      type === 'posts'
        ? Promise.resolve([])
        : User.find({
            $or: [{ name: regex }, { handle: regex }, { bio: regex }],
          })
            .select(PUBLIC_USER_FIELDS)
            .sort({ followersCount: -1 })
            .limit(12)
            .lean(),
      type === 'users'
        ? Promise.resolve([])
        : Post.find({
            $or: [{ content: regex }, { tags: cleanTerm.toLowerCase() }],
          })
            .sort({ createdAt: -1 })
            .limit(20)
            .populate('author', PUBLIC_USER_FIELDS)
            .lean(),
    ]);

    const viewerFollowingSet = new Set();
    if (req.user && users.length > 0) {
      const follows = await Follow.find({
        follower: req.user._id,
        following: { $in: users.map((u) => u._id) },
      })
        .select('following')
        .lean();
      follows.forEach((f) => viewerFollowingSet.add(f.following.toString()));
    }

    res.json({
      users: users.map((u) =>
        serializeUser(u, { isFollowing: viewerFollowingSet.has(u._id.toString()) })
      ),
      posts: posts.map((p) => serializePost(p, req.user?._id)),
    });
  })
);

export default router;
