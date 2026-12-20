import express from "express";
import orderController from "../controllers/orderController.js";
import groceryOrderController from "../controllers/groceryOrderController.js";
import { auth, requireRole } from "../middleware/auth.js";
import { validate, validateUuid } from "../middleware/validate.js";
import {
  createOrderSchema,
  createGroceryOrderSchema,
} from "../schemas/orderSchemas.js";

const router = express.Router();

// GET
router.get(
  "/",
  auth,
  requireRole("admin", "restaurant_owner"),
  orderController.getAllOrders
);
router.get(
  "/user/:userId",
  auth,
  validateUuid("userId"),
  orderController.getOrdersByUser
);
router.get(
  "/restaurant/:restaurantId",
  auth,
  validateUuid("restaurantId"),
  orderController.getOrdersByRestaurant
);
router.get(
  "/courier/:courierId",
  auth,
  validateUuid("courierId"),
  orderController.getCourierOrders
);
router.get(
  "/grocery",
  auth,
  requireRole("admin"),
  groceryOrderController.getGroceryOrders
);
router.get("/:id", auth, validateUuid("id"), orderController.getOrderById);

// POST
router.post(
  "/",
  auth,
  requireRole("customer", "admin", "restaurant_owner"),
  validate(createOrderSchema),
  orderController.createOrder
);
router.post(
  "/:id/assign",
  auth,
  validateUuid("id"),
  orderController.assignCourier
);
router.post(
  "/:id/deliver",
  auth,
  validateUuid("id"),
  orderController.markAsDelivered
);
router.post(
  "/:id/start-delivery",
  auth,
  validateUuid("id"),
  orderController.startDelivery
);
router.post(
  "/:id/cancel",
  auth,
  validateUuid("id"),
  orderController.cancelOrder
);
router.post(
  "/grocery",
  auth,
  requireRole("customer"),
  validate(createGroceryOrderSchema),
  groceryOrderController.createGroceryOrder
);
// PATCH
router.patch(
  "/:id/status",
  auth,
  requireRole("admin", "restaurant_owner"),
  validateUuid("id"),
  orderController.updateOrderStatus
);

export default router;
