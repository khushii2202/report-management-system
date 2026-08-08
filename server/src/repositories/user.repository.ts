import { UserRole, Prisma } from "@prisma/client";
import prisma from "../client/prisma";

const userListSelect = {
  id: true,
  email: true,
  role: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function listUsersByTenant(
  tenantId: string,
  page: number,
  limit: number,
  search?: string,
  sortBy: string = "createdAt",
  sortOrder: "asc" | "desc" = "asc"
) {
  const skip = (page - 1) * limit;

  const where: any = { tenantId };
  if (search) {
    where.email = { contains: search, mode: "insensitive" };
  }

  // Ensure sortBy is valid to prevent injection/errors
  const validSortColumns = ["email", "role", "createdAt"];
  const orderBy: Prisma.UserOrderByWithRelationInput = validSortColumns.includes(sortBy)
    ? { [sortBy]: sortOrder }
    : { createdAt: "asc" };

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: userListSelect,
      orderBy,
      skip,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  return { users, total, page, limit };
}

export async function findUserByEmailInTenant(tenantId: string, email: string) {
  return prisma.user.findFirst({
    where: {
      tenantId,
      email: email.toLowerCase(),
    },
    select: userListSelect,
  });
}

export async function findUserByIdInTenant(tenantId: string, userId: string) {
  return prisma.user.findFirst({
    where: { id: userId, tenantId },
    select: userListSelect,
  });
}

export async function findPendingInvite(tenantId: string, email: string) {
  return prisma.invite.findFirst({
    where: {
      tenantId,
      email: email.toLowerCase(),
      acceptedAt: null,
      expiresAt: { gt: new Date() },
    },
  });
}

export async function createInvite(input: {
  tenantId: string;
  email: string;
  role: UserRole;
  tokenHash: string;
  invitedById: string;
  expiresAt: Date;
}) {
  return prisma.invite.create({
    data: {
      tenantId: input.tenantId,
      email: input.email.toLowerCase(),
      role: input.role,
      tokenHash: input.tokenHash,
      invitedById: input.invitedById,
      expiresAt: input.expiresAt,
    },
    select: {
      id: true,
      email: true,
      role: true,
      expiresAt: true,
      createdAt: true,
    },
  });
}

export async function updateUserRole(
  tenantId: string,
  userId: string,
  role: UserRole,
) {
  return prisma.user.updateMany({
    where: { id: userId, tenantId },
    data: { role },
  });
}

export async function createUser(input: {
  tenantId: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}) {
  return prisma.user.create({
    data: {
      tenantId: input.tenantId,
      email: input.email.toLowerCase(),
      passwordHash: input.passwordHash,
      role: input.role,
    },
    select: {
      id: true,
      tenantId: true,
      email: true,
      role: true,
    },
  });
}

export async function transferOwnership(
  tenantId: string,
  currentOwnerId: string,
  newOwnerId: string,
) {
  return prisma.$transaction([
    prisma.user.updateMany({
      where: { id: currentOwnerId, tenantId },
      data: { role: UserRole.admin },
    }),
    prisma.user.updateMany({
      where: { id: newOwnerId, tenantId },
      data: { role: UserRole.owner },
    }),
  ]);
}
