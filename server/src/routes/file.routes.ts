import { Router } from "express";
import * as fileController from "../controllers/fileController";
import asyncHandler from "../utils/asyncHandler";
import { requireRole } from "../middlewares/requireRoleMiddleware";
import { UserRole } from "@prisma/client";
import { upload } from "../config/multer";

const router = Router();

// Editor+ can upload
const requireEditor = requireRole(UserRole.owner, UserRole.admin, UserRole.editor);

// Viewer+ can view
const requireViewer = requireRole(UserRole.owner, UserRole.admin, UserRole.editor, UserRole.viewer);

// Admin+ can delete
const requireAdmin = requireRole(UserRole.owner, UserRole.admin);

router.post(
  "/upload",
  requireEditor,
  upload.single("file"), // Multer middleware
  asyncHandler(fileController.uploadFile)
);

router.get(
  "/",
  requireViewer,
  asyncHandler(fileController.listFiles)
);

router.get(
  "/:id/download",
  requireViewer,
  asyncHandler(fileController.downloadFile)
);

router.get(
  "/:id/status",
  requireViewer,
  asyncHandler(fileController.getFileStatus)
);

router.delete(
  "/:id",
  requireAdmin,
  asyncHandler(fileController.deleteFile)
);

export default router;
