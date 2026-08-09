import { Router } from "express";
import { validateRequest } from "../utils/validateRequest";
import { asyncHandler } from "../utils/asyncHandler";
import * as authController from "../controllers/authController";
import {
  registerSchema,
  loginSchema,
  acceptInviteSchema,
} from "../validators/auth.validator";

const router = Router();

router.post(
  "/register",
  validateRequest(registerSchema),
  asyncHandler(authController.register),
);

router.post(
  "/login",
  validateRequest(loginSchema),
  asyncHandler(authController.login),
);

router.post("/refresh", asyncHandler(authController.refresh));
router.post("/logout", asyncHandler(authController.logout));
router.post("/switch-tenant", asyncHandler(authController.switchTenant));

router.post(
  "/accept-invite",
  validateRequest(acceptInviteSchema),
  asyncHandler(authController.acceptInvite),
);

export default router;
