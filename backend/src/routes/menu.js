import express from 'express';
import menuController from '../controllers/menuController.js';

const router = express.Router();

// GET
router.get('/search', menuController.searchMenuItems);
router.get('/popular', menuController.getPopularMenuItems);
router.get('/:id', menuController.getMenuItemById);

// POST
router.post('/', menuController.createMenuItem);

// PATCH
router.patch('/:id', menuController.updateMenuItem);
router.patch('/:id/availability', menuController.toggleMenuItemAvailability);

// DELETE
router.delete('/:id', menuController.deleteMenuItem);

export default router;