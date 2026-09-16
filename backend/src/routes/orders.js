import express from "express";
import orderController from "../controllers/orderController.js";
import { auth, requireRole } from "../middleware/auth.js";

const router = express.Router();

// GET
router.get("/", auth, requireRole("admin"), orderController.getAllOrders);
router.get("/user/:userId", auth, orderController.getOrdersByUser);
router.get(
  "/restaurant/:restaurantId",
  auth,
  orderController.getOrdersByRestaurant
);
router.get("/courier/:courierId", auth, orderController.getCourierOrders);
router.get("/:id", auth, orderController.getOrderById);

// POST
router.post(
  "/",
  auth,
  requireRole("customer", "admin"),
  orderController.createOrder
);
router.post("/:id/assign", auth, orderController.assignCourier);
router.post("/:id/deliver", auth, orderController.markAsDelivered);
router.post("/:id/cancel", auth, orderController.cancelOrder);

// PATCH
router.patch(
  "/:id/status",
  auth,
  requireRole("admin"),
  orderController.updateOrderStatus
);

export default router;
