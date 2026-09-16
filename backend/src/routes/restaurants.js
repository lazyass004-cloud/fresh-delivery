import express from 'express';
import {auth,  requireRole} from '../middleware/auth.js';
import restaurantController from '../controllers/restaurantController.js';

const router = express.Router();

// GET
router.get('/', restaurantController.getAllRestaurants);
router.get('/nearby', restaurantController.getNearbyRestaurants);
router.get('/search', restaurantController.searchRestaurants);
router.get('/:id', restaurantController.getRestaurantById);
router.get('/:id/menu', restaurantController.getRestaurantMenu);

// POST
router.post('/', auth, requireRole('restaurant_owner', 'admin'), restaurantController.createRestaurant);

// PATCH
router.patch('/:id', auth, requireRole('restaurant_owner', 'admin'), restaurantController.updateRestaurant);
router.patch('/:id/open', auth, requireRole('restaurant_owner', 'admin'), restaurantController.toggleRestaurantOpenStatus);

export default router;