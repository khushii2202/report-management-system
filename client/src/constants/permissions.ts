import { Role } from "../types/user";

export const ROUTE_ACCESS: Record<string, Role[]> = {
  "/dashboard": ["owner", "admin", "editor", "viewer"],
  "/files": ["owner", "admin", "editor", "viewer"],
  "/users": ["owner", "admin"],
  "/settings": ["owner", "admin", "editor", "viewer"],
};

export const CAN_UPLOAD: Role[] = ["owner", "admin", "editor"];
export const CAN_MANAGE_USERS: Role[] = ["owner", "admin"];
export const CAN_CHANGE_ROLES: Role[] = ["owner"];
export const CAN_DELETE_FILES: Role[] = ["owner", "admin"];
export const CAN_DELETE_TENANT: Role[] = ["owner"];
