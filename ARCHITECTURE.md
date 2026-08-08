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

See [README.md](./README.md) for detailed tech stack decisions, multi-tenancy strategies, RBAC implementation, and setup instructions.
