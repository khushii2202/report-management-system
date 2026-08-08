import * as tenantRepo from "../repositories/tenant.repository";

export async function deleteTenant(tenantId: string) {
  await tenantRepo.deleteTenant(tenantId);
  return { success: true };
}
