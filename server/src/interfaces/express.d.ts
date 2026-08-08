import { UserRole } from "@prisma/client";

export interface TenantContext {
  id: string;
  name: string;
  slug: string;
}

export interface AuthUser {
  id: string;
  tenantId: string;
  email: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      tenant?: TenantContext;
      user?: AuthUser;
      validated?: unknown;
    }
  }
}

export {};
