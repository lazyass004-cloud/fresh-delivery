import orderModel from "../models/orderModel.js";
import courierModel from "../models/courierModel.js";
import restaurantModel from "../models/restaurantModel.js";
import userModel from "../models/userModel.js";
import menuModel from "../models/menuModel.js";
import groceryOrderModel from "../models/groceryOrderModel.js";
import { canManageRestaurant } from "../utils/access.js";
import {
  canTransition,
  ORDER_STATUS,
  VALID_STATUSES,
  OWNER_ACCESSIBLE_STATUSES,
} from "../config/orderStatus.js";

function getPagination(req, res) {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 8);
  const offset = (page - 1) * limit;

  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 50 ||
    !Number.isSafeInteger(offset)
  ) {
    res.status(400).json({
      success: false,
      error: "page должен быть >= 1, limit — от 1 до 50",
    });
    return null;
  }

  return { page, limit, offset };
}

// ============================================================
// ПОЛУЧЕНИЕ ЗАКАЗОВ
// ============================================================

// GET /api/orders
async function getAllOrders(req, res) {
  const pagination = getPagination(req, res);
  if (!pagination) return;
  const { page, limit, offset } = pagination;
  const [orders, total] = await Promise.all([
    orderModel.getAllOrdersWithDetails(limit, offset),
    orderModel.countAllOrders(),
  ]);
  res.json({
    success: true,
    count: orders.length,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    data: orders,
  });
}

// GET /api/orders/:id
async function getOrderById(req, res) {
  const order = await orderModel.getOrderById(req.params.id);
  if (!order) {
    return res.status(404).json({
      success: false,
      error: "Заказ не найден",
    });
  }
  const isAdmin = req.user.role === "admin";
  const isCustomerOrder = order.user_id === req.user.userId;

  const isCourierOrder =
    req.user.role === "courier" && order.courier_id === req.user.userId;

  let isRestaurantOwner = false;

  if (req.user.role === "restaurant_owner") {
    const restaurant = await restaurantModel.getRestaurantById(
      order.restaurant_id
    );

    isRestaurantOwner = restaurant?.owner_id === req.user.userId;
  }

  if (!isAdmin && !isCustomerOrder && !isCourierOrder && !isRestaurantOwner) {
    return res.status(403).json({
      success: false,
      error: "Недостаточно прав для доступа к этому заказу",
    });
  }

  res.json({
    success: true,
    data: order,
  });
}

// GET /api/orders/user/:userId
async function getOrdersByUser(req, res) {
  const isAdmin = req.user.role === "admin";
  const isOwnOrders = req.user.userId === req.params.userId;

  if (!isAdmin && !isOwnOrders) {
    return res.status(403).json({
      success: false,
      error: "Недостаточно прав для доступа к заказам другого пользователя",
    });
  }

  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 8);

  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 50
  ) {
    return res.status(400).json({
      success: false,
      error:
        "Параметры page и limit должны быть положительными целыми числами, limit не более 50",
    });
  }
  const offset = (page - 1) * limit;
  if (!Number.isSafeInteger(offset)) {
    return res.status(400).json({
      success: false,
      error: "Слишком большой номер страницы",
    });
  }

  const [orders, total] = await Promise.all([
    orderModel.getOrdersByUserId(req.params.userId, limit, offset),
    orderModel.countOrdersByUserId(req.params.userId),
  ]);

  res.json({
    success: true,
    count: orders.length,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    data: orders,
  });
}

// GET /api/orders/restaurant/:restaurantId
async function getOrdersByRestaurant(req, res) {
  const restaurant = await restaurantModel.getRestaurantById(
    req.params.restaurantId
  );

  if (!restaurant) {
    return res.status(404).json({
      success: false,
      error: "Ресторан не найден",
    });
  }

  if (!(await canManageRestaurant(req.user, restaurant.id))) {
    return res.status(403).json({
      success: false,
      error: "Недостаточно прав для доступа к заказам этого ресторана",
    });
  }

  const pagination = getPagination(req, res);
  if (!pagination) return;
  const { page, limit, offset } = pagination;
  const [orders, total] = await Promise.all([
    orderModel.getOrdersByRestaurantId(req.params.restaurantId, limit, offset),
    orderModel.countOrdersByRestaurantId(req.params.restaurantId),
  ]);
  res.json({
    success: true,
    count: orders.length,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    data: orders,
  });
}

// GET /api/orders/courier/:courierId
async function getCourierOrders(req, res) {
  const isAdmin = req.user.role === "admin";

  const isOwnCourierOrders =
    req.user.role === "courier" && req.user.userId === req.params.courierId;

  if (!isAdmin && !isOwnCourierOrders) {
    return res.status(403).json({
      success: false,
      error: "Нет прав для просмотра заказов этого курьера",
    });
  }
  const orders = await courierModel.getCourierActiveOrders(
    req.params.courierId
  );
  res.json({
    success: true,
    count: orders.length,
    data: orders,
  });
}

// ============================================================
// СОЗДАНИЕ ЗАКАЗА
// ============================================================

// POST /api/orders
async function createOrder(req, res) {
  const orderData = {
    ...req.body,
    user_id: req.user.userId,
  };

  // Проверяем обязательные поля
  if (!orderData.restaurant_id || !orderData.delivery_address) {
    return res.status(400).json({
      success: false,
      error: "Обязательные поля: restaurant_id, delivery_address",
    });
  }

  if (!orderData.items || orderData.items.length === 0) {
    return res.status(400).json({
      success: false,
      error: "Заказ должен содержать хотя бы одну позицию",
    });
  }

  // Проверяем, что ресторан работает
  const restaurant = await restaurantModel.getRestaurantById(
    orderData.restaurant_id
  );
  if (!restaurant || !restaurant.is_open) {
    return res.status(400).json({
      success: false,
      error: "Ресторан в данный момент не принимает заказы",
    });
  }

  const verifiedItems = [];
  let totalAmount = 0;

  for (const requestedItem of orderData.items) {
    if (
      !requestedItem.menu_item_id ||
      !Number.isInteger(requestedItem.quantity) ||
      requestedItem.quantity <= 0
    ) {
      return res.status(400).json({
        success: false,
        error:
          "Каждая позиция заказа должна содержать menu_item_id и quantity > 0",
      });
    }

    const menuItem = await menuModel.getMenuItemById(
      requestedItem.menu_item_id
    );

    if (
      !menuItem ||
      menuItem.restaurant_id !== orderData.restaurant_id ||
      !menuItem.is_available
    ) {
      return res.status(400).json({
        success: false,
        error: "Блюдо недоступно или не принадлежит выбранному ресторану",
      });
    }

    const unitPrice = Number(menuItem.price);
    const totalPrice = unitPrice * requestedItem.quantity;

    totalAmount += totalPrice;

    verifiedItems.push({
      menu_item_id: menuItem.id,
      item_name: menuItem.name,
      item_description: menuItem.description,
      unit_price: unitPrice,
      quantity: requestedItem.quantity,
      total_price: totalPrice,
      special_instructions: requestedItem.special_instructions || null,
    });
  }

  const safeOrderData = {
    ...orderData,
    items: verifiedItems,
    total_amount: totalAmount,
    delivery_fee: 0,
    discount_amount: 0,
    final_amount: totalAmount,
  };

  const order = await orderModel.createOrder(safeOrderData);
  res.status(201).json({
    success: true,
    message: "Заказ успешно создан",
    data: order,
  });
}

// ============================================================
// ОБНОВЛЕНИЕ СТАТУСА ЗАКАЗА
// ============================================================

// PATCH /api/orders/:id/status
async function updateOrderStatus(req, res) {
  const { status } = req.body;

  if (!status || !VALID_STATUSES.includes(status)) {
    return res.status(400).json({
      success: false,
      error:
        "Некорректный статус. Допустимые статусы: " + VALID_STATUSES.join(", "),
    });
  }

  const currentOrder = await orderModel.getOrderById(req.params.id);

  if (!currentOrder) {
    return res.status(404).json({
      success: false,
      error: "Заказ не найден",
    });
  }
  const isAdmin = req.user.role === "admin";
  if (currentOrder.store_id) {
    if (!OWNER_ACCESSIBLE_STATUSES.includes(status) || !isAdmin) {
      return res.status(403).json({
        success: false,
        error: "Недостаточно прав для изменения статуса",
      });
    }
  } else {
    const restaurant = await restaurantModel.getRestaurantById(
      currentOrder.restaurant_id
    );
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        error: "Ресторан не найден",
      });
    }

    if (!(await canManageRestaurant(req.user, restaurant.id))) {
      return res.status(403).json({
        success: false,
        error: "Недостаточно прав для изменения статуса заказа",
      });
    }

    if (!OWNER_ACCESSIBLE_STATUSES.includes(status) && !isAdmin) {
      return res.status(403).json({
        success: false,
        error: "Владелец ресторана не может установить этот статус",
      });
    }
  }
  if (!canTransition(currentOrder.status, status)) {
    return res.status(400).json({
      success: false,
      error: `Невозможно изменить статус заказа с "${currentOrder.status}" на "${status}"`,
    });
  }

  const order = await orderModel.updateOrderStatus(
    req.params.id,
    status,
    currentOrder.status
  );

  if (!order) {
    return res.status(409).json({
      success: false,
      error: "Статус заказа уже изменён, обновите данные",
    });
  }

  res.json({
    success: true,
    message: "Статус заказа обновлён",
    data: order,
  });
}

// ============================================================
// НАЗНАЧЕНИЕ КУРЬЕРА
// ============================================================

// POST /api/orders/:id/assign
async function assignCourier(req, res) {
  // Получаем заказ
  const order = await orderModel.getOrderById(req.params.id);
  if (!order) {
    return res.status(404).json({
      success: false,
      error: "Заказ не найден",
    });
  }

  // Проверяем, что заказ в статусе "ready"
  if (order.status !== ORDER_STATUS.READY) {
    return res.status(400).json({
      success: false,
      error: 'Заказ должен быть в статусе "ready" для назначения курьера',
    });
  }
  const isAdmin = req.user.role === "admin";
  if (order.store_id) {
    if (!isAdmin) {
      return res.status(403).json({
        success: false,
        error: "Нет прав для назначения курьера",
      });
    }
  } else {
    // Получаем координаты ресторана
    const restaurant = await restaurantModel.getRestaurantById(
      order.restaurant_id
    );
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        error: "Ресторан не найден",
      });
    }

    if (!(await canManageRestaurant(req.user, restaurant.id))) {
      return res.status(403).json({
        success: false,
        error: "Нет прав для назначения курьера",
      });
    }
  }

  // Находим ближайшего курьера
  const courier = await courierModel.findAvailableCourier(
    order.pickup_latitude,
    order.pickup_longitude
  );

  if (!courier) {
    return res.status(404).json({
      success: false,
      error: "Нет доступных курьеров поблизости",
    });
  }

  // Назначаем курьера
  const updatedOrder = await orderModel.assignCourierToOrder(
    req.params.id,
    courier.id
  );

  // Заказ мог измениться, пока искали курьера: тогда курьера не занимаем
  if (!updatedOrder) {
    return res.status(409).json({
      success: false,
      error: "Не удалось назначить курьера. Возможно, заказ уже был назначен.",
    });
  }

  // Курьер теперь занят и недоступен для новых заказов
  await userModel.toggleCourierAvailability(courier.id, false);

  res.json({
    success: true,
    message: "Курьер назначен на заказ",
    data: {
      order: updatedOrder,
      courier: courier,
    },
  });
}

// ============================================================
// СТАТУСЫ ДОСТАВКИ
// ============================================================

// POST /api/orders/:id/deliver
async function markAsDelivered(req, res) {
  const currentOrder = await orderModel.getOrderById(req.params.id);

  if (!currentOrder) {
    return res.status(404).json({
      success: false,
      error: "Заказ не найден",
    });
  }

  const isAdmin = req.user.role === "admin";

  const isAssignedCourier =
    req.user.role === "courier" && currentOrder.courier_id === req.user.userId;

  if (!isAdmin && !isAssignedCourier) {
    return res.status(403).json({
      success: false,
      error: "Нет прав для завершения этого заказа",
    });
  }

  if (!canTransition(currentOrder.status, ORDER_STATUS.DELIVERED)) {
    return res.status(400).json({
      success: false,
      error: `Невозможно отметить заказ как доставленный из статуса "${currentOrder.status}"`,
    });
  }

  const order = await orderModel.markOrderAsDelivered(
    req.params.id,
    currentOrder.status
  );

  if (!order) {
    return res.status(409).json({
      success: false,
      error: "Статус заказа уже изменён, обновите данные",
    });
  }

  // Освобождаем курьера (делаем его доступным для новых заказов)
  if (order.courier_id) {
    await userModel.toggleCourierAvailability(order.courier_id, true);
  }

  res.json({
    success: true,
    message: "Заказ отмечен как доставленный",
    data: order,
  });
}

// POST /api/orders/:id/cancel
async function cancelOrder(req, res) {
  const { reason } = req.body;

  const currentOrder = await orderModel.getOrderById(req.params.id);

  if (!currentOrder) {
    return res.status(404).json({
      success: false,
      error: "Заказ не найден",
    });
  }

  const isAdmin = req.user.role === "admin";

  const isCustomerOrder =
    req.user.role === "customer" && currentOrder.user_id === req.user.userId;

  if (!isAdmin && !isCustomerOrder) {
    return res.status(403).json({
      success: false,
      error: "Нет прав для отмены этого заказа",
    });
  }

  if (!isAdmin && currentOrder.status !== ORDER_STATUS.PENDING) {
    return res.status(400).json({
      success: false,
      error: "Заказ можно отменить только до подтверждения рестораном",
    });
  }

  if (!canTransition(currentOrder.status, ORDER_STATUS.CANCELLED)) {
    return res.status(400).json({
      success: false,
      error: `Невозможно отменить заказ из статуса "${currentOrder.status}"`,
    });
  }

  const order = currentOrder.store_id
    ? await groceryOrderModel.cancelGroceryOrder(
        req.params.id,
        currentOrder.status
      )
    : await orderModel.updateOrderStatus(
        req.params.id,
        ORDER_STATUS.CANCELLED,
        currentOrder.status
      );

  if (!order) {
    return res.status(409).json({
      success: false,
      error: "Статус заказа уже изменён, обновите данные",
    });
  }

  // Если был назначен курьер, освобождаем его
  if (order.courier_id) {
    await userModel.toggleCourierAvailability(order.courier_id, true);
  }

  res.json({
    success: true,
    message: "Заказ отменён",
    data: {
      order: order,
      reason: reason || "Не указана причина",
    },
  });
}

// POST /api/orders/:id/start-delivery
async function startDelivery(req, res) {
  const currentOrder = await orderModel.getOrderById(req.params.id);

  if (!currentOrder) {
    return res.status(404).json({
      success: false,
      error: "Заказ не найден",
    });
  }

  const isAdmin = req.user.role === "admin";

  const isAssignedCourier =
    req.user.role === "courier" && currentOrder.courier_id === req.user.userId;

  if (!isAdmin && !isAssignedCourier) {
    return res.status(403).json({
      success: false,
      error: "Нет прав для начала доставки этого заказа",
    });
  }

  if (!canTransition(currentOrder.status, ORDER_STATUS.DELIVERING)) {
    return res.status(400).json({
      success: false,
      error: `Невозможно начать доставку из статуса "${currentOrder.status}"`,
    });
  }

  const order = await orderModel.updateOrderStatus(
    req.params.id,
    ORDER_STATUS.DELIVERING,
    currentOrder.status
  );

  if (!order) {
    return res.status(409).json({
      success: false,
      error: "Статус заказа уже изменён, обновите данные",
    });
  }

  res.json({
    success: true,
    message: "Заказ доставляется",
    data: order,
  });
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
  cancelOrder,
  startDelivery,
};
