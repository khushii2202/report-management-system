import { Request, Response, NextFunction } from "express";
import { UserRole } from "@prisma/client";
import CustomError from "../models/CustomError";
import { verifyAccessToken } from "../helpers/tokenHelper";

const AUTH_EXEMPT_PREFIXES = [
  "/health",
  "/api/v1/auth/register",
  "/api/v1/auth/login",
  "/api/v1/auth/refresh",
  "/api/v1/auth/logout",
  "/api/v1/auth/accept-invite",
];

function isAuthExempt(path: string): boolean {
  return AUTH_EXEMPT_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
}

export function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (isAuthExempt(req.path)) {
    next();
    return;
  }

  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    next(new CustomError("Missing or invalid authorization token", 401));
    return;
  }

  const token = authHeader.slice(7);

  try {
    const payload = verifyAccessToken(token);

    req.user = {
      id: payload.userId,
      tenantId: payload.tenantId,
      email: payload.email,
      role: payload.role as UserRole,
    };

    next();
  } catch {
    next(new CustomError("Invalid or expired access token", 401));
  }
}

export default authMiddleware;
