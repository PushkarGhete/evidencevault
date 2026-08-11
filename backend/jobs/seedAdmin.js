/**
 * Development/demo-only bootstrap script.
 *
 * Registration in this application is intentionally open (anyone can sign up
 * and defaults to the Viewer role) — which means the app itself has no way
 * to create the very first Admin. This script creates exactly one initial
 * Super Admin account directly in the database, bypassing the public API,
 * so you have a way to log in and start promoting/managing other users.
 *
 * Usage: npm run seed:admin
 * Reads SEED_ADMIN_NAME / SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD from .env.
 */
import env from '../config/env.js';
import { connectDB } from '../config/db.js';
import logger from '../utils/logger.js';
import User from '../models/User.js';
import { ROLES, USER_STATUS } from '../utils/constants.js';

async function seedAdmin() {
  if (env.isProduction) {
    logger.warn('Refusing to run demo seed script in production (NODE_ENV=production).');
    process.exit(1);
  }

  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME || 'Super Admin';

  if (!email || !password) {
    logger.error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env before running this script.');
    process.exit(1);
  }

  await connectDB();

  const existing = await User.findOne({ email });
  if (existing) {
    logger.info(`An account already exists for ${email} — no changes made.`);
    process.exit(0);
  }

  const user = new User({ name, email, role: ROLES.SUPER_ADMIN, status: USER_STATUS.ACTIVE });
  user.password = password;
  await user.save();

  logger.info(`Seeded initial Super Admin account: ${email} (role: ${ROLES.SUPER_ADMIN})`);
  process.exit(0);
}

seedAdmin().catch((error) => {
  logger.error(`Admin seeding failed: ${error.message}`);
  process.exit(1);
});
