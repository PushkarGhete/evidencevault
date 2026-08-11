/**
 * Development/demo seed script — NOT for production use.
 * Seeds the `roles` collection with the six system roles and their default
 * granular permissions. Safe to re-run: uses upsert, never touches `users`,
 * `cases`, or `evidence` data.
 *
 * Usage: npm run seed
 */
import env from '../config/env.js';
import { connectDB } from '../config/db.js';
import logger from '../utils/logger.js';
import Role from '../models/Role.js';
import { ALL_ROLES, DEFAULT_ROLE_PERMISSIONS } from '../utils/constants.js';

const ROLE_DESCRIPTIONS = {
  'Super Admin': 'Full platform administration across all organizations.',
  'Organization Admin': 'Manages users, roles, cases, and settings within an organization.',
  Investigator: 'Owns assigned cases and performs evidence operations.',
  'Evidence Custodian': 'Handles evidence intake, transfer, and verification.',
  Auditor: 'Read-only review of audit trails, custody history, and verifications.',
  Viewer: 'Read-only access to authorized cases, evidence, and reports.',
};

async function seedRoles() {
  if (env.isProduction) {
    logger.warn('Refusing to run demo seed script in production (NODE_ENV=production).');
    process.exit(1);
  }

  await connectDB();

  for (const roleName of ALL_ROLES) {
    await Role.findOneAndUpdate(
      { name: roleName },
      {
        name: roleName,
        description: ROLE_DESCRIPTIONS[roleName],
        permissions: DEFAULT_ROLE_PERMISSIONS[roleName],
        isSystem: true,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    logger.info(`Seeded role: ${roleName}`);
  }

  logger.info('Role seeding complete.');
  process.exit(0);
}

seedRoles().catch((error) => {
  logger.error(`Seeding failed: ${error.message}`);
  process.exit(1);
});
