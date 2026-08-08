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
  const existingUser = await authRepo.findUserByEmail(input.email);
  if (existingUser) {
    throw new CustomError("This email is already registered", 409);
  }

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

    return {
      tenant,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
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
  const user = await authRepo.findUserByEmail(input.email);

  if (!user) {
    throw new CustomError("Invalid credentials", 401);
  }

  const valid = await comparePassword(input.password, user.passwordHash);
  if (!valid) {
    throw new CustomError("Invalid email or password", 401);
  }

  const tokens = await issueTokenPair({
    id: user.id,
    tenantId: user.tenantId,
    email: user.email,
    role: user.role,
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    },
    tenant: {
      id: user.tenantId,
      name: user.tenant?.name,
      slug: user.tenant?.slug,
    },
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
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

  await authRepo.deleteRefreshToken(stored.id);

  const user = stored.user;
  const tokens = await issueTokenPair(user);

  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    },
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
}

export function buildInviteLink(rawToken: string): string {
  return `${config.clientUrl}/invite?token=${rawToken}`;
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

  return {
    tenant: invite.tenant,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
}
