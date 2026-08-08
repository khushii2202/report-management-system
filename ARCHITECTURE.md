# Architecture & Service Rationale

## System Architecture Diagram

```mermaid
graph TD
    %% Core Nodes
    Client["React Frontend (Vite)"]
    API["Express API Server"]
    Worker["BullMQ Worker Process"]
    
    %% Infrastructure Nodes
    DB[("PostgreSQL\n(Multi-tenant Data)")]
    Redis[("Redis\n(Queue & Pub/Sub)")]
    S3[("LocalStack S3\n(Object Storage)")]

    %% Connections
    Client <-->|REST API & JWT Auth| API
    Client <-->|Socket.io Real-time Events| API
    
    API <-->|Prisma ORM (Tenant-scoped)| DB
    API -->|Enqueue File Job| Redis
    API -->|Pre-signed PUT / Direct Upload| S3

    Worker <-->|Dequeue / Retry Jobs| Redis
    Worker <-->|Download / Read Files| S3
    Worker <-->|Update Metadata & Status| DB
    
    Worker -.->|Redis Pub/Sub Notification| API
```

## Service Rationale

### 1. PostgreSQL (Primary Database)
- **Why chosen:** The assignment strictly requires strong data isolation, compound indexes, SQL transactions, and aggregation reporting (for the dashboard). PostgreSQL excels at all of these natively.
- **Tenancy Implementation:** We utilize a shared-database approach (Strategy A) with a `tenantId` on every document. This keeps connection pooling efficient while relying on Prisma middleware to enforce logical tenant isolation at the query level.

### 2. Redis (Queue & Caching)
- **Why chosen:** BullMQ requires Redis as a backing store to handle distributed queues, retries, and dead-letter queues. 
- **Additional use cases:** It acts as the backbone for the Socket.io adapter to allow multiple API instances to share websocket events in a production environment.

### 3. LocalStack S3 (Object Storage)
- **Why chosen:** Safely handling multi-megabyte file uploads requires decoupling storage from the API server. S3 provides scalable blob storage. LocalStack allows us to simulate the AWS S3 environment locally without incurring costs or requiring IAM credentials during development.
- **Security:** We employ pre-signed URLs with short expiries to grant clients direct, secure, and time-limited access to their files without streaming bytes through the Node.js event loop.

### 4. Separate BullMQ Worker Process
- **Why chosen:** File processing (extracting metadata, image resizing, parsing PDF pages) is CPU and I/O intensive. Running this in the same process as the Express server would block the event loop, causing API timeouts for other tenants. Extracting it to a standalone worker process ensures the API remains highly responsive and allows workers to be scaled independently of the web tier.

### 5. Prisma ORM
- **Why chosen:** Provides excellent TypeScript safety out-of-the-box. More importantly, it allows us to build centralized middleware hooks that automatically inject `tenantId` into `WHERE` clauses, significantly mitigating the risk of cross-tenant data leaks.

### 6. React with Zustand & Ant Design
- **Why chosen:** Zustand provides a lean, boilerplate-free state management solution (compared to Redux) that is perfect for managing our global authentication context and tenant selection. Ant Design supplies a rich ecosystem of accessible, data-heavy components (like sortable Tables and metric cards) necessary for a B2B reporting dashboard.

## Multi-Tenant Authentication & Session Management

To support users belonging to multiple tenants with a single identity, the system implements a unified JWT strategy:

1. **Login Resolution**: A user provides just an `email` and `password`. The system queries all accounts with that email, validates the password, and selects a "default" tenant.
2. **Accessible Tenants**: The backend returns an `accessibleTenants` array which powers the frontend's Tenant Switcher.
3. **Context Switching**: The `/api/v1/auth/switch-tenant` endpoint accepts a target `tenantId`, verifies access, and issues a fresh Access/Refresh Token pair scoped to the new tenant.
4. **Header Enforcement**: All requests (except auth and public routes) must include an `X-Tenant-ID` header. A middleware (`tenantMiddleware`) intercepts the request, checks that `req.user.tenantId` matches `X-Tenant-ID`, and enforces the boundary.

## RBAC Enforcement & Nuances

Role-Based Access Control is enforced server-side using a composable `requireRole` middleware.
- **Manage Users vs Change Roles:** The spec dictates that Admins can "Manage Users". In our implementation, this grants Admins the right to view the user list and invite new members. However, altering an existing user's role remains an exclusively **Owner-only** action to prevent privilege escalation.
- **Ownership Transfer:** We enforce a strict "Single-Owner" model per tenant. Ownership can only be changed via an atomic transaction (`/transfer-ownership` endpoint) that demotes the current owner and promotes the new one, ensuring the tenant never falls into an orphaned (zero-owner) or split (multi-owner) state.
