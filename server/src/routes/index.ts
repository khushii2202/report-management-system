import { Router } from "express";
import { healthCheck } from "../controllers/healthController";
import authRoutes from "./auth.routes";
import userRoutes from "./user.routes";
import tenantRoutes from "./tenant.routes";

const router = Router();

router.get("/health", healthCheck);

router.use("/api/v1/auth", authRoutes);
router.use("/api/v1/users", userRoutes);
router.use("/api/v1/tenant", tenantRoutes);

export default router;
