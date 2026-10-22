import express from "express";
import userController from "../controllers/userController.js";
import { auth, requireRole } from "../middleware/auth.js";
import { registerSchema } from "../schemas/userSchemas.js";
import { locationSchema } from "../schemas/locationSchemas.js";
import { validate, validateUuid } from "../middleware/validate.js";
import { loginLimiter, registerLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

// ============================================================
// ПОЛУЧЕНИЕ ПОЛЬЗОВАТЕЛЕЙ
// ============================================================

// GET
router.get("/", auth, requireRole("admin"), userController.getAllUsers);

router.get(
  "/couriers",
  auth,
  requireRole("admin"),
  userController.getAllCouriers
);

router.get(
  "/couriers/nearby",
  auth,
  requireRole("admin"),
  userController.getNearbyCouriers
);

router.get(
  "/email/:email",
  auth,
  requireRole("admin"),
  userController.getUserByEmail
);

router.get("/:id", auth, validateUuid("id"), userController.getUserById);

// ============================================================
// АУТЕНТИФИКАЦИЯ И РЕГИСТРАЦИЯ
// ============================================================

// POST
router.post(
  "/register",
  registerLimiter,
  validate(registerSchema),
  userController.registerUser
);
router.post(
  "/register/courier",
  auth,
  requireRole("admin"),
  userController.registerCourier
);
router.post(
  "/register/owner",
  auth,
  requireRole("admin"),
  userController.registerRestaurantOwner
);
router.post("/login", loginLimiter, userController.loginUser);

// ============================================================
// ОБНОВЛЕНИЕ ДАННЫХ
// ============================================================

// PATCH
router.patch("/:id", auth, validateUuid("id"), userController.updateUser);
router.patch(
  "/:id/location",
  auth,
  requireRole("courier", "admin"),
  validateUuid("id"),
  validate(locationSchema),
  userController.updateCourierLocation
);
router.patch(
  "/:id/availability",
  auth,
  requireRole("courier", "admin"),
  validateUuid("id"),
  userController.toggleCourierAvailability
);

export default router;
