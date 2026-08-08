import prisma from "../client/prisma";

export async function deleteTenant(tenantId: string) {
  // Hard delete the tenant.
  // Because of the `onDelete: Cascade` rules in schema.prisma,
  // this will automatically delete all Users, RefreshTokens, Invites, Files, and Jobs.
  // This inherently revokes all sessions for all users of this tenant.
  return prisma.tenant.delete({
    where: { id: tenantId },
  });
}
