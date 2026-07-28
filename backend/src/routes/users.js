import express from 'express';
import userController from'../controllers/userController.js';

const router = express.Router();

// ============================================================
// ПОЛУЧЕНИЕ ПОЛЬЗОВАТЕЛЕЙ
// ============================================================

// GET 
router.get('/', userController.getAllUsers);
router.get('/:id', userController.getUserById);
router.get('/email/:email', userController.getUserByEmail);
router.get('/couriers', userController.getAllCouriers);
router.get('/couriers/nearby', userController.getNearbyCouriers);

// ============================================================
// АУТЕНТИФИКАЦИЯ И РЕГИСТРАЦИЯ
// ============================================================

// POST 
router.post('/register', userController.registerUser);
router.post('/register/courier', userController.registerCourier);
router.post('/register/owner', userController.registerRestaurantOwner);
router.post('/login', userController.loginUser);

// ============================================================
// ОБНОВЛЕНИЕ ДАННЫХ
// ============================================================

// PATCH 
router.patch('/:id', userController.updateUser);
router.patch('/:id/location', userController.updateCourierLocation);
router.patch('/:id/availability', userController.toggleCourierAvailability);

export default router;