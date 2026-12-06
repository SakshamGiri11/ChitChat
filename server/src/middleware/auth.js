import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { ACCESS_COOKIE_NAME, verifyAccessToken } from '../utils/jwt.js';

function extractAccessToken(req) {
  const cookieToken = req.cookies?.[ACCESS_COOKIE_NAME];
  if (cookieToken) return cookieToken;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function requireAuth(req, _res, next) {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
    }

    const payload = verifyAccessToken(token);
    if (payload.type !== 'access' || !payload.sub) {
      return next(new AppError(401, 'Invalid access token', 'INVALID_TOKEN'));
    }

    const user = await User.findById(payload.sub).select('+email +tokenVersion');
    if (!user) {
      return next(new AppError(401, 'Account no longer exists', 'UNAUTHORIZED'));
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError(401, 'Session expired', 'TOKEN_EXPIRED'));
    }
    return next(new AppError(401, 'Invalid authentication token', 'INVALID_TOKEN'));
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      req.user = null;
      return next();
    }

    const payload = verifyAccessToken(token);
    if (payload.type === 'access' && payload.sub) {
      const user = await User.findById(payload.sub);
      req.user = user || null;
    } else {
      req.user = null;
    }
  } catch {
    req.user = null;
  }
  next();
}
