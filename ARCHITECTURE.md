# Architecture

> Placeholder for AWS bonus deliverable. Will be implemented later.

## Overview

The platform uses a decoupled, event-driven architecture to handle background file processing efficiently without blocking the main API.

```
[ Client ] <--- Socket.io (Realtime Updates) ---> [ API Server (Express) ]
       |                                                         |
       v                                                         v
[ LocalStack S3 ] <------------- (Upload) ---------------- [ Express Middleware ]
                                                                 |
                                                                 v
                                                        [ Postgres Database ]
                                                                 |
                                                                 v
                                                           [ Redis BullMQ ]
                                                                 |
                                                                 v
                                                       [ Worker (Node.js/BullMQ) ]
```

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

See [README.md](./README.md) for detailed tech stack decisions, multi-tenancy strategies, RBAC implementation, and setup instructions.
