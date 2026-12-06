import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { Notification } from '../models/Notification.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { PUBLIC_USER_FIELDS } from '../utils/serializers.js';

const router = express.Router();

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const filter = req.query.filter === 'unread' ? { read: false } : {};
    const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 50);

    const [items, unreadCount] = await Promise.all([
      Notification.find({ recipient: req.user._id, ...filter })
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate('actor', PUBLIC_USER_FIELDS)
        .populate('post', 'content media createdAt')
        .lean(),
      Notification.countDocuments({ recipient: req.user._id, read: false }),
    ]);

    res.json({ items, unreadCount });
  })
);

router.patch(
  '/read-all',
  requireAuth,
  asyncHandler(async (req, res) => {
    await Notification.updateMany(
      { recipient: req.user._id, read: false },
      { $set: { read: true } }
    );

    res.json({ ok: true, unreadCount: 0 });
  })
);

router.patch(
  '/:id/read',
  requireAuth,
  asyncHandler(async (req, res) => {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { $set: { read: true } },
      { new: true }
    );

    if (!notification) {
      throw new AppError(404, 'Notification not found', 'NOTIFICATION_NOT_FOUND');
    }

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      read: false,
    });

    res.json({ notification, unreadCount });
  })
);

export default router;
