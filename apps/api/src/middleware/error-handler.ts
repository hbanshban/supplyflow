import type { NextFunction, Request, Response } from "express";
import { AppError } from "../http/app-error.js";

export function notFound(req: Request, _res: Response, next: NextFunction) {
  next(new AppError(404, "NOT_FOUND", `Route not found: ${req.method} ${req.path}`));
}

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
        request_id: req.context?.requestId
      }
    });
  }

  const message = error instanceof Error ? error.message : "Unexpected error";
  const isProduction = process.env.NODE_ENV === "production";

  return res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: isProduction ? "Unexpected server error." : message,
      request_id: req.context?.requestId
    }
  });
}
