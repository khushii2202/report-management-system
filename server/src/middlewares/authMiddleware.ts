import { Request, Response, NextFunction } from "express";
import CustomError from "../models/CustomError";

/** Auth middleware */
export function authMiddleware(
  _req: Request,
  _res: Response,
  next: NextFunction,
): void {
  next(new CustomError("Not implemented", 501));
}

export default authMiddleware;
