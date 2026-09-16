import express from "express";
import menuController from "../controllers/menuController.js";
import { auth, requireRole } from "../middleware/auth.js";

const router = express.Router();

// GET
router.get("/search", menuController.searchMenuItems);
router.get("/popular", menuController.getPopularMenuItems);
router.get("/:id", menuController.getMenuItemById);

// POST
router.post(
  "/",
  auth,
  requireRole("restaurant_owner", "admin"),
  menuController.createMenuItem
);

// PATCH
router.patch(
  "/:id",
  auth,
  requireRole("restaurant_owner", "admin"),
  menuController.updateMenuItem
);
router.patch(
  "/:id/availability",
  auth,
  requireRole("restaurant_owner", "admin"),
  menuController.toggleMenuItemAvailability
);

// DELETE
router.delete(
  "/:id",
  auth,
  requireRole("restaurant_owner", "admin"),
  menuController.deleteMenuItem
);

export default router;
