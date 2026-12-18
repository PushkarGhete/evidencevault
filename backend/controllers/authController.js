import * as authService from '../services/authService.js';
import asyncHandler from '../utils/asyncHandler.js';
import { parseDurationToMs } from '../utils/jwt.js';
import env from '../config/env.js';

function getContext(req) {
  return { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
}

function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'strict',
    path: '/api/auth',
  };
}

function setRefreshCookie(res, refreshToken) {
  res.cookie('refreshToken', refreshToken, {
    ...getRefreshCookieOptions(),
    maxAge: parseDurationToMs(env.jwtRefreshExpiresIn),
  });
}

export const register = asyncHandler(async (req, res) => {
  const user = await authService.registerUser(req.body, getContext(req));
  res.status(201).json({ success: true, data: user });
});

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.loginUser(req.body, getContext(req));
  setRefreshCookie(res, refreshToken);
  res.json({ success: true, data: { user, accessToken } });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  const { user, accessToken, refreshToken } = await authService.refreshSession(token, getContext(req));
  setRefreshCookie(res, refreshToken);
  res.json({ success: true, data: { user, accessToken } });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  await authService.logoutUser(token, getContext(req));
  res.clearCookie('refreshToken', getRefreshCookieOptions());
  res.json({ success: true, message: 'Logged out successfully' });
});

export const me = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user._id);
  res.json({ success: true, data: user });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset(req.body.email, getContext(req));
  res.json({
    success: true,
    message: 'If an account with that email exists, a password reset link has been generated.',
    ...(env.isProduction ? {} : { dev: result }),
  });
});

export const resetPasswordHandler = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body.token, req.body.newPassword, getContext(req));
  res.json({ success: true, message: 'Password has been reset successfully. Please log in again.' });
});
