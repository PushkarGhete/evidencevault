import Notification from '../models/Notification.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import logger from '../utils/logger.js';
import { ROLES, USER_STATUS } from '../utils/constants.js';

function toPublic(doc) {
  return {
    id: doc._id,
    type: doc.type,
    title: doc.title,
    message: doc.message,
    relatedResourceType: doc.relatedResourceType ?? null,
    relatedResourceId: doc.relatedResourceId ?? null,
    isRead: doc.isRead,
    readAt: doc.readAt ?? null,
    createdAt: doc.createdAt,
  };
}

/**
 * Creates one notification. Deliberately swallows its own errors (like
 * `recordAuditEvent`) — a failure to notify must never break the primary
 * request flow (an upload, a transfer, a role change, etc.).
 */
export async function notifyUser(userId, { type, title, message, relatedResourceType, relatedResourceId }) {
  try {
    return await Notification.create({ userId, type, title, message, relatedResourceType, relatedResourceId });
  } catch (error) {
    logger.error(`Failed to create notification [${type}] for user ${userId}: ${error.message}`);
    return null;
  }
}

/** Fans the same notification out to several recipients (deduplicated). */
export async function notifyUsers(userIds, payload) {
  const uniqueIds = [...new Set(userIds.filter(Boolean).map(String))];
  await Promise.all(uniqueIds.map((id) => notifyUser(id, payload)));
}

/** Used for SECURITY_ALERT notifications — every active Super Admin/Org Admin. */
export async function notifyAdmins(payload) {
  const admins = await User.find({
    role: { $in: [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN] },
    status: USER_STATUS.ACTIVE,
  }).select('_id');
  await notifyUsers(admins.map((a) => a._id), payload);
}

export async function listNotifications(userId, { page, limit, unreadOnly }) {
  const filter = { userId };
  if (unreadOnly === 'true') filter.isRead = false;

  const skip = (page - 1) * limit;
  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId, isRead: false }),
  ]);

  return {
    items: items.map(toPublic),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    unreadCount,
  };
}

export async function getUnreadCount(userId) {
  return Notification.countDocuments({ userId, isRead: false });
}

export async function markAsRead(userId, id) {
  const notification = await Notification.findOne({ _id: id, userId });
  if (!notification) throw ApiError.notFound('Notification not found');
  if (!notification.isRead) {
    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();
  }
  return toPublic(notification);
}

export async function markAllAsRead(userId) {
  await Notification.updateMany({ userId, isRead: false }, { isRead: true, readAt: new Date() });
}
