import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import env from '../config/env.js';
import { ALL_ROLES, ROLES, ALL_USER_STATUSES, USER_STATUS, ALL_PERMISSIONS } from '../utils/constants.js';

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email address'],
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ALL_ROLES, required: true, default: ROLES.VIEWER },
    // Optional per-user permission overrides layered on top of the role's defaults.
    additionalPermissions: [{ type: String, enum: ALL_PERMISSIONS }],
    revokedPermissions: [{ type: String, enum: ALL_PERMISSIONS }],
    status: { type: String, enum: ALL_USER_STATUSES, default: USER_STATUS.ACTIVE },
    organization: { type: String, trim: true, maxlength: 200 },
    lastLoginAt: { type: Date },
    lastLoginIp: { type: String },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date },
    refreshTokenHash: { type: String, select: false },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.index({ role: 1 });
userSchema.index({ status: 1 });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('passwordHash')) return next();
  // passwordHash field temporarily holds the plaintext password until hashed here,
  // set via the virtual `password` setter below — never persisted in plaintext.
  this.passwordHash = await bcrypt.hash(this.passwordHash, env.bcryptSaltRounds);
  next();
});

userSchema.virtual('password').set(function setPassword(plaintext) {
  this.passwordHash = plaintext;
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.passwordHash);
};

userSchema.methods.isLocked = function isLocked() {
  return Boolean(this.lockedUntil && this.lockedUntil > Date.now());
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  const obj = this.toObject({ virtuals: false });
  delete obj.passwordHash;
  delete obj.refreshTokenHash;
  delete obj.__v;
  return obj;
};

const User = mongoose.model('User', userSchema);

export default User;
