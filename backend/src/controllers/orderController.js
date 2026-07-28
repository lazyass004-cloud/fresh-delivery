import orderModel from '../models/orderModel.js';
import courierModel from '../models/courierModel.js';
import restaurantModel from '../models/restaurantModel.js';

// ============================================================
// ПОЛУЧЕНИЕ ЗАКАЗОВ
// ============================================================

// GET /api/orders
async function getAllOrders(req, res) {
  try {
    const orders = await orderModel.getAllOrdersWithDetails();
    res.json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    console.error('Ошибка получения заказов:', error);
    res.status(500).json({
      success: false,
      error: 'Ошибка при получении списка заказов'
    });
  }
}

// GET /api/orders/:id
async function getOrderById(req, res) {
  try {
    const order = await orderModel.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Заказ не найден'
      });
    }
    res.json({
      success: true,
      data: order
    });
  } catch (error) {
    console.error('Ошибка получения заказа:', error);
    res.status(500).json({
      success: false,
      error: 'Ошибка при получении заказа'
    });
  }
}

// GET /api/orders/user/:userId
async function getOrdersByUser(req, res) {
  try {
    const orders = await orderModel.getOrdersByUserId(req.params.userId);
    res.json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    console.error('Ошибка получения заказов пользователя:', error);
    res.status(500).json({
      success: false,
      error: 'Ошибка при получении заказов пользователя'
    });
  }
}

// GET /api/orders/restaurant/:restaurantId
async function getOrdersByRestaurant(req, res) {
  try {
    const orders = await orderModel.getOrdersByRestaurantId(req.params.restaurantId);
    res.json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    console.error('Ошибка получения заказов ресторана:', error);
    res.status(500).json({
      success: false,
      error: 'Ошибка при получении заказов ресторана'
    });
  }
}

// GET /api/orders/courier/:courierId
async function getCourierOrders(req, res) {
  try {
    const orders = await courierModel.getCourierActiveOrders(req.params.courierId);
    res.json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    console.error('Ошибка получения заказов курьера:', error);
    res.status(500).json({
      success: false,
      error: 'Ошибка при получении заказов курьера'
    });
  }
}

// ============================================================
// СОЗДАНИЕ ЗАКАЗА
// ============================================================

// POST /api/orders
async function createOrder(req, res) {
  try {
    const orderData = req.body;

    // Проверяем обязательные поля
    if (!orderData.user_id || !orderData.restaurant_id || !orderData.delivery_address) {
      return res.status(400).json({
        success: false,
        error: 'Обязательные поля: user_id, restaurant_id, delivery_address'
      });
    }

    if (!orderData.items || orderData.items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Заказ должен содержать хотя бы одну позицию'
      });
    }

    // Проверяем, что ресторан работает
    const restaurant = await restaurantModel.getRestaurantById(orderData.restaurant_id);
    if (!restaurant || !restaurant.is_open) {
      return res.status(400).json({
        success: false,
        error: 'Ресторан в данный момент не принимает заказы'
      });
    }

    const order = await orderModel.createOrder(orderData);
    res.status(201).json({
      success: true,
      message: 'Заказ успешно создан',
      data: order
    });
  } catch (error) {
    console.error('Ошибка создания заказа:', error);
    res.status(500).json({
      success: false,
      error: 'Ошибка при создании заказа'
    });
  }
}

// ============================================================
// ОБНОВЛЕНИЕ СТАТУСА ЗАКАЗА
// ============================================================

// PATCH /api/orders/:id/status
async function updateOrderStatus(req, res) {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'delivering', 'delivered', 'cancelled'];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Некорректный статус. Допустимые статусы: ' + validStatuses.join(', ')
      });
    }

    const order = await orderModel.updateOrderStatus(req.params.id, status);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Заказ не найден'
      });
    }

    res.json({
      success: true,
      message: 'Статус заказа обновлён',
      data: order
    });
  } catch (error) {
    console.error('Ошибка обновления статуса:', error);
    res.status(500).json({
      success: false,
      error: 'Ошибка при обновлении статуса заказа'
    });
  }
}

// ============================================================
// НАЗНАЧЕНИЕ КУРЬЕРА
// ============================================================

// POST /api/orders/:id/assign
async function assignCourier(req, res) {
  try {
    // Получаем заказ
    const order = await orderModel.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Заказ не найден'
      });
    }

    // Проверяем, что заказ в статусе "ready"
    if (order.status !== 'ready') {
      return res.status(400).json({
        success: false,
        error: 'Заказ должен быть в статусе "ready" для назначения курьера'
      });
    }

    // Получаем координаты ресторана
    const restaurant = await restaurantModel.getRestaurantById(order.restaurant_id);
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        error: 'Ресторан не найден'
      });
    }

    // Находим ближайшего курьера
    const courier = await courierModel.findAvailableCourier(
      restaurant.latitude,
      restaurant.longitude
    );

    if (!courier) {
      return res.status(404).json({
        success: false,
        error: 'Нет доступных курьеров поблизости'
      });
    }

    // Назначаем курьера
    const updatedOrder = await orderModel.assignCourierToOrder(req.params.id, courier.id);

    res.json({
      success: true,
      message: 'Курьер назначен на заказ',
      data: {
        order: updatedOrder,
        courier: courier
      }
    });
  } catch (error) {
    console.error('Ошибка назначения курьера:', error);
    res.status(500).json({
      success: false,
      error: 'Ошибка при назначении курьера'
    });
  }
}

// ============================================================
// СТАТУСЫ ДОСТАВКИ
// ============================================================

// POST /api/orders/:id/deliver
async function markAsDelivered(req, res) {
  try {
    const order = await orderModel.markOrderAsDelivered(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Заказ не найден'
      });
    }

    // Освобождаем курьера (делаем его доступным для новых заказов)
    if (order.courier_id) {
      const userModel = require('../models/userModel.js');
      await userModel.toggleCourierAvailability(order.courier_id, true);
    }

    res.json({
      success: true,
      message: 'Заказ отмечен как доставленный',
      data: order
    });
  } catch (error) {
    console.error('Ошибка отметки доставки:', error);
    res.status(500).json({
      success: false,
      error: 'Ошибка при отметке заказа как доставленного'
    });
  }
}

// POST /api/orders/:id/cancel
async function cancelOrder(req, res) {
  try {
    const { reason } = req.body;

    const order = await orderModel.updateOrderStatus(req.params.id, 'cancelled');

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Заказ не найден'
      });
    }

    // Если был назначен курьер, освобождаем его
    if (order.courier_id) {
      const userModel = require('../models/userModel.js');
      await userModel.toggleCourierAvailability(order.courier_id, true);
    }

    res.json({
      success: true,
      message: 'Заказ отменён',
      data: {
        order: order,
        reason: reason || 'Не указана причина'
      }
    });
  } catch (error) {
    console.error('Ошибка отмены заказа:', error);
    res.status(500).json({
      success: false,
      error: 'Ошибка при отмене заказа'
    });
  }
}

// ============================================================
// ЭКСПОРТ
// ============================================================
export default {
  getAllOrders,
  getOrderById,
  getOrdersByUser,
  getOrdersByRestaurant,
  getCourierOrders,
  createOrder,
  updateOrderStatus,
  assignCourier,
  markAsDelivered,
  cancelOrder
};