import { Request, Response } from "express";
import { sendSuccess } from "../helpers/defaultResponseHelper";

export function healthCheck(_req: Request, res: Response): Response {
  return sendSuccess(res, { status: "ok" });
}
