import express from "express";
import menuController from "../controllers/menuController.js";
import { auth, requireRole } from "../middleware/auth.js";
import { validate, validateUuid } from "../middleware/validate.js";
import { menuSchema, updateMenuSchema } from "../schemas/menuSchemas.js";

const router = express.Router();

// GET
router.get("/search", menuController.searchMenuItems);
router.get("/popular", menuController.getPopularMenuItems);
router.get("/:id", validateUuid("id"), menuController.getMenuItemById);

// POST
router.post(
  "/",
  auth,
  requireRole("restaurant_owner", "admin"),
  validate(menuSchema),
  menuController.createMenuItem
);

// PATCH
router.patch(
  "/:id",
  auth,
  requireRole("restaurant_owner", "admin"),
  validateUuid("id"),
  validate(updateMenuSchema),
  menuController.updateMenuItem
);
router.patch(
  "/:id/availability",
  auth,
  requireRole("restaurant_owner", "admin"),
  validateUuid("id"),
  menuController.toggleMenuItemAvailability
);

// DELETE
router.delete(
  "/:id",
  auth,
  requireRole("restaurant_owner", "admin"),
  validateUuid("id"),
  menuController.deleteMenuItem
);

export default router;
