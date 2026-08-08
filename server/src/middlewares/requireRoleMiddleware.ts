import { Request, Response, NextFunction } from "express";
import { UserRole } from "@prisma/client";
import CustomError from "../models/CustomError";

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new CustomError("Authentication required", 401));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(new CustomError("Insufficient permissions", 403));
      return;
    }

    next();
  };
}

/** Owner and Admin — Manage Users permission */
export const requireAdmin = requireRole(UserRole.owner, UserRole.admin);

/** Owner only — role changes and tenant deletion */
export const requireOwner = requireRole(UserRole.owner);

export default requireRole;
