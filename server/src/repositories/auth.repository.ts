import { UserRole } from "@prisma/client";
import prisma from "../client/prisma";

export async function findTenantById(id: string) {
  return prisma.tenant.findUnique({
    where: { id },
    select: { id: true, name: true, slug: true },
  });
}

export async function findTenantBySlug(slug: string) {
  return prisma.tenant.findUnique({
    where: { slug },
    select: { id: true, name: true, slug: true },
  });
}

export async function createTenantWithOwner(input: {
  tenantName: string;
  slug: string;
  email: string;
  passwordHash: string;
}) {
  return prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        name: input.tenantName,
        slug: input.slug,
      },
      select: { id: true, name: true, slug: true },
    });

    const user = await tx.user.create({
      data: {
        tenantId: tenant.id,
        email: input.email.toLowerCase(),
        passwordHash: input.passwordHash,
        role: UserRole.owner,
      },
      select: {
        id: true,
        tenantId: true,
        email: true,
        role: true,
      },
    });

    return { tenant, user };
  });
}

export async function findUsersByEmail(email: string) {
  return prisma.user.findMany({
    where: {
      email: email.toLowerCase(),
    },
    include: {
      tenant: {
        select: { id: true, name: true, slug: true },
      },
    },
    orderBy: { createdAt: 'asc' },
  });
}

export async function findUserByEmailAndTenant(email: string, tenantId: string) {
  return prisma.user.findUnique({
    where: {
      tenantId_email: {
        email: email.toLowerCase(),
        tenantId,
      },
    },
    include: {
      tenant: {
        select: { id: true, name: true, slug: true },
      },
    },
  });
}

export async function createRefreshToken(input: {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}) {
  return prisma.refreshToken.create({
    data: input,
  });
}

export async function findRefreshTokenByHash(tokenHash: string) {
  return prisma.refreshToken.findFirst({
    where: {
      tokenHash,
      expiresAt: { gt: new Date() },
    },
    include: {
      user: {
        select: {
          id: true,
          tenantId: true,
          email: true,
          role: true,
          tenant: {
            select: { id: true, name: true, slug: true },
          },
        },
      },
    },
  });
}

export async function deleteRefreshToken(id: string) {
  return prisma.refreshToken.delete({ where: { id } });
}

export async function deleteRefreshTokensByUserId(userId: string) {
  return prisma.refreshToken.deleteMany({ where: { userId } });
}

export async function findInviteByTokenHash(tokenHash: string) {
  return prisma.invite.findUnique({
    where: { tokenHash },
    include: { tenant: true },
  });
}

export async function acceptInviteTransaction(
  inviteId: string,
  tenantId: string,
  email: string,
  passwordHash: string,
  role: UserRole,
) {
  return prisma.$transaction(async (tx) => {
    await tx.invite.update({
      where: { id: inviteId },
      data: { acceptedAt: new Date() },
    });

    const user = await tx.user.create({
      data: {
        tenantId,
        email,
        passwordHash,
        role,
      },
      select: {
        id: true,
        tenantId: true,
        email: true,
        role: true,
      },
    });

    return user;
  });
}
