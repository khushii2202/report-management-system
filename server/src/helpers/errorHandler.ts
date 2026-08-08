import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import multer from "multer";
import CustomError from "../models/CustomError";
import { sendError } from "./defaultResponseHelper";
import { multerErrors } from "../utils/multerErrors";



export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): Response {
  if (err instanceof CustomError) {
    return sendError(res, err.message, err.statusCode);
  }

  if (err instanceof ZodError) {
    return sendError(res, "Validation failed", 422, err.flatten().fieldErrors);
  }

  if (err instanceof multer.MulterError) {
    const errorConfig = multerErrors[err.code] || {
      message: err.message,
      status: 400,
    };
    return sendError(res, errorConfig.message, errorConfig.status);
  }

  console.error("[Unhandled Error]", err);
  return sendError(res, "Internal server error", 500);
}

export default errorHandler;
