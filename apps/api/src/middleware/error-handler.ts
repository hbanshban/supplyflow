import type { NextFunction, Request, Response } from "express";
import { AppError } from "../http/app-error.js";
import { isBodyParseError, mapPrismaError } from "../http/prisma-error.js";

export function notFound(req: Request, _res: Response, next: NextFunction) {
  next(new AppError(404, "NOT_FOUND", `Route not found: ${req.method} ${req.path}`));
}

function sendAppError(res: Response, req: Request, error: AppError) {
  return res.status(error.statusCode).json({
    error: {
      code: error.code,
      message: error.message,
      details: error.details,
      request_id: req.context?.requestId
    }
  });
}

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  if (error instanceof AppError) {
    return sendAppError(res, req, error);
  }

  // Malformed JSON body → 400 (not a 500).
  if (isBodyParseError(error)) {
    return sendAppError(res, req, new AppError(400, "INVALID_JSON", "Request body is not valid JSON."));
  }

  // Prisma validation / known-request errors → 400/404/409, with a safe message
  // (no schema dump, no stack trace).
  const mapped = mapPrismaError(error);
  if (mapped) {
    return sendAppError(res, req, mapped);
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
