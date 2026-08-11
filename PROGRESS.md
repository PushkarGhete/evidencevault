# PROGRESS — Digital Evidence Vault & Chain of Custody System

**Last updated:** August 11, 2026 (end of session — Phases 1–19 complete + a static code audit)
**Purpose:** Handoff/continuation document for a new chat session. Read this alongside `PROJECT_AUDIT.md` (the original Phase 1 audit) and `Digital_Evidence_Vault_Complete_Project_Documentation.docx` (the primary source-of-truth spec).

---

## 0. TL;DR — Read This First

- **19 of 24 planned phases are done** and manually tested end-to-end against a live MongoDB Atlas database (nothing mocked). The **entire core feature set from the spec is functionally complete**: auth/RBAC, case management, an encrypted evidence vault (SHA-256 + AES-256 + RSA), chain of custody with transfer workflow, hash-linked tamper-evident audit logs, security events, 5 analytics dashboards, global search, notifications, and PDF/CSV/JSON report generation.
- **What's left is polish, not features**: Phase 20 (public marketing pages), Phase 21 (UI/UX + responsive refinement), Phase 22 (automated testing), Phase 23 (Docker/Nginx deployment), Phase 24 (documentation set). See Section 5 for details.
- **First things to do when resuming:**
  1. Check MongoDB Atlas connectivity — the dev machine's ISP has a dynamic IP that has already required re-whitelisting 3 times this project (see Bug #3/#6 in Section 3 for the one-line diagnostic). If the backend won't start, check this first before anything else.
  2. Confirm the backend (`:5000`) and frontend (`:5173`) dev servers are running — see "To resume local development" in Section 4.
  3. **A real interactive browser click-through has never happened this entire project** (no browser-automation tool has ever been available in this environment). A thorough static code audit was done instead and caught real bugs (see "Static Code Audit" in Section 2), but visual rendering — especially the `recharts` charts on `/security` and `/dashboard` — has never been visually confirmed. This is the single highest-value thing to do next, ideally before Phase 21.
- **No git commits exist yet** — the repo is initialized but nothing has been committed. Only commit when the user explicitly asks.
- Full seeded-account/credential details are in Section 4.

## 1. What This Project Is

A secure, enterprise-style **Digital Evidence Vault & Chain of Custody System** for police/cyber-crime/legal/corporate investigation teams, built on the **MERN stack** with SHA-256 evidence fingerprinting, AES-256 encryption at rest, RSA key protection, JWT auth, and granular RBAC. Full spec lives in the DOCX and was distilled into `PROJECT_AUDIT.md`.

## 2. Completed So Far

### Phase 1 — Documentation & Audit ✅
- Extracted and read the full DOCX spec (it's a zip; `word/document.xml` was parsed to text)
- Repo was completely empty at project start
- Wrote `PROJECT_AUDIT.md` with a 24-phase implementation plan

### Phase 2 — Base Scaffolding ✅
- Git initialized, `.gitignore` protects `.env`, `node_modules`, evidence storage, key files
- **Backend** (`backend/`): Express, layered architecture (`config/controllers/models/routes/middleware/services/validators/utils/jobs`), Helmet, CORS, rate limiting, `express-mongo-sanitize`, `hpp`, `compression`, Winston logging with secret redaction, centralized `ApiError` + global error handler
- **Frontend** (`frontend/`): Vite + React 19 + Tailwind CSS v4 (dark navy/charcoal/electric-blue/cyan enterprise theme in `src/index.css`) + React Router + Axios + Recharts + Lucide + React Hook Form + Zod
- Upgraded Multer 1.x → 2.x proactively (1.x has known CVEs); `npm audit` = 0 vulnerabilities

### Phase 3 — MongoDB Connection ✅
- Connected to a real MongoDB Atlas cluster (`cluster0.ucaitaa.mongodb.net`, db name `evidencevault`)
- Generated secure secrets via `crypto.randomBytes`: `JWT_SECRET`, `JWT_REFRESH_SECRET`, 32-byte `ENCRYPTION_KEY` (AES-256)
- All credentials live in `backend/.env` (gitignored, confirmed via `git status --ignored`); `backend/.env.example` has placeholders only

### Phase 4 — Database Models ✅
All 10 required collections built as Mongoose schemas in `backend/models/`: `User`, `Role`, `Case`, `Evidence`, `CustodyEvent`, `AuditLog`, `Verification`, `Report`, `Notification`, `SecurityEvent` — plus `Counter` (atomic sequence generator for human-readable IDs like `CASE-2026-00001`, `EVD-2026-000001`).
- `backend/utils/constants.js` is the single source of truth for roles, permissions, and all enums (case status/priority, evidence type/status, custody actions, audit actions, security event types, etc.)
- `roles` collection seeded via `npm run seed` (backend/jobs/seed.js)

### Phase 5 — Authentication (backend + frontend) ✅
**Backend:**
- `services/hashService.js` — SHA-256 (generateBufferHash, generateFileHash, verifyFileHash, generateRandomToken, hashToken) — reserved for evidence/audit/token integrity, NEVER for passwords
- `services/auditService.js` — **hash-linked, tamper-evident audit trail** (not blockchain). Each `AuditLog` record's `currentHash` = SHA-256(previousHash + event data). `verifyAuditChain()` recomputes and confirms integrity — tested and confirmed `intact: true` against real data
- `services/permissionService.js` — computes effective permissions (role defaults from DB + `additionalPermissions` − `revokedPermissions`)
- `utils/jwt.js` — access/refresh token sign+verify
- `middleware/auth.js` — `authenticate` (loads fresh user from DB every request, checks status/lock) + `authorize(...permissions)` gate
- `services/authService.js` + `controllers/authController.js` + `routes/authRoutes.js` — full register/login/logout/refresh/me/forgot-password/reset-password
- Account lockout after 5 failed attempts (15 min), refresh-token rotation + reuse detection → `SecurityEvent`
- **Product decisions made:** registration is **open** (self-service, defaults to `Viewer` role); password reset is a **dev-only stub** (no real email service yet — reset link returned directly in the API response, logged server-side)
- `jobs/seedAdmin.js` (`npm run seed:admin`) — dev-only script that creates ONE initial Super Admin account directly in the DB (reads `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD`/`SEED_ADMIN_NAME` from `.env`), since open registration alone can never produce an admin

**Frontend:**
- `context/AuthContext.jsx` — silent session restore via refresh cookie on load; access token kept in-memory only (never localStorage)
- `context/ToastContext.jsx` — reusable toast notifications
- `components/ProtectedRoute.jsx`, `components/FormField.jsx`
- `pages/auth/{Login,Register,ForgotPassword,ResetPassword}.jsx` — React Hook Form + Zod (`validators/authSchemas.js` mirrors backend rules)
- `layouts/{PublicLayout,AuthLayout,AppLayout}.jsx`
- `pages/public/Landing.jsx` — real landing page with a live backend health-check widget
- `pages/dashboard/DashboardHome.jsx` — minimal but real authenticated landing page (shows actual user/permissions, working logout)

Full auth flow tested end-to-end against the live Atlas database (register, login, /me, refresh, logout, forgot/reset password, duplicate email rejection, weak password rejection) — see bugs fixed below.

### Phase 6 — RBAC: Users & Roles Management ✅
**Backend:**
- `validators/userValidators.js`, `validators/roleValidators.js` — Zod schemas for all new endpoints
- `services/userService.js` — `listUsers` (pagination + role/status/search filters), `getUserById`, `createUser` (admin-provisioned, active immediately, any role), `updateUser` (name/organization), `updateUserRole`, `updateUserStatus`, `updateUserPermissions` (per-user `additionalPermissions`/`revokedPermissions` overrides), `deleteUser`
- `services/roleService.js` — `listRoles` (merges DB `roles` docs with hardcoded `DEFAULT_ROLE_PERMISSIONS` fallback + live user counts per role), `getRoleByName`, `updateRolePermissions` (edits a role's default permission set)
- `controllers/userController.js`, `controllers/roleController.js`, `routes/userRoutes.js` (`/api/users`), `routes/roleRoutes.js` (`/api/roles`), both mounted in `routes/index.js`
- **Safety rules enforced server-side in `userService.js`:** a user can never change their own role/status/permissions or delete themselves; only a Super Admin can assign/remove the Super Admin role; the last remaining active Super Admin can never be demoted, deactivated, or deleted
- Only a Super Admin has `ROLE_MANAGE` by default (Org Admin has all other `USER_*` permissions but not this) — editing a role's default permission set is gated on `ROLE_MANAGE`; viewing/managing individual users is gated on `USER_EDIT`/`USER_CREATE`/`USER_DELETE`
- All mutations write both an `AuditLog` entry (via `recordAuditEvent`) and, for permission/role-permission changes, a `SecurityEvent`
- Manually tested end-to-end against the live Atlas DB: list/filter/paginate users, self-protection rejections (403), role change, role-default-permission change, create user, per-user permission override grant+revoke, delete user — all confirmed working, test data reverted after.

**Frontend:**
- `services/usersApi.js`, `services/rolesApi.js` — Axios wrappers for the new endpoints
- `utils/rbacConstants.js` — mirrors backend `ROLES`/`PERMISSIONS`/`USER_STATUS` for dropdowns, badges, and the grouped permission matrix (`PERMISSION_GROUPS`)
- `validators/userSchemas.js` — Zod mirror for the create-user form
- `components/Modal.jsx`, `components/ConfirmDialog.jsx` — new reusable primitives
- `pages/admin/Users.jsx` — searchable/filterable/paginated user table; inline role & status dropdowns (self row shows a static badge instead, per the backend self-protection rule); per-user permission-override modal (`pages/admin/components/UserPermissionsModal.jsx`, diffs checked boxes against the role's defaults to compute `additionalPermissions`/`revokedPermissions`); create-user modal (`pages/admin/components/CreateUserModal.jsx`); delete confirmation
- `pages/admin/Roles.jsx` — role list + permission-matrix editor (read-only unless the viewer has `ROLE_MANAGE`)
- `components/ProtectedRoute.jsx` extended with an optional `permission` prop (shows an "Access denied" state rather than redirecting, since the user IS authenticated, just lacking that specific permission)
- `layouts/AppLayout.jsx` gained a top nav (Dashboard / Users / Roles), with Users/Roles links hidden entirely for accounts without `USER_EDIT`
- New routes wired in `App.jsx`: `/users`, `/roles` (both under `AppLayout`, gated by `USER_EDIT`)
- Verified all new/changed frontend files compile cleanly through Vite's dev transform (no syntax/resolution errors); could not do a full interactive browser click-through this session since no browser-automation tool was available — **recommend the user manually click through the Users/Roles pages once** to sanity-check the UI, especially the permission-override modal and role editor.

### Phase 7 — Case Management ✅
**Backend:**
- `middleware/auth.js` gained `authorizeAny(...permissions)` (passes if the user has ANY one of the listed permissions, vs. `authorize`'s ALL) — needed for the shared "assignable users" endpoint below.
- `validators/caseValidators.js`, `services/caseService.js`, `controllers/caseController.js`, `routes/caseRoutes.js` (`/api/cases`), mounted in `routes/index.js`.
- **Case-level access scoping (IDOR guard) implemented in `caseService.js`:** Super Admin / Organization Admin / Auditor see and can query every case (oversight roles). Everyone else (Investigator, Evidence Custodian, Viewer) can only see/access cases where they are the creator or an assigned investigator — enforced on every read and write, not just the list endpoint. This is on top of (not instead of) the existing `authorize(CASE_VIEW/CASE_EDIT/CASE_CREATE/CASE_DELETE)` route-level permission gate.
- `listCases` (pagination + status/priority/caseType/search/assignedTo filters, scoped), `getCaseById`, `createCase` (generates `caseId` via `generateCaseId()`, e.g. `CASE-2026-00001`), `updateCase` (title/description/caseType/priority), `updateCaseStatus` (auto-sets/clears `closedAt`+`closedBy` when transitioning to/from `Closed`), `updateCaseInvestigators` (full-replace of `assignedInvestigators`), `deleteCase` (blocked if `evidenceCount > 0`, future-proofing for once Evidence exists)
- Added `userService.listAssignableUsers()` + `GET /api/users/assignable` (gated by `authorizeAny(CASE_CREATE, CASE_EDIT)`, not `USER_EDIT` — an Investigator creating a case needs to see who's assignable without needing full user-management rights). Returns active Super Admin/Org Admin/Investigator/Evidence Custodian users.
- All mutations write an `AuditLog` entry (`CASE_CREATED`/`CASE_UPDATED`/`CASE_DELETED`, already-existing constants — no schema changes needed)
- Manually tested end-to-end against the live Atlas DB: assignable-users listing, case create (with real generated `CASE-2026-00001` ID), list/get, field update, status transitions (including auto close timestamp), investigator reassignment, and delete — plus **access-scoping was specifically verified** with a throwaway Viewer test account: empty list, 403 on direct `GET` of a case it's not part of, 403 on `POST` without `CASE_CREATE`. All test data cleaned up afterward.

**Frontend:**
- `services/casesApi.js`, `validators/caseSchemas.js`
- `utils/rbacConstants.js` extended with `CASE_STATUS`/`CASE_PRIORITY` enums + badge color maps
- `pages/cases/CasesList.jsx` — searchable/filterable/paginated case table, click-through to details, "New Case" button (gated `CASE_CREATE`)
- `pages/cases/components/CreateCaseModal.jsx` — title/type/priority/description + a checkbox picker of assignable investigators (from `/api/users/assignable`)
- `pages/cases/CaseDetails.jsx` — header with priority/status badges, Edit/Delete actions (gated `CASE_EDIT`/`CASE_DELETE`), and a 7-tab layout matching the spec (Overview / Investigators / Evidence / Custody / Timeline / Reports / Audit Logs)
  - `components/OverviewTab.jsx` — description, inline status-change dropdown, created-by/closed-by info
  - `components/InvestigatorsTab.jsx` — checkbox picker to add/remove assigned investigators, diffed against current assignment before enabling Save
  - `components/EditCaseModal.jsx` — edits title/type/priority/description
  - `components/ComingSoonTab.jsx` — reusable placeholder used for the Evidence/Custody/Timeline/Reports/Audit Logs tabs until their respective phases land, so the tab structure from the spec is already in place and just needs real content slotted in later
- `/cases` and `/cases/:id` routes wired in `App.jsx` (gated by `CASE_VIEW`), `Cases` nav link added to `AppLayout.jsx` (hidden without `CASE_VIEW`)
- Verified all new files compile cleanly through Vite's dev transform; **not interactively browser-tested this session** (no browser-automation tool available) — worth a manual click-through same as the Phase 6 note.

### Phases 8–10 — Evidence Upload, SHA-256, AES-256 + RSA Key Protection ✅
Built as one combined "Evidence Vault" push since upload/hashing/encryption are inseparable in practice (also pulled in basic listing/detail/download from Phase 11 and the core of the Phase 12 verification mechanism, since an upload pipeline with nowhere to view/verify what you uploaded isn't testable or usable — see note at the bottom of this section on what's still deferred).

**Backend:**
- `services/keyService.js` — RSA-2048 key-pair management. **Auto-generates the key pair on first use** if `backend/keys/` is empty (no manual provisioning step to forget). The public key is stored as a plain PEM; the **private key is AES-256-GCM encrypted at rest** (using the existing `ENCRYPTION_KEY` secret) as `keys/private.enc` and only ever exists decrypted in memory, never written to disk or returned by any API.
- `services/encryptionService.js` — **envelope encryption**: every file gets its own random AES-256 data key (AES-256-GCM, so tampering is caught by the built-in auth tag), and that data key is itself RSA-OAEP-encrypted with the public key before being stored on the `Evidence` document (new `encryptedDataKey` field, `select: false`). This is the literal "AES-256 at rest + RSA key protection" from the spec — decrypting a file requires the RSA private key to unwrap its data key first.
- `services/storageService.js` — local-disk storage abstraction (save/read/delete by an opaque relative key only, UUID filenames grouped by year/month under `STORAGE_PATH`, never the user's original filename) — swappable for S3/Azure/GCS later without touching any controller/service above it.
- `utils/evidenceTypeMap.js` — MIME + extension allowlist mapped to the `EVIDENCE_TYPE` enum; deliberately rejects anything not explicitly recognized (including a blocklist for executable/script extensions) rather than falling through to "Other".
- `middleware/upload.js` — Multer (memory storage, so the buffer is available twice: once for SHA-256, once for encryption), capped at `EVIDENCE_MAX_FILE_SIZE_MB` (env-configurable, default 100MB — see note below on why memory-buffered uploads have a ceiling).
- `services/evidenceService.js` — `uploadEvidence` (hash → encrypt → store → create `Evidence` doc → increment `Case.evidenceCount` → `CustodyEvent` UPLOADED → audit log), `listEvidence`/`getEvidenceById` (case-access-scoped — reuses the same case-level guard from Phase 7, exported from `caseService.js` as `assertCaseAccess`/`getCaseScopeFilter`), `downloadEvidence` (decrypts, re-verifies integrity before ever sending bytes, records a DOWNLOADED custody event)
- `services/verificationService.js` — decrypts the file, recomputes its SHA-256, compares to the hash recorded at upload; writes a `Verification` record either way, updates `Evidence.lastVerifiedAt`/`lastVerificationStatus`, records a custody event (`VERIFIED`/`VERIFICATION_FAILED`) and audit log, and raises a `SecurityEvent` (`INTEGRITY_VIOLATION`/`FAILED_VERIFICATION`) on anything other than a clean match. **Every download runs this check first and refuses to serve the file if it fails** — evidence is never served without a passing integrity check.
- New `/api/evidence` routes: `GET /` (list, scoped), `POST /` (upload), `GET /:id` (detail), `GET /:id/download`, `POST /:id/verify` — gated by `EVIDENCE_VIEW`/`EVIDENCE_UPLOAD`/`EVIDENCE_DOWNLOAD`/`EVIDENCE_VERIFY` respectively, mounted in `routes/index.js`
- Added `authorizeAny()` is reused here too implicitly via the case-access guard chain (permission check → case access → evidence access), matching the IDOR-prevention rule from the original audit
- **Manually tested end-to-end against the live Atlas DB and real disk storage**: uploaded a real file, confirmed the RSA key pair auto-generated correctly (`keys/public.pem` + `keys/private.enc`) and the encrypted blob landed on disk under `storage/2026/08/<uuid>.enc`, fetched it back via `/download` and confirmed **byte-for-byte and hash-for-hash identical** to the original, ran explicit `/verify` (status `VERIFIED`), confirmed `Case.evidenceCount` incremented, confirmed a blocked extension (`.exe`) and a nonexistent `caseId` are both rejected, and confirmed evidence access scoping matches case access scoping (a throwaway Viewer account got 403s and an empty list, same pattern as Phase 7).

**Frontend:**
- `services/evidenceApi.js` — `uploadEvidence` (multipart `FormData` with upload-progress callback), `fetchEvidenceList`, `fetchEvidence`, `downloadEvidence` (blob → triggers a real browser download, with a small fixup so JSON error bodies returned during a blob-typed request still decode into a readable error message), `verifyEvidence`
- `utils/rbacConstants.js` extended with `EVIDENCE_STATUS`/`VERIFICATION_STATUS` enums + badge color maps
- `pages/cases/components/EvidenceTab.jsx` — replaces the Phase 7 "coming soon" placeholder in the case's **Evidence** tab: drag-and-drop uploader (native HTML5 DnD, no extra dependency) with optional metadata fields (source/collection date/location/device info/description), an upload progress bar, and a table of uploaded evidence showing type/size/truncated SHA-256/integrity badge/uploader, with Download and Verify actions gated by the relevant permissions
- Verified all new/changed files compile cleanly through Vite; **not interactively browser-tested this session** (no browser-automation tool available) — same recommendation as prior phases to click through it manually, this one especially (drag-and-drop file upload from a real browser is the one thing curl-based testing can't fully stand in for).

**Known limitation carried forward:** uploads are buffered fully in memory (hash needs the whole buffer, then encryption needs it again), capped at 100MB by default. True large forensic disk images (multi-GB) would need a streaming hash+encrypt pipeline instead — noted as a future follow-up, not attempted here.

**Scope note:** this combined push also covers the *basic* mechanics of Phase 11 (list/detail/download APIs + a usable Evidence tab UI) and the *core* mechanism of Phase 12 (integrity verification with a durable `Verification` history). Still deliberately deferred: a dedicated cross-case "Evidence Vault" browsing/search page (Phase 11's fuller vision, likely folds into Phase 16 Global Search), and a proper verification-history timeline/dashboard treatment (Phase 12 polish). Evidence deletion was intentionally **not** implemented — there's no `EVIDENCE_DELETE` permission in the spec, which makes sense for a chain-of-custody system (evidence should be archived/quarantined via status, never deleted); a status-change endpoint can be added when Phase 13 (custody transfer workflow) needs it.

### Phase 13 — Chain of Custody: Transfer Workflow + Timeline UI ✅
**Backend:**
- `services/caseService.js` gained `actorHasBroadCaseAccess()` (exported, reused by evidenceService) and `getCaseCustodyEvents(actor, caseId)` — every custody event across every evidence item in a case, chronological, populated with evidence/from-user/to-user/performer summaries. Feeds both new frontend tabs from one endpoint.
- `services/evidenceService.js` gained `transferCustody()` and `getEvidenceCustodyEvents()`. Transfer authorization is layered: route-level `EVIDENCE_TRANSFER` permission → case access (existing Phase 7 guard) → **must be the evidence's current custodian, or a Super Admin/Org Admin/Auditor** (an Investigator merely assigned to the case, but not currently holding the evidence, cannot transfer it away from someone else). A reason (min 3 chars) is required and becomes a permanent part of the custody record; transferring to the same custodian is rejected.
- New endpoints: `POST /api/evidence/:id/transfer`, `GET /api/evidence/:id/custody-events`, `GET /api/cases/:id/custody-events`
- Every transfer writes a `TRANSFERRED` `CustodyEvent` (with `fromUser`/`toUser`/`reason`) and an `AUDIT_ACTION.EVIDENCE_TRANSFERRED` audit log entry, and updates `Evidence.currentCustodian`
- **Tested end-to-end against the live DB**: transferred evidence from the uploader to another user, confirmed the custody chain recorded correctly (`UPLOADED` → `VERIFIED` ×2 → `DOWNLOADED` → `TRANSFERRED`, all from earlier phases' testing on the same evidence item — nice confirmation that custody events have been accumulating correctly all along); confirmed a Super Admin can override-transfer evidence they don't personally hold; confirmed transferring to the same custodian is rejected (400); confirmed a case-assigned Investigator who is *not* the current custodian gets a 403 on transfer but can still view the evidence and custody history (case access ≠ transfer authority). All test data cleaned up.

**Frontend:**
- `services/evidenceApi.js` gained `transferCustody()`, `fetchEvidenceCustodyEvents()`; `services/casesApi.js` gained `fetchCaseCustodyEvents()`
- `utils/rbacConstants.js` extended with `CUSTODY_ACTION` labels + badge color maps (used by both new tabs)
- `pages/cases/components/TransferCustodyModal.jsx` — picks a new custodian from the assignable-users list (excluding the current one) and requires a reason
- `pages/cases/components/CustodyTab.jsx` — replaces the "coming soon" placeholder: one card per evidence item showing its current custodian, a **Transfer** button (gated `EVIDENCE_TRANSFER`), and a compact per-file custody chain
- `pages/cases/components/TimelineTab.jsx` — replaces the other "coming soon" placeholder with the **visual vertical timeline** called out in the phase title: a single connected-dot timeline of every custody event across the whole case (all evidence merged, most recent first), each entry showing an action-specific icon, the evidence it relates to, who did it, and (for transfers) the from→to handoff and reason
- Verified all new/changed files compile cleanly through Vite; **not interactively browser-tested this session** — same standing recommendation to click through manually (the Custody/Timeline tabs are highly visual, worth a real look).

### Phase 14 — Audit Logs UI ✅
**Backend:**
- `services/auditLogService.js` — `listAuditLogs()` (system-wide, filterable by user/action/resourceType/result/date range, paginated), `getCaseAuditLogs()` (scoped to one case: entries on the Case itself plus every Evidence item under it), `getChainIntegrity()` (thin wrapper around the existing `verifyAuditChain()` from Phase 5)
- **Deliberate permission split, mirroring the case/evidence pattern**: the global `/api/audit-logs` listing and `/api/audit-logs/verify-chain` are gated by `AUDIT_VIEW` (only Super Admin/Org Admin/Auditor have this by default — true platform-wide oversight). The new `/api/cases/:id/audit-logs` is instead gated by ordinary case access (same guard as Custody/Timeline) — a case's own participants (e.g. an assigned Investigator without `AUDIT_VIEW`) can see the history of *their own case* without being granted the broader platform-wide permission. This was a deliberate design call, not dictated explicitly by the spec.
- New routes: `GET /api/audit-logs`, `GET /api/audit-logs/verify-chain`, `GET /api/cases/:id/audit-logs`
- **Bug fix while testing this phase**: `updateCaseInvestigators` (Phase 7) was recording the *stringified populated Mongoose document* instead of just the user ID in its audit metadata's `from` field (cosmetic only, only visible once there was finally a UI to look at audit metadata) — fixed to extract `._id` first.
- Tested end-to-end against the live DB: `verify-chain` reported `intact: true` across all 76 real entries accumulated since Phase 5; confirmed action/result filters work; confirmed the case-scoped endpoint returns exactly that case's Case+Evidence events (9 entries, correctly excluding unrelated system activity like other users' logins).

**Frontend:**
- `services/auditLogsApi.js`; `utils/rbacConstants.js` extended with `AUDIT_ACTION`/`AUDIT_RESULT` labels and badge maps
- `pages/audit/AuditLogs.jsx` — new global Audit Logs page (nav-linked, gated by `AUDIT_VIEW`): filterable table (action/resource type/result/date range), expandable rows showing raw metadata and the entry's hash-chain link (`previousHash`/`currentHash`), and a prominent **Verify Chain Integrity** button that calls the backend and shows a clear intact/tampered banner (with the specific broken links listed if not intact)
- `pages/cases/components/AuditLogsTab.jsx` — replaces the last remaining "coming soon" placeholder in Case Details with a simpler case-scoped version of the same table
- Verified all new/changed files compile cleanly through Vite; **not interactively browser-tested this session** — standing recommendation continues to apply, and now covers effectively every page in the app.

**All 7 Case Details tabs (Overview/Evidence/Custody/Investigators/Timeline/Reports/Audit Logs) are now real except Reports**, which is its own dedicated phase (19).

### Phase 15 — Security Events + Security Dashboard ✅
**Backend:**
- `services/securityEventService.js` — `listSecurityEvents()` (filterable by type/severity/resolved/date range, paginated), `resolveSecurityEvent()`, `getSecurityDashboard()` (one call returns everything the dashboard needs: total/unresolved/critical-unresolved counts, failed-logins-in-last-24h pulled from the audit log, a severity breakdown, an event-type breakdown, a 7-day daily trend, and the 5 most recent unresolved events — all real MongoDB aggregation, per the project's standing "no hardcoded numbers" rule)
- **Resolving is intentionally narrower than viewing**: both are behind `AUDIT_VIEW`, but only Super Admin/Org Admin can actually resolve an event — an Auditor can see everything (matching their explicitly read-only role description) but gets a 403 if they try to resolve one. Resolving also writes an `AUDIT_ACTION.SECURITY_EVENT` audit log entry.
- New routes: `GET /api/security-events/dashboard`, `GET /api/security-events`, `PATCH /api/security-events/:id/resolve`
- **Bug found and fixed during this phase**: the 7-day trend aggregation mixed the server's local timezone (JS `setDate`/`setHours`) with MongoDB's UTC-based `$dateToString`, silently shifting the whole trend window back by a day (today's events were missing from "today"). Fixed by doing all day-boundary math in UTC.
- Tested end-to-end against the live DB: dashboard aggregation numbers matched the real data exactly (3 events, correct severity/type breakdown, today's count showing up correctly in the trend after the timezone fix), resolve worked and is idempotent-safe (second resolve attempt correctly rejected with 400), and confirmed a throwaway Auditor account can view the dashboard/list but gets 403 attempting to resolve.

**Frontend:**
- `services/securityEventsApi.js`; `utils/rbacConstants.js` extended with `SECURITY_EVENT_TYPE`/`SECURITY_EVENT_SEVERITY` labels, badge classes, and (new) literal hex color maps for chart rendering
- `pages/security/SecurityDashboard.jsx` — new nav-linked page (gated `AUDIT_VIEW`): 4 KPI cards, a 7-day bar chart and a severity-breakdown donut chart (**first real use of `recharts`**, which had been an installed-but-unused dependency since Phase 2), and a filterable/paginated events table with expandable detail rows and a **Resolve** action (hidden entirely for Auditors, per the backend rule above)
- Verified all new/changed files compile cleanly through Vite, and specifically confirmed the `recharts` package is present in `node_modules` since this is its first real usage in the app; **not interactively browser-tested this session**, so the actual chart rendering hasn't been visually confirmed — this is the one thing this session's testing approach (API calls + Vite compile checks) genuinely can't fully substitute for.

### Phase 16 — Global Search ✅
**Backend:**
- `services/searchService.js` — `globalSearch(actor, params)` queries Cases and Evidence in parallel from one query string, matching every field named in the spec: `q` matches evidence ID/filename/hash on Evidence and case ID/title/type on Case; if `q` also happens to match a user's name or email, that user's ID is resolved once and reused to additionally match on **investigator** (`assignedInvestigators`/case `createdBy`) and **custodian** (`currentCustodian`/`uploadedBy`) — so searching "Jane Doe" surfaces cases she's assigned to and evidence she's holding, not just literal text fields. Also supports structured `status` (checked against both the Case and Evidence status enums, whichever matches), `fileType`, and `dateFrom`/`dateTo`.
- **Every result is still scoped through the exact same case-access guard used everywhere else** (`getCaseScopeFilter` from Phase 7) — search literally cannot surface anything the requester couldn't already see via the Cases/Evidence pages. Verified with a throwaway Viewer account: searching for evidence that exists in the DB (by its exact evidence ID) returned zero results for an account with no access to that case.
- New route: `GET /api/search`, gated by `CASE_VIEW` (which, per `DEFAULT_ROLE_PERMISSIONS`, every single role has by default — Global Search is effectively available to any authenticated user, with real results still bounded by case access)
- Tested end-to-end against the live DB: exact evidence ID match, partial SHA-256 hash match, case ID match, structured `status`+`fileType` filtering with no text query, and the investigator/custodian name-resolution path (searching "Super Admin" correctly surfaced both a case they created and evidence they hold, entirely separately from the text-field matches)

**Frontend:**
- `services/searchApi.js`
- A real **search bar was added to the top nav** (`layouts/AppLayout.jsx`) — pressing Enter navigates to `/search?q=...`. This required reworking the header layout slightly (nav collapses to icons-only below `lg`, search bar takes the remaining space between nav and the profile menu).
- `pages/search/SearchResults.jsx` — new page reading `?q=` from the URL, with additional live filter controls (result type, status — grouped by Case vs. Evidence status since the two enums don't overlap, file type, date range), showing two clearly separated result sections (Cases / Evidence) that link straight into the relevant case detail page.
- Verified all new/changed files compile cleanly through Vite; **not interactively browser-tested this session** (standing caveat, now also covering the header layout rework — worth confirming the search bar doesn't crowd the nav at various widths).

### Phase 17 — Notifications ✅
**Backend:**
- `services/notificationService.js` — `notifyUser`/`notifyUsers` (fan-out to several recipients, deduplicated) and `notifyAdmins` (every active Super Admin/Org Admin — used for `SECURITY_ALERT`s), plus `listNotifications`/`getUnreadCount`/`markAsRead`/`markAllAsRead`. Like `recordAuditEvent`, notification creation swallows its own errors — a failed notification must never break the action that triggered it.
- New self-scoped routes (no extra permission needed — every handler only ever touches `req.user`'s own records): `GET /api/notifications`, `GET /api/notifications/unread-count`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`
- **Wired real triggers into every relevant existing service** rather than leaving this as an isolated feature:
  - `caseService.js`: assigning an investigator (at creation or later) → `CASE_ASSIGNED`; case status change → `CASE_STATUS_CHANGE` (to assigned investigators + creator)
  - `evidenceService.js`: custody transfer → `EVIDENCE_TRANSFERRED` (to the new custodian)
  - `verificationService.js`: integrity check result → `VERIFICATION_COMPLETED` or `INTEGRITY_VIOLATION` (to uploader + current custodian), plus a `SECURITY_ALERT` to all admins on failure. **Deliberately suppressed on the success path when verification runs implicitly as part of every download** (`notifyOnSuccess: false`) — otherwise routine downloads would spam a "verified!" notification every time; only the explicit Verify action and any failure are notification-worthy.
  - `userService.js`: a user's own role or permission-override change → `PERMISSION_CHANGE` (to that user)
  - `roleService.js`: a role's default permissions changing → `PERMISSION_CHANGE` to every user holding that role, plus a `SECURITY_ALERT` to admins (platform-wide impact)
  - `authService.js`: account lockout and refresh-token reuse (both already `HIGH`-severity `SecurityEvent`s) → `SECURITY_ALERT` to admins
- Tested end-to-end against the live DB with a disposable test account: transferred evidence to it and confirmed it received the `EVIDENCE_TRANSFERRED` notification, confirmed unread-count/mark-as-read/mark-all-read all work correctly. Then went a step further and **deliberately corrupted a stored evidence file's bytes on disk** (XOR-flipped one byte) to prove the full pipeline under real tampering: AES-256-GCM's auth tag correctly rejected the corrupted ciphertext, `Verification` recorded `ERROR`, a `SecurityEvent` and an admin `SECURITY_ALERT` notification were both raised — then restored the exact original bytes (XOR is reversible) and re-verified clean to confirm no lasting damage. All test data cleaned up afterward.

**Frontend:**
- `services/notificationsApi.js`
- `components/NotificationBell.jsx` — new bell icon in the header (next to the search bar) with a live unread-count badge (polls every 30s), a dropdown showing the 10 most recent notifications, click-to-mark-read (and navigates into the related case when the notification is case-related), and a "mark all read" action
- Required a small structural fix in `layouts/AppLayout.jsx` while wiring this in (nesting the profile-menu dropdown correctly alongside the new bell)
- Verified all new/changed files compile cleanly through Vite; **not interactively browser-tested this session** (standing caveat — the notification dropdown's positioning/click-outside behavior is exactly the kind of thing worth a real look).

### Phase 18 — Analytics: 5 Dashboards ✅
**Important context discovered this phase**: re-extracted the original spec docx (`PROJECT_AUDIT.md` didn't carry this level of detail forward) and found a concrete table of what each of the 5 dashboards should contain — Main Operations (cases/evidence/alerts/users/recent activity), Investigation (case status/investigators/evidence/timeline), Evidence (uploads/pending verification/evidence statistics), Security (tamper incidents/failed logins/suspicious activity — **already built in Phase 15**), Analytics (trends/distributions/KPIs/charts, specifically: Case Status Chart, Evidence Upload Chart, Evidence Type Distribution, Verification Trend, Security Event Trend, Custody Transfers). So this phase was really 4 new dashboards, not 5.

**Backend:**
- `services/analyticsService.js` — `getOperationsDashboard`, `getInvestigationDashboard`, `getEvidenceDashboard`, `getAnalyticsDashboard`. Every figure is a live MongoDB aggregation (no hardcoded numbers, per the project's standing rule), and **every dashboard is scoped through the exact same `getCaseScopeFilter` used by Cases/Evidence/Search since Phase 7** — an Investigator's dashboard reflects only their own cases, Super Admin/Org Admin/Auditor see platform-wide numbers. Two fields (`unresolvedSecurityAlerts`, `activeUsers` on the Operations dashboard; the entire Security Event Trend chart on the Analytics dashboard) are additionally gated on the actor actually holding `AUDIT_VIEW`/`USER_EDIT` — these are platform-wide signals that shouldn't leak to every role just because they're on a shared dashboard endpoint.
- New routes: `GET /api/analytics/operations`, `/investigation`, `/evidence`, `/trends` — all gated by `CASE_VIEW` (held by every role by default, same reasoning as Global Search), mounted at `/api/analytics`
- `/evidence` and `/trends` accept an optional `dateFrom`/`dateTo` range (default: last 6 months) per the user's choice of a selectable date range over a fixed window
- **Bug found and fixed while testing**: an end-user picking an end date (e.g. "to Aug 11") intuitively expects that whole day included, but `dateTo` from a date-only string parses to midnight UTC, so anything that happened *later* that same day was silently excluded from every date-range query in the app. This wasn't new to this phase — it was already latent in Phase 14 (Audit Logs), Phase 15 (Security Events), and Phase 16 (Search) too. Fixed once, centrally, in a new `backend/utils/dateRangeSchema.js` (`endOfDayDateTo` — bumps the parsed date to `23:59:59.999`) and applied to all four affected validators for consistency.
- Tested end-to-end against the live DB: verified every KPI/aggregation number against known real data (including the verification-trend `$lookup` across the `evidences` collection correctly showing the 3-verified/1-failed split from earlier phases' testing), confirmed the date-range fix with a before/after comparison, and confirmed scoping + permission-gating with a throwaway Viewer account (zero cases/evidence, `null` for the two gated fields).

**Frontend:**
- `services/analyticsApi.js`; new shared `components/KpiCard.jsx` and `components/DateRangeFilter.jsx`
- **`pages/dashboard/DashboardHome.jsx` was rewritten** from the Phase 5 "under construction" placeholder into a real tabbed dashboard (Main Operations / Investigation / Evidence / Analytics) — this is now the default landing page after login, per the user's choice.
- `OperationsTab.jsx` — KPI cards + a recent-activity feed (click-through to the related case)
- `InvestigationTab.jsx` — case status/priority bar charts, investigator workload chart, recently-updated-cases table
- `EvidenceDashboardTab.jsx` — KPI cards, upload-trend chart, evidence-type donut chart, recent-uploads table, with a date-range picker
- `AnalyticsTab.jsx` — all 6 spec-named visualizations (Case Status, Evidence Upload Trend, Evidence Type Distribution, Verification Trend as a stacked verified/failed bar chart, Custody Transfers, and Security Event Trend hidden entirely for actors without `AUDIT_VIEW`), with a date-range picker
- **Given the Phase 16 lesson** (a missing named export in `rbacConstants.js` caused a full-app blank-screen crash that only a real browser catches), this phase's new imports were **proactively cross-checked** against actual exports for every `rbacConstants` import, every new `lucide-react` icon (`CalendarRange`, `FolderCheck`, `FolderOpen`, `ShieldQuestion`, `Users2`, `ShieldX`), and the new `recharts` symbols (`Legend`, `Line`, `LineChart`) — all confirmed present in the installed packages' type definitions before considering this phase done.

### Phase 19 — Reports: PDF/CSV/JSON Generation ✅
**Backend:**
- Installed `pdfkit` (0 added vulnerabilities) — the only new runtime dependency added this whole project besides the initial scaffolding.
- `services/reportService.js` — `buildReportSnapshot(caseId)` gathers everything the spec requires in one structured object: case info, assigned investigators, evidence inventory (with SHA-256 fingerprints), chain-of-custody history, verification history, audit history, and security events. All three export formats render from this *exact same* snapshot, so a PDF, CSV, and JSON export of the same report always agree.
- `generateReport()` → builds the snapshot, renders the requested format, saves the file locally (new `backend/reports/`, UUID-named, year/month-grouped — same pattern as evidence storage but unencrypted, since a report is a derived document for authorized case participants, not raw evidence), creates the `Report` record (with the full snapshot also stored in `contentSnapshot`, per the model's original design intent), records an `AUDIT_ACTION.REPORT_GENERATED` entry, fires a `NOTIFICATION_TYPE.REPORT_GENERATED` notification to the case's investigators/creator, and — matching the evidence lifecycle from the spec (`…Verified → Included in Report → Archived`) — writes a `CUSTODY_ACTION.REPORTED` custody event for every evidence item included.
- `services/reportPdfService.js` — renders a proper multi-section PDF with `pdfkit` (header, case info, investigators, evidence inventory, custody history, verification history, audit history, security events, page numbers, automatic pagination via page-space checks before each section/item).
- `services/reportCsvService.js` + new `utils/csvBuilder.js` — one combined CSV with a labeled, blank-line-separated section per table (no external CSV library needed for this).
- New routes: `POST /api/cases/:id/reports` (gated `REPORT_CREATE`), `GET /api/cases/:id/reports` (gated `REPORT_VIEW`), `GET /api/reports/:id/download` (gated `REPORT_EXPORT`) — **a deliberate 3-way permission split already implicit in the spec's permission list**: by default, Investigators can create/view reports but not export the actual file; only Super Admin/Org Admin hold `REPORT_EXPORT`.
- **Bug fixed while testing**: `SecurityEvent` records raised by `verificationService.js` for integrity violations never set `relatedResourceType`/`relatedResourceId`, so a case's "Security Events" report section could never actually find them. Fixed by tagging those events with `relatedResourceType: 'Evidence'`.
- **Real infrastructure bug found and fixed during testing**: `nodemon` had no ignore config, so it was watching (and restarting the whole server on) every write to `backend/storage/`, `backend/reports/`, and `backend/keys/` — meaning an evidence upload or report generation could trigger a mid-request server restart and drop the client's connection (this explains some of the "connection closed unexpectedly" oddities that could plausibly have been misattributed to other causes in earlier phases). Fixed with a new `backend/nodemon.json` ignoring those three directories. Confirmed fixed by reproducing the drop, applying the fix, and re-running the exact same request cleanly.
- **Thoroughly tested end-to-end against the live DB and real disk storage**: generated a PDF (verified valid `%PDF-`/`%%EOF` file structure and reasonable size), a CSV (inspected full content — every section populated correctly, including the custody `REPORTED` event from the *previous* report generation showing up, proving the lifecycle wiring), and a JSON report (parsed and spot-checked every section, including confirming the security-event linkage fix with a live, deliberately-triggered integrity violation); confirmed the list endpoint; confirmed the `REPORT_VIEW`/`REPORT_EXPORT` permission split with a disposable Investigator account (could list + create, correctly got 403 on download); confirmed full case-access scoping with a disposable Viewer account (403 on both list and create for a case they can't access).

**Frontend:**
- `services/reportsApi.js` (download follows the same blob-download + JSON-error-body-fixup pattern as evidence downloads)
- `utils/rbacConstants.js` extended with `REPORT_FORMAT`/`ALL_REPORT_FORMATS`
- `pages/cases/components/GenerateReportModal.jsx` — format picker (PDF/CSV/JSON) + optional custom title
- `pages/cases/components/ReportsTab.jsx` — replaces the last "coming soon" placeholder in Case Details: a reports table (format badge, generated-by, generated-at) with Generate (gated `REPORT_CREATE`) and Download (gated `REPORT_EXPORT`) actions
- **All 7 Case Details tabs are now real, none are placeholders.**
- Verified all new/changed files compile cleanly through Vite, and (per the standing practice since the Phase 16 incident) proactively confirmed every new `lucide-react` icon (`FileOutput`, `FileJson`, `FileSpreadsheet`) actually exists in the installed package before considering this done.

### Static Code Audit (in lieu of a browser pass) ✅
Since no browser-automation tool has been available all session, and a real interactive click-through kept getting deferred, did the next-best thing: a systematic static audit of the entire frontend specifically hunting for the class of bugs a browser would catch that code-compiling can't — dead links, unreachable pages, silently-swallowed errors, and missing responsive affordances. Found and fixed real issues:

1. **No way to navigate on mobile/tablet at all.** `AppLayout.jsx`'s entire nav (Dashboard/Cases/Users/Roles/Audit Logs/Security) was `hidden` below the `lg` breakpoint with **no hamburger menu or alternative** — anyone on a phone or portrait tablet could only reach Dashboard (via the logo) and Search. Given the spec explicitly requires "Desktop, tablet and mobile" responsive support, this was a genuine functional gap, not just cosmetic. Fixed by adding a hamburger toggle (`lg:hidden`) that reveals a full-width dropdown nav panel with the same permission-filtered items.
2. **Dead link**: Landing page's "See How It Works" button linked to `/how-it-works`, a route that doesn't exist (Phase 20 hasn't built the public marketing pages yet). Fixed by pointing it to an in-page anchor on the existing "workflow" section of the Landing page itself, rather than leaving a 404 live.
3. **A whole public nav bar of dead links**: `PublicLayout.jsx` rendered 6 nav links (About/Features/Security/How It Works/Use Cases/Contact) — literally none of those pages exist yet. Worse, `/security` collides with the authenticated Security Dashboard route, so a visitor clicking it would get bounced to `/login` with no explanation. Fixed by removing the links to pages that don't exist (keeping only the working "How It Works" anchor) rather than shipping a nav that's mostly dead ends on the one truly public page of the app. **Building the actual pages is still Phase 20's job** — this only stopped the bleeding.
4. **Silently-swallowed fetch errors** in three places that load "assignable users" (`InvestigatorsTab.jsx`, `TransferCustodyModal.jsx`, `CreateCaseModal.jsx`) — all three did `.catch(() => setAssignableUsers([]))`, meaning a genuine network/permission failure looked identical to "there's nobody to assign." Fixed all three to surface the real error message instead.
5. **Dead code removed**: `ComingSoonTab.jsx` — now unused since Phase 19 made all 7 Case Details tabs real.

Also confirmed clean: no leftover `console.log`/`TODO`/`debugger` statements anywhere in the frontend; every `<Link>`/`navigate()` call in the authenticated app points to a route that actually exists; every component file is imported from somewhere (no other orphans); loading/empty/error states are present and consistent across every list-type page.

**This audit is not a substitute for an actual visual click-through** — things like layout overflow, color contrast, animation smoothness, and actual rendering correctness of `recharts` charts can only be confirmed by looking at the real thing in a browser, which still hasn't happened this session.

## 3. Bugs Found & Fixed Along the Way

1. **`dotenv` `#`-truncation**: unquoted `.env` values containing `#` get silently truncated (treated as a comment). The demo admin password was cut short until quoted. **Lesson: always quote `.env` values with special characters.**
2. **Shared rate limiter bucket**: one `authLimiter` was applied across register/login/forgot/reset, so testing one flow could exhaust another's budget. Fixed: split into `loginLimiter` (max 15/15min, `skipSuccessfulRequests: true` — only failed logins count), `registerLimiter` (max 20/15min), `passwordResetLimiter` (max 10/15min). All in `backend/routes/authRoutes.js`.
3. **MongoDB Atlas IP whitelist**: user's ISP uses a dynamic IP; when it changed, DB connections started failing with a raw OpenSSL/TLS error leaking to the frontend (500 error). Fixed the leak in `backend/middleware/errorHandler.js` (detects Mongo connectivity errors, returns a clean "Database temporarily unavailable" message instead of raw driver text) and had the user re-whitelist their current IP in Atlas Network Access. **This recurred once already** (during the Phase 8–10 session) — the backend crashed with `exit_code 1` and confusingly *no* console output at all (the crash happens ~10–14s in, inside `connectDB()`'s `serverSelectionTimeoutMS` timeout, and this project's winston console-transport logs have been unreliable to capture in this tool's terminal snapshots all session — don't assume "no output" means "didn't crash", check `Get-NetTCPConnection -LocalPort 5000` / hit `/api/health` to confirm). **Diagnostic recipe**: run `node -e "import('./config/db.js').then(({connectDB})=>connectDB())"` from `backend/` directly — it'll throw a clear "IP not whitelisted" message. Get the current IP via `Invoke-RestMethod https://api.ipify.org?format=json` and have the user add it in Atlas → Network Access.
4. **Missing named exports causing a full blank-screen crash** (found by the user, not by me — see notes throughout this doc about the limits of API-only + Vite-compile-check testing): `pages/search/SearchResults.jsx` (Phase 16) imported `ALL_EVIDENCE_STATUSES` and `ALL_EVIDENCE_TYPES` from `utils/rbacConstants.js`, but those exports never actually existed there — only `EVIDENCE_STATUS` did, and `EVIDENCE_TYPE` didn't exist at all. Since `App.jsx` imports every page eagerly (no code-splitting), one bad import broke the *entire* app with a blank white screen and a console `SyntaxError`. Fixed by adding both missing exports. **Lesson, now applied in Phase 18**: after any phase that adds new imports from a shared constants/utils file, proactively grep every import against the file's actual exports — this class of bug is invisible to "does this file's own syntax parse" checks and only surfaces when a real browser evaluates the module graph.
5. **`dateTo` excluding the end date itself**: a date-range filter's `dateTo` parsed from a date-only string (e.g. from an `<input type="date">`) becomes midnight UTC on that day, so a naive `$lte: dateTo` silently excludes everything that happened *later* that same day. Latent in Phase 14 (Audit Logs), Phase 15 (Security Events), and Phase 16 (Search) before being caught during Phase 18 testing. Fixed centrally in `backend/utils/dateRangeSchema.js` (`endOfDayDateTo` bumps it to `23:59:59.999`) and applied to all four affected validators.
6. **MongoDB Atlas IP whitelist recurred a 3rd time** (during Phase 19) — same root cause as Bug #3, IP changed from `223.233.86.83` to `49.36.44.221`. Same diagnostic recipe applied, resolved quickly. This is clearly going to keep happening on this network; if it recurs yet again, just run the diagnostic one-liner from Bug #3 immediately rather than guessing.
7. **`nodemon` restarting mid-request on every evidence upload / report generation**: no `nodemon.json` ignore config existed, so nodemon was watching (and restarting the server on file changes in) `backend/storage/`, `backend/reports/`, and `backend/keys/` — directories the app itself writes to constantly at runtime. This could silently drop a client's in-flight request any time a file got written to one of those folders mid-response. Fixed with a new `backend/nodemon.json` that ignores all three. **This had been silently possible since Phase 8–10** (when `storage/` writes began) — worth keeping in mind if any earlier "mysterious connection drop" is ever revisited, though nothing else was ever definitively traced back to it.

## 4. Current Environment State

- **MongoDB Atlas**: cluster `cluster0.ucaitaa.mongodb.net`, db `evidencevault`. Current IP whitelisted: `49.36.44.221/32` (this is the 3rd IP this project has needed whitelisted — see Bug #3/#6 above for the diagnostic recipe if the backend won't start; expect this to keep happening on this network).
- **Backend**: runs via `node server.js` or `npm run dev` (nodemon) from `backend/`, port `5000`. Health check: `GET /api/health`.
- **Frontend**: runs via `npm run dev` from `frontend/`, port `5173` (Vite), proxies `/api` → `http://localhost:5000`.
- **Seeded accounts:**
  - Super Admin: `admin@evidencevault.local` / password stored in `backend/.env` as `SEED_ADMIN_PASSWORD` (gitignored — check that file locally; do not paste the actual value into this doc, since this doc gets committed to git — **recommend rotating it**, it was shared in plaintext chat earlier)
  - A couple of test/demo Viewer accounts were created during testing (e.g. `test.investigator@evidencevault.local`) — harmless, can be ignored or cleaned up later
- **Security note carried over**: the Atlas DB password was shared in plaintext in chat during setup. Recommend rotating it in Atlas (Database Access → Edit User) when convenient.
- Note: background dev server processes may or may not still be running depending on whether the machine/IDE was restarted — if `localhost:5000` or `:5173` aren't responding, just restart them (see commands below).
- **RSA keys are NOT backed up anywhere** (`backend/keys/private.enc` + `public.pem`, correctly gitignored). They exist only on this machine. `keyService.js` auto-generates a fresh pair if missing — but if that ever happens on this machine (deleted folder, disk wipe, etc.) **every previously uploaded evidence file becomes permanently undecryptable**, since each file's AES data key was wrapped with the old RSA public key. If this project ever needs to move machines or deploy, back up `backend/keys/` out-of-band (e.g. a password manager or secrets vault) rather than relying on git.
- **Git upload (this session)**: pushed the initial commit to `https://github.com/PushkarGhete/evidencevault`. Caught 3 issues pre-push, all fixed: (1) `backend/keys/private.enc` wasn't actually matched by the old `*.pem`/`*.key` ignore patterns — added `backend/keys/*.enc`; (2) `backend/storage/.gitkeep` and `backend/reports/.gitkeep` were being silently excluded despite negation rules (classic gitignore gotcha: `!file` can't re-include a file whose parent dir is excluded via a trailing-slash pattern) — switched to `dir/*` + negation; (3) the real seeded admin password (`ChangeMe#2026`) was in plaintext in this very file — redacted. **Still recommend rotating both the admin password and the Atlas DB password** since they were both shared in plaintext chat earlier, independent of git.

### To resume local development
```powershell
# Backend (from backend/)
npm run dev          # or: node server.js

# Frontend (from frontend/, separate terminal)
npm run dev

# One-time/as-needed seed scripts (from backend/)
npm run seed         # seeds `roles` collection (idempotent, safe to re-run)
npm run seed:admin   # creates initial Super Admin if none exists (idempotent)
```

## 5. What's NOT Built Yet (Remaining Phases)

Per the original 24-phase plan in `PROJECT_AUDIT.md`, still outstanding:

| Phase | Scope |
|---|---|
| 11 (remainder) | A dedicated cross-case "Evidence Vault" browsing/search page (basic per-case list/detail/download already shipped in Phases 8–10 — see above) |
| 12 (remainder) | Verification history timeline/dashboard UI (the core verify mechanism + `Verification` record history already shipped in Phases 8–10) |
| 20 | Remaining public site pages: About, Features, Security, How It Works, Use Cases, Contact (only Landing exists so far) |
| 21 | UI/UX refinement pass, full responsive check |
| 22 | Testing |
| 23 | Docker + Nginx deployment config |
| 24 | Full documentation set: `README.md`, `ARCHITECTURE.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `DATABASE.md`, `DEPLOYMENT.md` |

## 6. Key Architectural Decisions to Keep Consistent

- **Layering is mandatory**: Route → Middleware → Controller → Service → Model → DB. Never put business logic in routes/controllers.
- **Storage abstraction**: when building evidence upload (Phase 8-10), create `services/storageService.js` as an abstraction from day one so local disk storage can later swap to S3/Azure/GCS.
- **SHA-256 is for evidence/audit/token integrity only.** Passwords always use bcrypt (`bcryptjs`, see `models/User.js`).
- **Backend always recomputes evidence hashes from actual file bytes** — never trust a client-supplied hash.
- **All authorization is server-side.** Frontend permission checks (`hasPermission()` in `AuthContext`) are UI convenience only.
- **Every evidence-related endpoint** checks: authenticated → active account → role → permission → case access → evidence access (IDOR prevention) — implemented since Phase 8–10 and consistently reused since (Custody, Search, Analytics all layer on the same `getCaseScopeFilter`/`assertCaseAccess` helpers from `caseService.js`).
- **No hardcoded dashboard/analytics numbers** — every dashboard/analytics endpoint (Security since Phase 15, the 4 built in Phase 18) is real MongoDB aggregation, no exceptions.
- **`.env` values with special characters must be quoted** (see bug #1 above).
- Only commit to git when the user explicitly asks.
- **Repo is now pushed to GitHub**: `https://github.com/PushkarGhete/evidencevault` (initial commit `b5df196`, master branch). Before pushing, three `.gitignore`/secret issues were found and fixed — see "Git Upload" note in Section 4 below. Keep being careful: re-check `git diff --cached` for real secrets/passwords before every future commit, not just file paths.

## 7. Recommended Immediate Next Step

**Core feature scope from the original spec is now essentially complete.** What remains is polish/production-readiness work: Phase 20 (remaining public marketing pages — About/Features/Security/How It Works/Use Cases/Contact), Phase 21 (UI/UX refinement + responsive pass), Phase 22 (automated testing), Phase 23 (Docker/Nginx deployment), Phase 24 (documentation set).

**A static code audit was done in place of a browser pass** (see "Static Code Audit" above) since no browser-automation tool has been available all session — found and fixed a real mobile-navigation gap (no way to reach most pages below the `lg` breakpoint), a dead link, a whole public nav bar full of dead links, and three silently-swallowed fetch errors. This closes some of the gap, but **a real interactive click-through in an actual browser is still the single highest-value thing left to do** — things like visual layout, `recharts` chart rendering (never once visually confirmed since Phase 15), color contrast, and general "does this feel right" judgment genuinely require a human looking at it, and would make Phase 21 (UI refinement) far more targeted than guessing. Also still outstanding: rotating the seeded admin password and Atlas DB password (see Section 4) — no rush.
