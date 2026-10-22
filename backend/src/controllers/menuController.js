import menuModel from "../models/menuModel.js";
import restaurantModel from "../models/restaurantModel.js";
import { canManageRestaurant } from "../utils/access.js";
import { AppError } from "../utils/AppError.js";

const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 10;

// ============================================================
// ПОЛУЧЕНИЕ МЕНЮ
// ============================================================

// GET /api/menu/:id
async function getMenuItemById(req, res) {
  const item = await menuModel.getMenuItemById(req.params.id);
  if (!item) {
    throw new AppError(404, "Блюдо не найдено");
  }
  res.json({
    success: true,
    data: item,
  });
}

// GET /api/menu/search?q=пицца
async function searchMenuItems(req, res) {
  const query = req.query.q;
  if (!query) {
    return res.status(400).json({
      success: false,
      error: "Параметр q обязателен",
    });
  }

  const items = await menuModel.searchMenuItems(query);
  res.json({
    success: true,
    count: items.length,
    data: items,
  });
}

// GET /api/menu/popular?limit=10
async function getPopularMenuItems(req, res) {
  const limit = Math.min(
    Math.max(parseInt(req.query.limit, 10) || DEFAULT_LIMIT, 1),
    MAX_LIMIT
  );
  const items = await menuModel.getPopularMenuItems(limit);
  res.json({
    success: true,
    count: items.length,
    data: items,
  });
}

// ============================================================
// УПРАВЛЕНИЕ МЕНЮ
// ============================================================

// POST /api/menu
async function createMenuItem(req, res) {
  const {
    restaurant_id,
    name,
    description,
    price,
    category,
    image_url,
    preparation_time_minutes,
  } = req.body;

  // Проверяем обязательные поля
  if (!restaurant_id || !name || price === undefined || !category) {
    return res.status(400).json({
      success: false,
      error: "Обязательные поля: restaurant_id, name, price, category",
    });
  }

  const restaurant = await restaurantModel.getRestaurantById(restaurant_id);

  if (!restaurant) {
    return res.status(404).json({
      success: false,
      error: "Ресторан не найден",
    });
  }

  if (!(await canManageRestaurant(req.user, restaurant.id))) {
    return res.status(403).json({
      success: false,
      error: "Нет прав для изменения этого ресторана",
    });
  }

  const item = await menuModel.createMenuItem({
    restaurant_id,
    name,
    description,
    price,
    category,
    image_url,
    preparation_time_minutes,
  });

  res.status(201).json({
    success: true,
    message: "Блюдо добавлено в меню",
    data: item,
  });
}

// PATCH /api/menu/:id
async function updateMenuItem(req, res) {
  const menuItem = await menuModel.getMenuItemById(req.params.id);

  if (!menuItem) {
    return res.status(404).json({
      success: false,
      error: "Блюдо не найдено",
    });
  }

  const restaurant = await restaurantModel.getRestaurantById(
    menuItem.restaurant_id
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
      error: "Нет прав для изменения этого ресторана",
    });
  }

  const {
    name,
    description,
    price,
    category,
    image_url,
    is_available,
    preparation_time_minutes,
  } = req.body;

  const item = await menuModel.updateMenuItem(req.params.id, {
    name,
    description,
    price,
    category,
    image_url,
    is_available,
    preparation_time_minutes,
  });

  if (!item) {
    return res.status(404).json({
      success: false,
      error: "Блюдо не найдено",
    });
  }

  res.json({
    success: true,
    message: "Блюдо обновлено",
    data: item,
  });
}

// PATCH /api/menu/:id/availability
async function toggleMenuItemAvailability(req, res) {
  const menuItem = await menuModel.getMenuItemById(req.params.id);

  if (!menuItem) {
    return res.status(404).json({
      success: false,
      error: "Блюдо не найдено",
    });
  }

  const restaurant = await restaurantModel.getRestaurantById(
    menuItem.restaurant_id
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
      error: "Нет прав для изменения этого ресторана",
    });
  }

  const { is_available } = req.body;

  if (is_available === undefined) {
    return res.status(400).json({
      success: false,
      error: "Параметр is_available обязателен",
    });
  }

  const item = await menuModel.toggleMenuItemAvailability(
    req.params.id,
    is_available
  );

  if (!item) {
    return res.status(404).json({
      success: false,
      error: "Блюдо не найдено",
    });
  }

  res.json({
    success: true,
    message: `Блюдо ${is_available ? "доступно" : "недоступно"}`,
    data: item,
  });
}

// DELETE /api/menu/:id
async function deleteMenuItem(req, res) {
  const menuItem = await menuModel.getMenuItemById(req.params.id);

  if (!menuItem) {
    return res.status(404).json({
      success: false,
      error: "Блюдо не найдено",
    });
  }

  const restaurant = await restaurantModel.getRestaurantById(
    menuItem.restaurant_id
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
      error: "Нет прав для изменения этого ресторана",
    });
  }

  // Вместо физического удаления делаем недоступным
  const item = await menuModel.toggleMenuItemAvailability(req.params.id, false);

  if (!item) {
    return res.status(404).json({
      success: false,
      error: "Блюдо не найдено",
    });
  }

  res.json({
    success: true,
    message: "Блюдо удалено из меню (отмечено как недоступное)",
    data: item,
  });
}

// ============================================================
// ЭКСПОРТ
// ============================================================
export default {
  getMenuItemById,
  searchMenuItems,
  getPopularMenuItems,
  createMenuItem,
  updateMenuItem,
  toggleMenuItemAvailability,
  deleteMenuItem,
};
