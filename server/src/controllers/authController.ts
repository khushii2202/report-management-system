import { Request, Response } from "express";
import CustomError from "../models/CustomError";
import { sendSuccess } from "../helpers/defaultResponseHelper";
import {
  setRefreshTokenCookie,
  clearRefreshTokenCookie,
  REFRESH_COOKIE,
} from "../helpers/cookieHelper";
import * as authService from "../services/auth.service";
import {
  registerSchema,
  loginSchema,
  acceptInviteSchema,
  RegisterInput,
  LoginInput,
  AcceptInviteInput,
} from "../validators/auth.validator";

function getValidatedBody<T>(req: Request): T {
  const validated = req.validated as { body: T } | undefined;
  if (!validated?.body) {
    throw new Error("Validation middleware must run before controller");
  }
  return validated.body;
}

export async function register(req: Request, res: Response): Promise<Response> {
  const body = getValidatedBody<RegisterInput>(req);
  const result = await authService.register(body);

  setRefreshTokenCookie(res, result.refreshToken);

  return sendSuccess(
    res,
    {
      user: result.user,
      accessToken: result.accessToken,
      accessibleTenants: (result as any).accessibleTenants,
    },
    "Registration successful",
    201,
  );
}

export async function login(req: Request, res: Response): Promise<Response> {
  const body = getValidatedBody<LoginInput>(req);
  const result = await authService.login(body);

  setRefreshTokenCookie(res, result.refreshToken);

  return sendSuccess(res, {
    user: result.user,
    accessToken: result.accessToken,
    accessibleTenants: result.accessibleTenants,
  });
}

export async function refresh(req: Request, res: Response): Promise<Response> {
  const token = req.cookies?.[REFRESH_COOKIE] as string | undefined;

  if (!token) {
    throw new CustomError("Refresh token missing", 401);
  }

  const result = await authService.refresh(token);
  setRefreshTokenCookie(res, result.refreshToken);

  return sendSuccess(res, {
    user: result.user,
    accessToken: result.accessToken,
    accessibleTenants: (result as any).accessibleTenants,
  });
}

export async function switchTenant(
  req: Request,
  res: Response,
): Promise<Response> {
  const { tenantId } = req.body;

  if (!tenantId || typeof tenantId !== "string") {
    throw new CustomError("Valid tenantId is required", 400);
  }

  // user is guaranteed to be set by authMiddleware
  const result = await authService.switchTenant(tenantId, req.user!.email);
  setRefreshTokenCookie(res, result.refreshToken);

  return sendSuccess(res, {
    user: result.user,
    accessToken: result.accessToken,
    accessibleTenants: result.accessibleTenants,
  });
}

export async function acceptInvite(
  req: Request,
  res: Response,
): Promise<Response> {
  const body = getValidatedBody<AcceptInviteInput>(req);
  const result = await authService.acceptInvite(body);

  setRefreshTokenCookie(res, result.refreshToken);

  return sendSuccess(
    res,
    {
      user: result.user,
      accessToken: result.accessToken,
      accessibleTenants: (result as any).accessibleTenants,
    },
    "Invite accepted successfully",
    201,
  );
}

export async function logout(req: Request, res: Response): Promise<Response> {
  const token = req.cookies.refreshToken;
  if (token) {
    await authService.logout(token);
  }
  clearRefreshTokenCookie(res);
  // Fallback clear for root path in case browser has a stale cookie
  res.clearCookie("refreshToken", { path: "/" });
  return sendSuccess(res, null, "Logged out successfully");
}

export const registerValidators = registerSchema;
export const loginValidators = loginSchema;
export const acceptInviteValidators = acceptInviteSchema;
