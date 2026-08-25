# Project Report — Axorvian RBAC API

## 1. Architecture Decisions

**Layered structure.** The codebase follows a strict `route → controller → service → model` flow. Routes only wire HTTP to controllers; controllers only parse the request, call a service, and shape the response; services own all business logic and database access; models define schema, indexes, and hooks. This keeps each layer replaceable and testable in isolation.

**Configuration.** All configurable values are read from environment variables through a single `config/env.js` module, so no secrets or hostnames are hardcoded. A `.env.example` documents every key.

**Response standardization.** Two helpers — `sendSuccess` and `sendError` — enforce a single envelope (`{ success, statusCode, message, data, meta? }` / `{ success, statusCode, message, errors? }`) across every endpoint. Mongoose documents are never returned raw; the User model's `toJSON` strips `password`, `refreshToken`, verification/reset tokens, and `__v`.

**Error handling.** A custom `AppError` carries `statusCode`, `message`, and `isOperational`. A `convertError` step normalizes Mongoose (validation, cast, duplicate-key 11000) and JWT (JsonWebTokenError, TokenExpiredError) errors into operational AppErrors. A global handler logs programmer errors (5xx) at `error` level and operational errors (4xx) at `warn`, and includes stack traces only in development. Process-level handlers catch `unhandledRejection` and `uncaughtException`, and `SIGTERM`/`SIGINT` trigger graceful shutdown.

## 2. Security Choices

- **Passwords** are hashed with bcrypt (`BCRYPT_SALT_ROUNDS`) and never selected or serialized.
- **JWT strategy**: short-lived access token (15m) with `sub`, `role`, `email`; long-lived refresh token (7d) stored on the user document. Refresh tokens are **rotated** — the old token is invalidated on each refresh, and reuse of an already-used token clears the session.
- **RBAC**: `authenticate` verifies the bearer token, loads the user, and rejects unverified/deactivated accounts. `authorize(...roles)` enforces role checks. The role is embedded in the JWT payload to avoid an extra DB query on every protected request.
- **Validation**: Joi schemas validate body and query; `stripUnknown` and `convert` sanitize input. Combined with `express-mongo-sanitize`, `xss-clean`, and `hpp`, this blocks NoSQL injection, XSS, and parameter pollution.
- **Hardening**: `helmet` sets secure headers; `cors` is restricted to `CLIENT_URL`; `express-rate-limit` applies a global limiter and a stricter limiter on auth endpoints.
- **Email verification & password reset**: verification is required before login; reset tokens are random 32-byte hex values with a 15-minute expiry (TTL-ready field), and a successful reset invalidates existing refresh tokens.

## 3. Audit Logging

An `AuditLog` model records `userId`, `action`, `module`, `resourceId`, `before`, `after`, `ipAddress`, `userAgent`, and `createdAt`. Mongoose pre-hooks block any update or delete on audit records, making them immutable. Every auth event (login, logout, failed login, password reset, verify), admin action (role/status change, deletion), and resource mutation (create/update/delete) is logged. Logs are queryable by user, action, module, and date range.

## 4. Data Design

- **User**: unique indexed email, hashed password, role, `isVerified`, `isActive`, `refreshToken`, `verificationToken`, `resetPasswordToken`, `resetPasswordExpires`, timestamps.
- **Resource**: title, description, status, category, tags, `owner` (ref User), `deletedAt` (soft delete), timestamps. Compound index `(owner, status)` and a text index on `(title, description)` for full-text search.
- **AuditLog**: indexed `userId`, `action`, `module`; descending `createdAt` index; immutable via pre-hooks.

## 5. Lessons Learned

- **Separation of concerns pays off immediately.** Because services own the logic, the controllers stayed thin and the error envelope stayed consistent without any retrofitting.
- **Refresh token rotation is subtle.** Reusing an old token must invalidate the whole session, otherwise rotation is merely cosmetic.
- **Email in development needs a safe default.** Falling back to an Ethereal test account (with a printed preview URL) kept the verification and reset flows testable without real SMTP credentials.
- **Immutable audit logs require enforcement, not convention.** Blocking mutations at the model layer is the only way to guarantee audit integrity across future code changes.
