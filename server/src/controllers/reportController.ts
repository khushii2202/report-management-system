import { Request, Response } from "express";
import * as reportService from "../services/report.service";
import { sendSuccess } from "../helpers/defaultResponseHelper";

export async function getSummary(req: Request, res: Response) {
  const days = req.query.days ? parseInt(req.query.days as string, 10) : 30;
  const result = await reportService.getSummary(req.tenant!.id, isNaN(days) ? 30 : days);
  return sendSuccess(res, result);
}
