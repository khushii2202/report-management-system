import { Router } from "express";
import { validateRequest } from "../utils/validateRequest";
import { asyncHandler } from "../utils/asyncHandler";
import {
  requireAdmin,
  requireOwner,
} from "../middlewares/requireRoleMiddleware";
import * as userController from "../controllers/userController";
import {
  listUsersSchema,
  inviteUserSchema,
  updateRoleSchema,
  userIdParamSchema,
} from "../validators/user.validator";

const router = Router();

router.get(
  "/",
  requireAdmin,
  validateRequest(listUsersSchema),
  asyncHandler(userController.listUsers),
);

router.post(
  "/invite",
  requireAdmin,
  validateRequest(inviteUserSchema),
  asyncHandler(userController.inviteUser),
);

router.patch(
  "/:id/role",
  requireOwner,
  validateRequest(updateRoleSchema),
  asyncHandler(userController.updateUserRole),
);

// We use userIdParamSchema for params validation since it just validates ID
router.post(
  "/:id/transfer-ownership",
  requireOwner,
  validateRequest(userIdParamSchema),
  asyncHandler(userController.transferOwnership),
);

export default router;
