import { UserRole } from "@prisma/client";
import CustomError from "../models/CustomError";
import { generateSecureToken, hashToken } from "../helpers/hashHelper";
import { buildInviteLink } from "../services/auth.service";
import { sendInviteEmail } from "../helpers/emailHelper";
import * as userRepo from "../repositories/user.repository";
import {
  InviteUserInput,
  ListUsersQuery,
  UpdateRoleInput,
} from "../validators/user.validator";

const INVITE_EXPIRY_MS = 24 * 60 * 60 * 1000;

export async function listUsers(tenantId: string, query: ListUsersQuery) {
  return userRepo.listUsersByTenant(
    tenantId, 
    query.page, 
    query.limit, 
    query.search, 
    query.sortBy, 
    query.sortOrder
  );
}

export async function inviteUser(
  tenantId: string,
  invitedById: string,
  input: InviteUserInput,
) {
  const existingUser = await userRepo.findUserByEmailInTenant(
    tenantId,
    input.email,
  );
  if (existingUser) {
    throw new CustomError("User already exists in this tenant", 409);
  }

  const existingInvite = await userRepo.findPendingInvite(
    tenantId,
    input.email,
  );
  if (existingInvite) {
    throw new CustomError(
      "A pending invite already exists for this email",
      409,
    );
  }

  const rawToken = generateSecureToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + INVITE_EXPIRY_MS);

  const invite = await userRepo.createInvite({
    tenantId,
    email: input.email,
    role: input.role,
    tokenHash,
    invitedById,
    expiresAt,
  });

  const inviteLink = buildInviteLink(rawToken);

  // Send invitation email (non-critical: log on failure rather than aborting)
  try {
    await sendInviteEmail({
      to: input.email,
      inviteLink,
      role: input.role,
    });
  } catch (emailErr) {
    console.error("[inviteUser] Failed to send invite email:", emailErr);
  }

  return {
    invite,
    inviteLink,
  };
}

export async function updateUserRole(
  tenantId: string,
  targetUserId: string,
  actorUserId: string,
  input: UpdateRoleInput,
) {
  if (targetUserId === actorUserId) {
    throw new CustomError("You cannot change your own role", 400);
  }

  const targetUser = await userRepo.findUserByIdInTenant(
    tenantId,
    targetUserId,
  );
  if (!targetUser) {
    throw new CustomError("User not found", 404);
  }

  if (targetUser.role === UserRole.owner) {
    throw new CustomError("Cannot change the role of an owner", 400);
  }

  if (input.role === UserRole.owner) {
    throw new CustomError(
      "Cannot promote a user to owner via this endpoint",
      400,
    );
  }

  const result = await userRepo.updateUserRole(
    tenantId,
    targetUserId,
    input.role,
  );

  if (result.count === 0) {
    throw new CustomError("User not found", 404);
  }

  return userRepo.findUserByIdInTenant(tenantId, targetUserId);
}

export async function transferOwnership(
  tenantId: string,
  currentOwnerId: string,
  newOwnerId: string,
) {
  if (currentOwnerId === newOwnerId) {
    throw new CustomError("Cannot transfer ownership to yourself", 400);
  }

  const currentOwner = await userRepo.findUserByIdInTenant(
    tenantId,
    currentOwnerId,
  );
  if (!currentOwner || currentOwner.role !== UserRole.owner) {
    throw new CustomError("Only the current owner can transfer ownership", 403);
  }

  const newOwner = await userRepo.findUserByIdInTenant(tenantId, newOwnerId);
  if (!newOwner) {
    throw new CustomError("Target user not found in this tenant", 404);
  }

  await userRepo.transferOwnership(tenantId, currentOwnerId, newOwnerId);

  return { success: true, message: "Ownership transferred successfully" };
}
