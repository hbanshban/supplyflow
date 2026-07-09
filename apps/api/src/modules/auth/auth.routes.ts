import { Router } from "express";
import { AppError } from "../../http/app-error.js";
import { asyncHandler } from "../../http/async-handler.js";

export const authRouter = Router();

authRouter.get("/status", (_req, res) => {
  res.json({
    auth: "placeholder",
    strategy: "JWT/session-ready",
    rbac: "server-side permissions planned"
  });
});

authRouter.post(
  "/login",
  asyncHandler(async () => {
    throw new AppError(
      501,
      "AUTH_NOT_IMPLEMENTED",
      "Authentication is scaffolded but not implemented in this foundation pass."
    );
  })
);
