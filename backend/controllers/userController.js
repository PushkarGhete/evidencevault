import * as userService from '../services/userService.js';
import asyncHandler from '../utils/asyncHandler.js';

function getContext(req) {
  return { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
}

export const listUsers = asyncHandler(async (req, res) => {
  const result = await userService.listUsers(req.query);
  res.json({ success: true, data: result.items, pagination: result.pagination });
});

export const listAssignableUsers = asyncHandler(async (req, res) => {
  const users = await userService.listAssignableUsers();
  res.json({ success: true, data: users });
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  res.json({ success: true, data: user });
});

export const createUser = asyncHandler(async (req, res) => {
  const user = await userService.createUser(req.body, req.user, getContext(req));
  res.status(201).json({ success: true, data: user });
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body);
  res.json({ success: true, data: user });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const user = await userService.updateUserRole(req.params.id, req.body.role, req.user, getContext(req));
  res.json({ success: true, data: user });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await userService.updateUserStatus(req.params.id, req.body.status, req.user, getContext(req));
  res.json({ success: true, data: user });
});

export const updateUserPermissions = asyncHandler(async (req, res) => {
  const user = await userService.updateUserPermissions(req.params.id, req.body, req.user, getContext(req));
  res.json({ success: true, data: user });
});

export const deleteUser = asyncHandler(async (req, res) => {
  await userService.deleteUser(req.params.id, req.user, getContext(req));
  res.json({ success: true, message: 'User deleted successfully' });
});
