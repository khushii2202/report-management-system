import { Request, Response, NextFunction } from "express";
import CustomError from "../models/CustomError";
import * as authRepo from "../repositories/auth.repository";

const TENANT_HEADER = "x-tenant-id";

/** Paths that skip tenant resolution */
const TENANT_EXEMPT_PREFIXES = [
  "/health",
  "/api/v1/auth/register",
  "/api/v1/auth/login",
  "/api/v1/auth/refresh",
  "/api/v1/auth/logout",
  "/api/v1/auth/accept-invite",
  "/api/v1/auth/switch-tenant",
];

function isTenantExempt(path: string): boolean {
  return TENANT_EXEMPT_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
}

export async function tenantMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  if (isTenantExempt(req.path)) {
    next();
    return;
  }

  const tenantId = req.headers[TENANT_HEADER] as string | undefined;

  if (!tenantId || typeof tenantId !== "string" || tenantId.trim() === "") {
    next(new CustomError("Missing or invalid X-Tenant-ID header", 400));
    return;
  }

  if (req.user && req.user.tenantId !== tenantId.trim()) {
    next(
      new CustomError("Token tenant does not match X-Tenant-ID header", 403),
    );
    return;
  }

  const tenant = await authRepo.findTenantById(tenantId.trim());

  if (!tenant) {
    next(new CustomError("Invalid tenant ID", 400));
    return;
  }

  req.tenant = tenant;
  next();
}

export default tenantMiddleware;
