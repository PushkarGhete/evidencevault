import * as roleService from '../services/roleService.js';
import asyncHandler from '../utils/asyncHandler.js';

function getContext(req) {
  return { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
}

export const listRoles = asyncHandler(async (req, res) => {
  const roles = await roleService.listRoles();
  res.json({ success: true, data: roles });
});

export const getRole = asyncHandler(async (req, res) => {
  const role = await roleService.getRoleByName(req.params.name);
  res.json({ success: true, data: role });
});

export const updateRolePermissions = asyncHandler(async (req, res) => {
  const role = await roleService.updateRolePermissions(req.params.name, req.body, req.user, getContext(req));
  res.json({ success: true, data: role });
});
