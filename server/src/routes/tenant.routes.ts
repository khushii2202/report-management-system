import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { requireOwner } from "../middlewares/requireRoleMiddleware";
import * as tenantController from "../controllers/tenantController";

const router = Router();

router.delete(
  "/",
  requireOwner,
  asyncHandler(tenantController.deleteTenant)
);

export default router;
