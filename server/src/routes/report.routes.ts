import { Router } from "express";
import * as reportController from "../controllers/reportController";
import { UserRole } from "@prisma/client";
import requireRole from "../middlewares/requireRoleMiddleware";
import asyncHandler from "../utils/asyncHandler";

const router = Router();

// Admin+ can view reports
const requireAdmin = requireRole(UserRole.owner, UserRole.admin);

router.get("/summary", requireAdmin, asyncHandler(reportController.getSummary));

export default router;
