import bcrypt from 'bcryptjs';
import express from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  clearAuthCookies,
  REFRESH_COOKIE_NAME,
  setAuthCookies,
  verifyRefreshToken,
} from '../utils/jwt.js';
import { serializeUser } from '../utils/serializers.js';

const router = express.Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Display name must be at least 2 characters').max(50, 'Display name cannot exceed 50 characters'),
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Handle must be at least 3 characters')
    .max(24, 'Handle cannot exceed 24 characters')
    .regex(/^[a-z0-9_]+$/, 'Handle may only contain lowercase letters, numbers, and underscores'),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password cannot exceed 100 characters'),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Email or handle is required'),
  password: z.string().min(1, 'Password is required'),
});

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const data = registerSchema.parse(req.body);

    const existingEmail = await User.findOne({ email: data.email });
    if (existingEmail) {
      throw new AppError(409, 'An account with that email already exists', 'EMAIL_TAKEN', {
        email: 'That email address is already registered',
      });
    }

    const existingHandle = await User.findOne({ handle: data.handle });
    if (existingHandle) {
      throw new AppError(409, 'That @handle is already taken', 'HANDLE_TAKEN', {
        handle: 'That @handle is already taken',
      });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await User.create({
      name: data.name,
      handle: data.handle,
      email: data.email,
      passwordHash,
    });

    setAuthCookies(res, user);

    res.status(201).json({
      user: serializeUser(user, { unreadNotificationsCount: 0 }),
    });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const data = loginSchema.parse(req.body);
    const normalized = data.identifier.toLowerCase().replace(/^@/, '');

    const user = await User.findOne({
      $or: [{ email: normalized }, { handle: normalized }],
    }).select('+email +passwordHash +tokenVersion');

    if (!user) {
      throw new AppError(401, 'Invalid email/handle or password', 'INVALID_CREDENTIALS');
    }

    const valid = await bcrypt.compare(data.password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'Invalid email/handle or password', 'INVALID_CREDENTIALS');
    }

    setAuthCookies(res, user);
    const unreadNotificationsCount = await Notification.countDocuments({
      recipient: user._id,
      read: false,
    });

    res.json({
      user: serializeUser(user, { unreadNotificationsCount }),
    });
  })
);

router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
    if (!refreshToken) {
      throw new AppError(401, 'Refresh token missing', 'NO_REFRESH_TOKEN');
    }

    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      clearAuthCookies(res);
      throw new AppError(401, 'Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
    }

    if (payload.type !== 'refresh' || !payload.sub) {
      clearAuthCookies(res);
      throw new AppError(401, 'Invalid refresh token', 'INVALID_REFRESH_TOKEN');
    }

    const user = await User.findById(payload.sub).select('+email +tokenVersion');
    if (!user || (user.tokenVersion ?? 0) !== (payload.tokenVersion ?? 0)) {
      clearAuthCookies(res);
      throw new AppError(401, 'Session has been revoked', 'SESSION_REVOKED');
    }

    setAuthCookies(res, user);
    const unreadNotificationsCount = await Notification.countDocuments({
      recipient: user._id,
      read: false,
    });

    res.json({
      user: serializeUser(user, { unreadNotificationsCount }),
    });
  })
);

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
    if (refreshToken) {
      try {
        const payload = verifyRefreshToken(refreshToken);
        if (payload?.sub) {
          await User.updateOne({ _id: payload.sub }, { $inc: { tokenVersion: 1 } });
        }
      } catch {
        // Ignore invalid token on logout; still clear cookies
      }
    }

    clearAuthCookies(res);
    res.json({ ok: true });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const unreadNotificationsCount = await Notification.countDocuments({
      recipient: req.user._id,
      read: false,
    });

    res.json({
      user: serializeUser(req.user, { unreadNotificationsCount }),
    });
  })
);

export default router;
