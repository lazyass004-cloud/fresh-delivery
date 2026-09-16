import restaurantModel from "../models/restaurantModel.js";
import menuModel from "../models/menuModel.js";
import orderModel from "../models/orderModel.js";

// ============================================================
// ПОЛУЧЕНИЕ РЕСТОРАНОВ
// ============================================================

// GET /api/restaurants
async function getAllRestaurants(req, res) {
  try {
    const restaurants = await restaurantModel.getAllRestaurants();
    res.json({
      success: true,
      count: restaurants.length,
      data: restaurants,
    });
  } catch (error) {
    console.error("Ошибка получения ресторанов:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при получении списка ресторанов",
    });
  }
}

// GET /api/restaurants/:id
async function getRestaurantById(req, res) {
  try {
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
  } catch (error) {
    console.error("Ошибка получения ресторана:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при получении ресторана",
    });
  }
}

// GET /api/restaurants/nearby?lat=55.7558&lng=37.6173&radius=5
async function getNearbyRestaurants(req, res) {
  try {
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
  } catch (error) {
    console.error("Ошибка поиска ресторанов:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при поиске ресторанов",
    });
  }
}

// GET /api/restaurants/search?q=пицца
async function searchRestaurants(req, res) {
  try {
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
  } catch (error) {
    console.error("Ошибка поиска ресторанов:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при поиске ресторанов",
    });
  }
}

// GET /api/restaurants/:id/menu
async function getRestaurantMenu(req, res) {
  try {
    const menu = await menuModel.getMenuByRestaurantId(req.params.id);
    res.json({
      success: true,
      count: menu.length,
      data: menu,
    });
  } catch (error) {
    console.error("Ошибка получения меню:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при получении меню",
    });
  }
}

// GET /api/restaurants/:id/orders
async function getRestaurantOrders(req, res) {
  try {
    // ✅ orderModel уже доступен в начале файла!
    const orders = await orderModel.getOrdersByRestaurantId(req.params.id);
    res.json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    console.error("Ошибка получения заказов ресторана:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при получении заказов ресторана",
    });
  }
}

// ============================================================
// СОЗДАНИЕ И ОБНОВЛЕНИЕ РЕСТОРАНОВ
// ============================================================

// POST /api/restaurants
async function createRestaurant(req, res) {
  try {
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
    if (
      !name ||
      !address ||
      latitude === undefined ||
      longitude === undefined
    ) {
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
  } catch (error) {
    console.error("Ошибка создания ресторана:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при создании ресторана",
    });
  }
}

// PATCH /api/restaurants/:id
async function updateRestaurant(req, res) {
  try {
    const { name, description, address, phone, cuisine_type, is_open } =
      req.body;

    const currentRestaurant = await restaurantModel.getRestaurantById(
      req.params.id
    );

    if (!currentRestaurant) {
      return res.status(404).json({
        success: false,
        error: "Ресторан не найден",
      });
    }

    const isAdmin = req.user.role === "admin";

    const isRestaurantOwner =
      req.user.role === "restaurant_owner" &&
      currentRestaurant.owner_id === req.user.userId;

    if (!isAdmin && !isRestaurantOwner) {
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
  } catch (error) {
    console.error("Ошибка обновления ресторана:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при обновлении ресторана",
    });
  }
}

// PATCH /api/restaurants/:id/open
async function toggleRestaurantOpenStatus(req, res) {
  try {
    const currentRestaurant = await restaurantModel.getRestaurantById(
      req.params.id
    );

    if (!currentRestaurant) {
      return res.status(404).json({
        success: false,
        error: "Ресторан не найден",
      });
    }

    const isAdmin = req.user.role === "admin";

    const isRestaurantOwner =
      req.user.role === "restaurant_owner" &&
      currentRestaurant.owner_id === req.user.userId;

    if (!isAdmin && !isRestaurantOwner) {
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
  } catch (error) {
    console.error("Ошибка изменения статуса ресторана:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при изменении статуса ресторана",
    });
  }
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
  getRestaurantOrders,
  createRestaurant,
  updateRestaurant,
  toggleRestaurantOpenStatus,
};
