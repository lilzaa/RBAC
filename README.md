# Axorvian RBAC API

A production-grade REST API built with **Node.js**, **Express**, and **MongoDB (Mongoose)** featuring JWT authentication with access/refresh token rotation, role-based access control (RBAC), request validation, pagination/search/filter/sort, centralized error handling, standardized responses, security hardening, audit logging, and Swagger documentation.

> Backend-only. No frontend. Evaluation is on API quality, security, correctness, and documentation.

---

## Tech Stack

| Layer | Choice |
|------|--------|
| Runtime | Node.js |
| Framework | Express.js |
| Database | MongoDB via Mongoose |
| Auth | JWT (access + refresh), bcrypt |
| Validation | Joi |
| Docs | Swagger/OpenAPI 3.0 via swagger-ui-express |
| Security | helmet, cors, express-rate-limit, express-mongo-sanitize, xss-clean, hpp |
| Email | Nodemailer (Ethereal in dev) |

---

## Project Structure

```
.
├── config/            # db, env, email, logger
├── controllers/       # route handlers (thin)
├── docs/              # openapi.yaml + Postman collection
├── middlewares/       # auth, validate, error, rateLimit
├── models/            # User, Resource, AuditLog (Mongoose)
├── routes/            # express routers per module
├── services/          # business logic (no DB calls in controllers)
├── utils/             # AppError, response, tokens, catchAsync, audit, pagination
├── validators/        # Joi schemas
├── .env.example       # documented env keys
├── app.js             # express app (middleware + routes)
├── server.js          # entrypoint (connect DB, listen, graceful shutdown)
├── README.md
└── PROJECT_REPORT.md
```

Flow: `route → controller → service → model`. No business logic in routes or controllers.

---

## Quick Start (under 5 minutes)

### Prerequisites
- Node.js >= 18
- MongoDB (local `mongod` or a free MongoDB Atlas cluster)

### Steps

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
#   then edit .env: set DB_URI and strong JWT secrets

# 3. Start the server (dev mode with auto-reload)
npm run dev
#   or: npm start
```

Server runs on `http://localhost:5000`.
Swagger docs at `http://localhost:5000/api/docs`.
Health check at `http://localhost:5000/health`.

> Without SMTP credentials, email is sent via an Ethereal test account — the preview URL is printed to the server console. Use it to verify email and reset password links.

---

## Environment Variables

| Key | Description | Example |
|-----|-------------|---------|
| `NODE_ENV` | Environment | `development` |
| `PORT` | Server port | `5000` |
| `CLIENT_URL` | Frontend origin (CORS + email links) | `http://localhost:3000` |
| `DB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/axorvian_rbac` |
| `JWT_ACCESS_SECRET` | Secret for access tokens | long random string |
| `JWT_REFRESH_SECRET` | Secret for refresh tokens | different long random string |
| `JWT_ACCESS_EXPIRES` | Access token lifetime | `15m` |
| `JWT_REFRESH_EXPIRES` | Refresh token lifetime | `7d` |
| `BCRYPT_SALT_ROUNDS` | bcrypt cost factor | `10` |
| `SMTP_HOST` | SMTP host | `smtp.ethereal.email` |
| `SMTP_PORT` | SMTP port | `587` |
| `SMTP_USER` | SMTP user | — |
| `SMTP_PASS` | SMTP password | — |
| `SMTP_FROM` | From address | `no-reply@axorvian-api.local` |
| `RATE_LIMIT_WINDOW_MIN` | Rate limit window (minutes) | `15` |
| `RATE_LIMIT_MAX` | Max requests per window per IP | `100` |
| `COOKIE_SECURE` | Secure cookies | `false` |

---

## API Overview

All responses use a standard envelope:

**Success**
```json
{ "success": true, "statusCode": 200, "message": "OK", "data": {}, "meta": {} }
```

**Error**
```json
{ "success": false, "statusCode": 400, "message": "Validation failed", "errors": [] }
```

### Endpoint Groups

| Group | Base | Auth |
|-------|------|------|
| Auth | `/api/auth` | public |
| Profile | `/api/users` | bearer |
| Resources | `/api/resources` | bearer |
| Admin | `/api/admin` | bearer (admin) |

### Auth
- `POST /auth/register` — register (email verification sent)
- `GET /auth/verify-email/:token` — verify email
- `POST /auth/login` — returns access + refresh token
- `POST /auth/refresh-token` — rotate refresh token
- `POST /auth/logout` — invalidate refresh token
- `POST /auth/forgot-password` — send reset link
- `POST /auth/reset-password` — reset with token

### Profile
- `GET /users/me`
- `PATCH /users/me`
- `PATCH /users/me/password`
- `DELETE /users/me`

### Resources (Posts)
- `GET /resources` — pagination, search, filter, sort
- `GET /resources/:id`
- `POST /resources`
- `PUT /resources/:id` — owner or admin
- `PATCH /resources/:id` — owner or admin
- `DELETE /resources/:id` — soft delete, owner or admin
- `POST /resources/bulk/status` — admin
- `POST /resources/bulk/delete` — admin
- `GET /resources/export/all` — admin

### Admin
- `GET /admin/users` — list/search/filter users
- `GET /admin/users/:id`
- `PATCH /admin/users/:id/role`
- `PATCH /admin/users/:id/status`
- `DELETE /admin/users/:id`
- `GET /admin/audit-logs` — filter by user/action/module/date
- `GET /admin/stats`

### Query params for listing
`page`, `limit`, `sort`, `order` (asc/desc), `search` (full-text), `status`, `category`, `tags` (comma), `createdFrom`, `createdTo`.

---

## Roles & Permissions

| Capability | User | Admin |
|------------|------|-------|
| Register / login / profile | ✅ | ✅ |
| Create resource | ✅ | ✅ |
| Edit/delete own resource | ✅ | ✅ |
| Edit/delete any resource | ❌ | ✅ |
| Bulk status / bulk delete / export | ❌ | ✅ |
| Manage users / roles / status | ❌ | ✅ |
| View audit logs / stats | ❌ | ✅ |

Forbidden access returns `403 Forbidden`.

---

## Security

- `helmet` secure headers
- `cors` restricted to `CLIENT_URL`
- `express-rate-limit` global (100/15min) + stricter auth limiter (20/15min)
- `express-mongo-sanitize` (NoSQL injection)
- `xss-clean` (HTML stripping)
- `hpp` (parameter pollution)
- Passwords hashed with bcrypt; `password`, `refreshToken`, tokens excluded from responses
- JWT role in payload for fast authorization without extra DB queries
- Refresh token rotation: old token invalidated on each use
- All secrets in `.env`, never committed

---

## Postman

Import `docs/axorvian-rbac.postman_collection.json` into Postman. The Login request auto-saves `accessToken` and `refreshToken` to collection variables; Create Resource auto-saves `resourceId`.

---

## Docker (bonus)

```bash
docker compose up --build
```
API on `http://localhost:5000`, Mongo on `27017`.

---

## Scripts

```bash
npm run dev    # nodemon
npm start      # node
npm run lint   # eslint
npm test       # jest (placeholder)
```
