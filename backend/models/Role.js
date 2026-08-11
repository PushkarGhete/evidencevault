import mongoose from 'mongoose';
import { ALL_ROLES, ALL_PERMISSIONS } from '../utils/constants.js';

const { Schema } = mongoose;

const roleSchema = new Schema(
  {
    name: { type: String, enum: ALL_ROLES, required: true, unique: true },
    description: { type: String, trim: true, maxlength: 500 },
    permissions: [{ type: String, enum: ALL_PERMISSIONS }],
    // System roles are seeded and cannot be deleted; their permission set can
    // still be edited by a Super Admin via ROLE_MANAGE.
    isSystem: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Role = mongoose.model('Role', roleSchema);

export default Role;
