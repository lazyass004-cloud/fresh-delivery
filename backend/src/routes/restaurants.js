import express from 'express';
import restaurantController from '../controllers/restaurantController.js';

const router = express.Router();

// GET
router.get('/', restaurantController.getAllRestaurants);
router.get('/nearby', restaurantController.getNearbyRestaurants);
router.get('/search', restaurantController.searchRestaurants);
router.get('/:id', restaurantController.getRestaurantById);
router.get('/:id/menu', restaurantController.getRestaurantMenu);
router.get('/:id/orders', restaurantController.getRestaurantOrders);

// POST
router.post('/', restaurantController.createRestaurant);

// PATCH
router.patch('/:id', restaurantController.updateRestaurant);
router.patch('/:id/open', restaurantController.toggleRestaurantOpenStatus);

export default router;