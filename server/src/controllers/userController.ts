import { Request, Response } from "express";
import { sendSuccess } from "../helpers/defaultResponseHelper";
import * as userService from "../services/user.service";
import {
  ListUsersQuery,
  InviteUserInput,
  UpdateRoleInput,
  UpdateRoleParams,
} from "../validators/user.validator";

function getValidated<T>(req: Request): T {
  const validated = req.validated as T | undefined;
  if (!validated) {
    throw new Error("Validation middleware must run before controller");
  }
  return validated;
}

export async function listUsers(
  req: Request,
  res: Response,
): Promise<Response> {
  const { query } = getValidated<{ query: ListUsersQuery }>(req);
  const result = await userService.listUsers(req.tenant!.id, query);
  return sendSuccess(res, result);
}

export async function inviteUser(
  req: Request,
  res: Response,
): Promise<Response> {
  const { body } = getValidated<{ body: InviteUserInput }>(req);
  const result = await userService.inviteUser(
    req.tenant!.id,
    req.user!.id,
    body,
  );
  return sendSuccess(res, result, "Invite created", 201);
}

export async function updateUserRole(
  req: Request,
  res: Response,
): Promise<Response> {
  const validated = getValidated<{
    params: UpdateRoleParams;
    body: UpdateRoleInput;
  }>(req);

  const user = await userService.updateUserRole(
    req.tenant!.id,
    validated.params.id,
    req.user!.id,
    validated.body,
  );

  return sendSuccess(res, { user }, "Role updated");
}

export async function transferOwnership(
  req: Request,
  res: Response,
): Promise<Response> {
  const validated = getValidated<{ params: UpdateRoleParams }>(req);

  const result = await userService.transferOwnership(
    req.tenant!.id,
    req.user!.id,
    validated.params.id,
  );

  return sendSuccess(res, result, "Ownership transferred");
}
