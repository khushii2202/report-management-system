# Report Management System

## Project Overview

Multi-tenant report management platform with file upload, async processing, and real-time status updates.

> **Note:** This project uses **PostgreSQL** (not MongoDB). The spec requires SQL transactions, compound indexes, and aggregation-style reporting — all of which PostgreSQL handles natively. See [Architecture](#architecture) below.

## Architecture

### Tech Stack

| Layer          | Choice                     | Rationale                                                   |
| -------------- | -------------------------- | ----------------------------------------------------------- |
| Database       | PostgreSQL                 | Transactions, compound indexes, aggregation reporting       |
| ORM            | Prisma                     | Clean migrations + middleware hook for tenant scoping       |
| Queue          | BullMQ on Redis            | Required by spec                                            |
| Object Storage | LocalStack (S3-compatible) | Required by spec; local disk fallback documented later      |
| Realtime       | Socket.io                  | Live status updates                                         |
| Backend        | Express + TypeScript       | Required (MERN)                                             |
| Auth           | JWT (access + refresh)     | 15 min access / 7 day refresh, HTTP-only cookie for refresh |

### Tenancy Strategy & Trade-offs

**Decision: Strategy A – Shared DB, `tenantId` field on every document**

**Rationale & Trade-offs:**
This strategy was chosen because it is the simplest to implement and scale regarding database connections. Strategy B (separate schema/connection per tenant) provides stronger physical isolation but incurs higher connection overhead and complicates schema migrations.
The main trade-off for Strategy A is the risk of cross-tenant data leaks if a query accidentally omits the `tenantId` filter.
**Mitigation:** We mitigate this by using a Prisma Client extension (or middleware) that automatically injects `where: { tenantId: req.tenant.id }` into every relevant query, and an Express middleware that resolves the tenant from the request and attaches it to `req.tenant`.

### Multi-Tenant Email Login

Instead of a globally unique email constraint, the application uses a compound unique constraint `@@unique([tenantId, email])`. This allows a user to register the same email address across multiple tenants (e.g. as a consultant working with multiple clients).

- **Default Resolution**: Upon login, if an email belongs to multiple tenants, the system deterministically picks the oldest account to log them into.
- **Tenant Switcher**: A `switch-tenant` endpoint issues a fresh JWT context for another tenant, bypassing the need to log out and back in.
- **Accessible Tenants**: Auth endpoints (`/login`, `/register`, `/refresh`) return an `accessibleTenants` array containing all memberships associated with the authenticated email, powering the frontend UI dropdown.

### RBAC Middleware Design

Role-based access control is enforced at the API level. We implemented a `requireRole(...allowedRoles)` middleware factory.
Since user roles are stored in the database and tied to the tenant, the middleware inspects `req.user.role` (populated by the auth middleware) and compares it against the allowed roles for the specific endpoint. If the role is insufficient, a 403 Forbidden is returned.

**Key RBAC Implementation Decisions:**

- **Admin Limitations:** Although the specification states Admins can "Manage Users", we strictly define this as the ability to _list_ (`GET /users`) and _invite_ (`POST /users/invite`) users. The ability to _change_ an existing user's role (`PATCH /users/:id/role`) is strictly restricted to the **Owner**.
- **Single-Owner-Transfer Model:** A tenant must always have exactly one Owner. To handle ownership changes safely, we built a dedicated `POST /users/:id/transfer-ownership` endpoint wrapped in a Prisma transaction. This atomically demotes the current acting Owner to Admin and promotes the target user to Owner, preventing edge cases where a tenant might end up with zero or multiple Owners.

### Postgres Index Justifications

To optimize tenant-scoped queries, we employ the following compound indexes:

- `@@index([tenantId, status])` on both `File` and `Job` models: Optimizes queries filtering records by their processing status within a specific tenant (used heavily in the dashboard and file listing).
- `@@index([tenantId, mimeType])` on the `File` model: Optimizes filtering the file manager by file type.
- `@@index([tenantId, uploadedById])` on the `File` model: Optimizes queries for files uploaded by a specific user within the tenant.
- `@@index([tenantId, deletedAt])` on the `File` model: Optimizes all standard tenant queries since we must always filter out soft-deleted files (`deletedAt: null`).
  **Field order chosen:** `tenantId` is always the leading column because every single query is inherently scoped to a tenant. The secondary column (`status`, `mimeType`, `uploadedById`, `deletedAt`) refines the filter, leveraging the compound index efficiently.

### Known Shortcuts & Time Estimates

**Shortcuts:**

- Using LocalStack as an S3 stand-in instead of a live AWS bucket for local development ease.
- Email invitations generate a signed link logged to the console instead of sending a real email via SendGrid/SES.

**Time-per-area Estimate (Total ~9-11h):**

- Setup, Docker, & DB Schema: 2h
- Auth, Multi-tenancy & RBAC: 3h
- File Upload Pipeline & BullMQ: 3h
- Real-time events (Socket.io): 1h
- Testing & Documentation: 2h

### Worker Process

The BullMQ worker runs as a **separate process** (`worker/`) from the Express API (`server/`). This keeps the API responsive and allows independent scaling/restart of file-processing workers.

### Additional Implemented Features

Beyond the core assignment specifications, the following features have been built to enhance performance and UX:

- **Debounced Server-Side Searching**: Case-insensitive substring searching (`contains`, `mode: "insensitive"`) is implemented across Users and Files, debounced by 500ms on the frontend to protect API rate limits.
- **Dynamic Server-Side Sorting**: All tables support clickable column headers to trigger paginated, database-level sorting (e.g., sorting files by size or users by joined date). The backend enforces an explicit column whitelist to prevent SQL injection.
- **React Strict Mode Disabled**: Removed double-firing in development to prevent duplicate API requests and unnecessary re-renders.
- **Tenant Management**: Added a restricted `Settings` UI for Owners to view their Workspace ID and permanently delete the tenant and all associated data in a cascading transaction.

## Setup Instructions

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- Git

### Fresh Clone → Running App

```bash
# 1. Clone and enter the repo
git clone <repo-url> report-management-system
cd report-management-system

# 2. Configure environment variables for all components
# Each component (root, server, worker, client) requires its own .env file.
# Copy the provided example env files to their active locations:
cp .env.example .env                  # Infrastructure (Docker Compose)
cp server/.env.example server/.env    # API Server
cp worker/.env.example worker/.env    # Background Worker
cp client/.env.example client/.env    # Frontend Client

# 3. Start backing services
# Note: If you skip this step, you will get an `[ioredis] ECONNREFUSED` error later.
docker-compose up -d

# 4. Install dependencies
cd server && npm install
cd ../worker && npm install
cd ../client && npm install

# 5. Run database migrations and generate Prisma clients
cd ../server && npm run db:migrate
cd ../worker && npx prisma generate

# 6. Start the API server
cd ../server && npm run dev

# 7. In separate terminals, start the Worker and Client:
cd worker && npm run dev    # BullMQ worker

cd client && npm run dev    # React frontend (Vite)
```

Verify:

- `GET http://localhost:3000/health` → `{ "status": "ok" }`
- Worker logs Redis connection success

### Seed Credentials

To explore the running app with predefined users, run the seed script:

```bash
cd server && npm run db:seed
```

This creates an `Acme Corp` tenant with the following accounts (all use the password `Password123!`):

- `owner@acme.com` (Owner)
- `admin@acme.com` (Admin)
- `editor@acme.com` (Editor)
- `viewer@acme.com` (Viewer)

### Port Conflicts

If ports 5432, 6379, or 4566 are already in use, override in `.env`:

```
POSTGRES_PORT=5433
REDIS_PORT=6380
LOCALSTACK_PORT=4567
```

Update `DATABASE_URL` and `REDIS_URL` accordingly.

## Commit Convention

This project follows [Conventional Commits](https://www.conventionalcommits.org/):

```
feat:     new feature
fix:      bug fix
chore:    tooling, deps, scaffold
docs:     documentation only
refactor: code change that neither fixes a bug nor adds a feature
test:     adding or updating tests
```

Branch naming: `feat/<area>`, `fix/<area>`, `chore/<area>`.
