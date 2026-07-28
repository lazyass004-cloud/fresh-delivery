import express from 'express';
import orderController from'../controllers/orderController.js';

const router = express.Router();

// GET
router.get('/', orderController.getAllOrders);
router.get('/user/:userId', orderController.getOrdersByUser);
router.get('/restaurant/:restaurantId', orderController.getOrdersByRestaurant);
router.get('/courier/:courierId', orderController.getCourierOrders);
router.get('/:id', orderController.getOrderById);

// POST
router.post('/', orderController.createOrder);
router.post('/:id/assign', orderController.assignCourier);
router.post('/:id/deliver', orderController.markAsDelivered);
router.post('/:id/cancel', orderController.cancelOrder);

// PATCH
router.patch('/:id/status', orderController.updateOrderStatus);

export default router;