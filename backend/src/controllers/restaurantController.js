import restaurantModel from "../models/restaurantModel.js";
import menuModel from "../models/menuModel.js";
import { canManageRestaurant } from "../utils/access.js";

// ============================================================
// ПОЛУЧЕНИЕ РЕСТОРАНОВ
// ============================================================

// GET /api/restaurants
async function getAllRestaurants(req, res) {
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

  const [restaurants, total] = await Promise.all([
    restaurantModel.getAllRestaurants(limit, offset),
    restaurantModel.countRestaurants(),
  ]);

  res.json({
    success: true,
    count: restaurants.length,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    data: restaurants,
  });
}

// GET /api/restaurants/mine
async function getMyRestaurants(req, res) {
  const restaurants = await restaurantModel.getRestaurantsByOwner(
    req.user.userId
  );
  res.json({
    success: true,
    count: restaurants.length,
    data: restaurants,
  });
}

// GET /api/restaurants/:id
async function getRestaurantById(req, res) {
  const restaurant = await restaurantModel.getRestaurantById(req.params.id);
  if (!restaurant) {
    return res.status(404).json({
      success: false,
      error: "Ресторан не найден",
    });
  }
  res.json({
    success: true,
    data: restaurant,
  });
}

// GET /api/restaurants/nearby?lat=55.7558&lng=37.6173&radius=5
async function getNearbyRestaurants(req, res) {
  const lat = parseFloat(req.query.lat);
  const lng = parseFloat(req.query.lng);
  const radius = parseFloat(req.query.radius || 5);

  if (!lat || !lng) {
    return res.status(400).json({
      success: false,
      error: "Параметры lat и lng обязательны",
    });
  }

  const restaurants = await restaurantModel.getNearbyRestaurants(
    lat,
    lng,
    radius
  );
  res.json({
    success: true,
    count: restaurants.length,
    data: restaurants,
  });
}

// GET /api/restaurants/search?q=пицца
async function searchRestaurants(req, res) {
  const query = req.query.q;
  if (!query) {
    return res.status(400).json({
      success: false,
      error: "Параметр q обязателен",
    });
  }

  const restaurants = await restaurantModel.searchRestaurants(query);
  res.json({
    success: true,
    count: restaurants.length,
    data: restaurants,
  });
}

// GET /api/restaurants/:id/menu
async function getRestaurantMenu(req, res) {
  const menu = await menuModel.getMenuByRestaurantId(req.params.id);
  res.json({
    success: true,
    count: menu.length,
    data: menu,
  });
}

// ============================================================
// СОЗДАНИЕ И ОБНОВЛЕНИЕ РЕСТОРАНОВ
// ============================================================

// POST /api/restaurants
async function createRestaurant(req, res) {
  const {
    name,
    description,
    address,
    latitude,
    longitude,
    phone,
    cuisine_type,
    logo_url,
  } = req.body;

  const owner_id = req.user.userId; // Получаем ID владельца из токена

  // Проверяем обязательные поля
  if (!name || !address || latitude === undefined || longitude === undefined) {
    return res.status(400).json({
      success: false,
      error: "Обязательные поля: name, address, latitude, longitude",
    });
  }

  const restaurant = await restaurantModel.createRestaurant({
    owner_id,
    name,
    description,
    address,
    latitude,
    longitude,
    phone,
    cuisine_type,
    logo_url,
  });

  res.status(201).json({
    success: true,
    message: "Ресторан успешно создан",
    data: restaurant,
  });
}

// PATCH /api/restaurants/:id
async function updateRestaurant(req, res) {
  const { name, description, address, phone, cuisine_type, is_open } = req.body;

  const currentRestaurant = await restaurantModel.getRestaurantById(
    req.params.id
  );

  if (!currentRestaurant) {
    return res.status(404).json({
      success: false,
      error: "Ресторан не найден",
    });
  }

  if (!(await canManageRestaurant(req.user, currentRestaurant.id))) {
    return res.status(403).json({
      success: false,
      error: "Недостаточно прав для обновления ресторана",
    });
  }

  const restaurant = await restaurantModel.updateRestaurant(req.params.id, {
    name,
    description,
    address,
    phone,
    cuisine_type,
    is_open,
  });

  if (!restaurant) {
    return res.status(404).json({
      success: false,
      error: "Ресторан не найден",
    });
  }

  res.json({
    success: true,
    message: "Ресторан обновлён",
    data: restaurant,
  });
}

// PATCH /api/restaurants/:id/open
async function toggleRestaurantOpenStatus(req, res) {
  const currentRestaurant = await restaurantModel.getRestaurantById(
    req.params.id
  );

  if (!currentRestaurant) {
    return res.status(404).json({
      success: false,
      error: "Ресторан не найден",
    });
  }

  if (!(await canManageRestaurant(req.user, currentRestaurant.id))) {
    return res.status(403).json({
      success: false,
      error: "Нет прав для изменения этого ресторана",
    });
  }
  const { is_open } = req.body;

  if (is_open === undefined) {
    return res.status(400).json({
      success: false,
      error: "Параметр is_open обязателен",
    });
  }

  const restaurant = await restaurantModel.toggleRestaurantOpenStatus(
    req.params.id,
    is_open
  );

  if (!restaurant) {
    return res.status(404).json({
      success: false,
      error: "Ресторан не найден",
    });
  }

  res.json({
    success: true,
    message: `Ресторан ${is_open ? "открыт" : "закрыт"}`,
    data: restaurant,
  });
}

// ============================================================
// ЭКСПОРТ
// ============================================================
export default {
  getAllRestaurants,
  getRestaurantById,
  getNearbyRestaurants,
  searchRestaurants,
  getRestaurantMenu,
  createRestaurant,
  updateRestaurant,
  toggleRestaurantOpenStatus,
  getMyRestaurants,
};
