import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const ACCESS_COOKIE_NAME = "chitchat_access";
export const REFRESH_COOKIE_NAME = "chitchat_refresh";

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      handle: user.handle,
      type: "access",
    },
    env.jwtAccessSecret,
    { expiresIn: "15m" },
  );
}

export function signRefreshToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      tokenVersion: user.tokenVersion ?? 0,
      type: "refresh",
    },
    env.jwtRefreshSecret,
    { expiresIn: "7d" },
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtAccessSecret);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwtRefreshSecret);
}

export function getCookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    sameSite: env.isProd ? "none" : "lax",
    secure: env.isProd,
    path: "/",
    ...(maxAgeMs !== undefined ? { maxAge: maxAgeMs } : {}),
  };
}

export function setAuthCookies(res, user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  res.cookie(ACCESS_COOKIE_NAME, accessToken, getCookieOptions(15 * 60 * 1000));
  res.cookie(
    REFRESH_COOKIE_NAME,
    refreshToken,
    getCookieOptions(7 * 24 * 60 * 60 * 1000),
  );
}

export function clearAuthCookies(res) {
  res.clearCookie(ACCESS_COOKIE_NAME, getCookieOptions());
  res.clearCookie(REFRESH_COOKIE_NAME, getCookieOptions());
}
