import { Request, Response, NextFunction, RequestHandler } from "express";

type AsyncMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void>;

export function asyncMiddleware(fn: AsyncMiddleware): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export default asyncMiddleware;
