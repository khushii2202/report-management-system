import { Request, Response } from "express";
import { sendSuccess } from "../helpers/defaultResponseHelper";
import * as tenantService from "../services/tenant.service";
import { REFRESH_COOKIE } from "../helpers/cookieHelper";

export async function deleteTenant(req: Request, res: Response): Promise<Response> {
  const tenantId = req.tenant!.id;
  
  await tenantService.deleteTenant(tenantId);

  // Clear the cookie for the user executing the request
  res.clearCookie(REFRESH_COOKIE);

  return sendSuccess(res, null, "Tenant deleted successfully");
}
