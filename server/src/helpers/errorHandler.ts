import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import CustomError from "../models/CustomError";
import { sendError } from "./defaultResponseHelper";

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response {
  if (err instanceof CustomError) {
    return sendError(res, err.message, err.statusCode);
  }

  if (err instanceof ZodError) {
    return sendError(res, "Validation failed", 422, err.flatten().fieldErrors);
  }

  console.error("[Unhandled Error]", err);
  return sendError(res, "Internal server error", 500);
}

export default errorHandler;
