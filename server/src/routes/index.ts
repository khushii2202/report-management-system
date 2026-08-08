import { Router } from "express";
import { healthCheck } from "../controllers/healthController";
import authRoutes from "./auth.routes";
import userRoutes from "./user.routes";
import fileRoutes from "./file.routes";
import jobRoutes from "./job.routes";
import reportRoutes from "./report.routes";
import tenantRoutes from "./tenant.routes";

const router = Router();

router.get("/health", healthCheck);

// Mount all versioned API routes
router.use("/api/v1/auth", authRoutes);
router.use("/api/v1/users", userRoutes);
router.use("/api/v1/files", fileRoutes);
router.use("/api/v1/jobs", jobRoutes);
router.use("/api/v1/reports", reportRoutes);
router.use("/api/v1/tenant", tenantRoutes);

export default router;
