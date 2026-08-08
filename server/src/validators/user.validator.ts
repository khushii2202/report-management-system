import { z } from "zod";
import { UserRole } from "@prisma/client";

const assignableRoles = [
  UserRole.admin,
  UserRole.editor,
  UserRole.viewer,
] as const;

export const listUsersSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().optional(),
    sortBy: z.string().default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("asc"),
  }),
});

export const inviteUserSchema = z.object({
  body: z.object({
    email: z.string().email(),
    role: z.enum(assignableRoles),
  }),
});

export const userIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const updateRoleSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    role: z.enum([
      UserRole.owner,
      UserRole.admin,
      UserRole.editor,
      UserRole.viewer,
    ]),
  }),
});

export type ListUsersQuery = z.infer<typeof listUsersSchema>["query"];
export type InviteUserInput = z.infer<typeof inviteUserSchema>["body"];
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>["body"];
export type UpdateRoleParams = z.infer<typeof updateRoleSchema>["params"];
