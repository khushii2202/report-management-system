import CustomError from "../models/CustomError";
import { hashPassword, comparePassword } from "../helpers/passwordHelper";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../helpers/tokenHelper";
import { hashToken } from "../helpers/hashHelper";
import { uniqueSlug } from "../helpers/slugHelper";
import config from "../config/db";
import * as authRepo from "../repositories/auth.repository";
import {
  RegisterInput,
  LoginInput,
  AcceptInviteInput,
} from "../validators/auth.validator";
import { UserRole } from "@prisma/client";

const REFRESH_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;

function refreshExpiryDate(): Date {
  return new Date(Date.now() + REFRESH_EXPIRY_MS);
}

async function issueTokenPair(user: {
  id: string;
  tenantId: string;
  email: string;
  role: UserRole;
}) {
  const accessToken = signAccessToken({
    userId: user.id,
    tenantId: user.tenantId,
    email: user.email,
    role: user.role,
  });

  const refreshToken = signRefreshToken({ userId: user.id });
  const tokenHash = hashToken(refreshToken);

  await authRepo.createRefreshToken({
    userId: user.id,
    tokenHash,
    expiresAt: refreshExpiryDate(),
  });

  return { accessToken, refreshToken };
}

export async function register(input: RegisterInput) {
  const slug = await uniqueSlug(input.tenantName, async (candidate) => {
    const tenant = await authRepo.findTenantBySlug(candidate);
    return tenant !== null;
  });

  const passwordHash = await hashPassword(input.password);

  try {
    const { tenant, user } = await authRepo.createTenantWithOwner({
      tenantName: input.tenantName,
      slug,
      email: input.email,
      passwordHash,
    });

    const tokens = await issueTokenPair(user);

    const allAccounts = await authRepo.findUsersByEmail(input.email);
    const accessibleTenants = allAccounts.map((u) => ({
      tenantId: u.tenantId,
      tenantName: (u as any).tenant.name,
      role: u.role,
    }));

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      accessibleTenants,
    };
  } catch (err: unknown) {
    if (
      err &&
      typeof err === "object" &&
      "code" in err &&
      err.code === "P2002"
    ) {
      throw new CustomError("Email already registered for this tenant", 409);
    }
    throw err;
  }
}

export async function login(input: LoginInput) {
  const users = await authRepo.findUsersByEmail(input.email);

  if (users.length === 0) {
    throw new CustomError("Invalid credentials", 401);
  }

  const matchingUsers = [];
  for (const u of users) {
    const valid = await comparePassword(input.password, u.passwordHash);
    if (valid) {
      matchingUsers.push(u);
    }
  }

  if (matchingUsers.length === 0) {
    throw new CustomError("Invalid credentials", 401);
  }

  const user = matchingUsers[0]; // ordered by createdAt asc by the repo

  const tokens = await issueTokenPair({
    id: user.id,
    tenantId: user.tenantId,
    email: user.email,
    role: user.role,
  });

  const accessibleTenants = users.map((u) => ({
    tenantId: u.tenantId,
    tenantName: (u as any).tenant.name,
    role: u.role,
  }));

  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    },
    tenant: (user as any).tenant,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    accessibleTenants,
  };
}

export async function logout(refreshToken: string) {
  if (!refreshToken) return;
  const tokenHash = hashToken(refreshToken);
  const stored = await authRepo.findRefreshTokenByHash(tokenHash);
  if (stored) {
    await authRepo.deleteRefreshToken(stored.id);
  }
}

export async function refresh(refreshToken: string) {
  let payload: { userId: string };

  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new CustomError("Invalid or expired refresh token", 401);
  }

  const tokenHash = hashToken(refreshToken);
  const stored = await authRepo.findRefreshTokenByHash(tokenHash);

  if (!stored || stored.userId !== payload.userId) {
    throw new CustomError("Invalid or expired refresh token", 401);
  }

  try {
    await authRepo.deleteRefreshToken(stored.id);
  } catch (err: any) {
    if (err.code !== "P2025") throw err;
  }

  const user = stored.user;
  const tokens = await issueTokenPair(user);

  const allAccounts = await authRepo.findUsersByEmail(user.email);
  const accessibleTenants = allAccounts.map((u) => ({
    tenantId: u.tenantId,
    tenantName: (u as any).tenant.name,
    role: u.role,
  }));

  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    },
    tenant: (user as any).tenant,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    accessibleTenants,
  };
}

export function buildInviteLink(rawToken: string): string {
  return `${config.clientUrl}/invite/accept?token=${rawToken}`;
}

export async function acceptInvite(input: AcceptInviteInput) {
  const tokenHash = hashToken(input.token);
  const invite = await authRepo.findInviteByTokenHash(tokenHash);

  if (!invite) {
    throw new CustomError("Invalid or expired invite token", 400);
  }

  if (invite.acceptedAt) {
    throw new CustomError("This invite has already been accepted", 400);
  }

  if (invite.expiresAt < new Date()) {
    throw new CustomError("This invite has expired", 400);
  }

  const passwordHash = await hashPassword(input.password);

  const user = await authRepo.acceptInviteTransaction(
    invite.id,
    invite.tenantId,
    invite.email,
    passwordHash,
    invite.role,
  );

  const tokens = await issueTokenPair(user);

  const allAccounts = await authRepo.findUsersByEmail(invite.email);
  const accessibleTenants = allAccounts.map((u) => ({
    tenantId: u.tenantId,
    tenantName: (u as any).tenant.name,
    role: u.role,
  }));

  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    },
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    accessibleTenants,
  };
}

export async function switchTenant(tenantId: string, email: string) {
  const user = await authRepo.findUserByEmailAndTenant(email, tenantId);

  if (!user) {
    throw new CustomError("Access denied to requested tenant", 403);
  }

  const tokens = await issueTokenPair(user);

  const allAccounts = await authRepo.findUsersByEmail(email);
  const accessibleTenants = allAccounts.map((u) => ({
    tenantId: u.tenantId,
    tenantName: (u as any).tenant.name,
    role: u.role,
  }));

  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    },
    tenant: (user as any).tenant,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    accessibleTenants,
  };
}
