import { Router } from "express";
import * as fileController from "../controllers/fileController";
import { UserRole } from "@prisma/client";
import requireRole from "../middlewares/requireRoleMiddleware";
import asyncHandler from "../utils/asyncHandler";

const router = Router();

// Admin+ can retry jobs
const requireAdmin = requireRole(UserRole.owner, UserRole.admin);

router.get("/:id/retry", requireAdmin, asyncHandler(fileController.retryJob));

export default router;
