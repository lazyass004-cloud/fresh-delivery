import userModel from "../models/userModel.js";
import jwt from "jsonwebtoken";

// ============================================================
// ОБРАБОТКА ОШИБОК ДУБЛИКАТОВ
// ============================================================
function handleDuplicateKeyError(error, res) {
  if (error.code === "23505") {
    if (error.constraint === "users_email_key") {
      res.status(409).json({
        success: false,
        error: "Пользователь с таким email уже существует",
      });
      return true; // Ошибка обработана
    } else if (error.constraint === "users_phone_key") {
      res.status(409).json({
        success: false,
        error: "Пользователь с таким номером телефона уже существует",
      });
      return true; // Ошибка обработана
    }
    res.status(409).json({
      success: false,
      error: "Пользователь с такими данными уже существует",
    });
    return true; // Ошибка обработана
  }
  return false; // Ошибка не обработана
}

// ============================================================
// РЕГИСТРАЦИЯ (принимаем пароль, а не хеш)
// ============================================================

// POST /api/users/register
async function registerUser(req, res) {
  
    const { email, phone, password, full_name } = req.body;

    // Хеширование происходит внутри модели!
    const user = await userModel.createUser({
      email,
      phone,
      password, // ← передаём чистый пароль
      full_name,
      role: "customer",
    });

    res.status(201).json({
      success: true,
      message: "Пользователь успешно зарегистрирован",
      data: user,
    });
  
}

// ============================================================
// ЛОГИН
// ============================================================

// POST /api/users/login
async function loginUser(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: "Email и пароль обязательны",
      });
    }

    const user = await userModel.loginUser(email, password);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: "Неверный email или пароль",
      });
    }

    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      success: true,
      message: "Вход выполнен успешно",
      token,
      data: user,
    });
  } catch (error) {
    console.error("Ошибка входа:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при входе в систему",
    });
  }
}

// ============================================================
// ПОЛУЧЕНИЕ ПОЛЬЗОВАТЕЛЕЙ
// ============================================================

// GET /api/users
async function getAllUsers(req, res) {
  try {
    const users = await userModel.getAllUsers();
    res.json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    console.error("Ошибка получения пользователей:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при плучении списка пользователей",
    });
  }
}

// GET /api/users/:id
async function getUserById(req, res) {
  try {
    const user = await userModel.getUserById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: "Пользователь не найден",
      });
    }
    const isAdmin = req.user.role === "admin";

    const isCurrentUser = user.id === req.user.userId;

    if (!isAdmin && !isCurrentUser) {
      return res.status(403).json({
        success: false,
        error: "Нет прав для просмотра этого профиля",
      });
    }
    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error("Ошибка получения пользователя:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при получении пользователя",
    });
  }
}

// GET /api/users/email/:email
async function getUserByEmail(req, res) {
  try {
    const user = await userModel.getUserByEmail(req.params.email);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: "Пользователь не найден",
      });
    }
    // Убираем пароль из ответа
    delete user.password_hash;
    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error("Ошибка получения пользователя:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при получении пользователя",
    });
  }
}

// userController.js

// ============================================================
// РЕГИСТРАЦИЯ КУРЬЕРА
// ============================================================

async function registerCourier(req, res) {
  try {
    const {
      email,
      phone,
      password,
      full_name,
      vehicle_type,
      current_latitude,
      current_longitude,
    } = req.body;

    if (!email || !password || !full_name) {
      return res.status(400).json({
        success: false,
        error: "Email, пароль и имя обязательны",
      });
    }

    const courier = await userModel.createCourier({
      email,
      phone,
      password,
      full_name,
      vehicle_type,
      current_latitude,
      current_longitude,
    });

    res.status(201).json({
      success: true,
      message: "Курьер успешно зарегистрирован",
      data: courier,
    });
  } catch (error) {
    if (handleDuplicateKeyError(error, res)) {
      return; // Ошибка уже обработана
    }
    console.error("Ошибка регистрации курьера:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при регистрации курьера",
    });
  }
}

// PATCH /api/users/:id
async function updateUser(req, res) {
  try {
    const { full_name, phone } = req.body;
    const isAdmin = req.user.role === "admin";

    const isCurrentUser = req.user.userId === req.params.id;

    if (!isAdmin && !isCurrentUser) {
      return res.status(403).json({
        success: false,
        error: "Нет прав для просмотра этого профиля",
      });
    }
    const user = await userModel.updateUser(req.params.id, {
      full_name,
      phone,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "Пользователь не найден",
      });
    }

    res.json({
      success: true,
      message: "Профиль обновлён",
      data: user,
    });
  } catch (error) {
    if (handleDuplicateKeyError(error, res)) {
      return; // Ошибка уже обработана
    }
    console.error("Ошибка обновления пользователя:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при обновлении профиля",
    });
  }
}

// ============================================================
// ОБНОВЛЕНИЕ МЕСТОПОЛОЖЕНИЯ КУРЬЕРА
// ============================================================

// PATCH /api/users/:id/location
async function updateCourierLocation(req, res) {
  try {
    const { latitude, longitude } = req.body;

    const isAdmin = req.user.role === "admin";

    const isCurrentCourier =
      req.user.role === "courier" && req.user.userId === req.params.id;

    if (!isAdmin && !isCurrentCourier) {
      return res.status(403).json({
        success: false,
        error: "Нет прав для изменения данных этого курьера",
      });
    }

    if (latitude === undefined || longitude === undefined) {
      return res.status(400).json({
        success: false,
        error: "Параметры latitude и longitude обязательны",
      });
    }

    const user = await userModel.updateCourierLocation(
      req.params.id,
      latitude,
      longitude
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "Курьер не найден",
      });
    }

    res.json({
      success: true,
      message: "Местоположение обновлено",
      data: user,
    });
  } catch (error) {
    console.error("Ошибка обновления местоположения:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при обновлении местоположения",
    });
  }
}
// ============================================================
// РЕГИСТРАЦИЯ ВЛАДЕЛЬЦА РЕСТОРАНА
// ============================================================

async function registerRestaurantOwner(req, res) {
  try {
    const { email, phone, password, full_name } = req.body;

    if (!email || !password || !full_name) {
      return res.status(400).json({
        success: false,
        error: "Email, пароль и имя обязательны",
      });
    }

    const owner = await userModel.createRestaurantOwner({
      email,
      phone,
      password,
      full_name,
    });

    res.status(201).json({
      success: true,
      message: "Владелец ресторана успешно зарегистрирован",
      data: owner,
    });
  } catch (error) {
    if (handleDuplicateKeyError(error, res)) {
      return; // Ошибка уже обработана
    }
    console.error("Ошибка регистрации владельца:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при регистрации владельца ресторана",
    });
  }
}

// ============================================================
// КУРЬЕРЫ
// ============================================================

// GET /api/users/couriers
async function getAllCouriers(req, res) {
  try {
    const couriers = await userModel.getAllCouriers();
    res.json({
      success: true,
      count: couriers.length,
      data: couriers,
    });
  } catch (error) {
    console.error("Ошибка получения курьеров:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при получении списка курьеров",
    });
  }
}

// GET /api/users/couriers/nearby
async function getNearbyCouriers(req, res) {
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

    const couriers = await userModel.getNearbyCouriers(lat, lng, radius);
    res.json({
      success: true,
      count: couriers.length,
      data: couriers,
    });
  } catch (error) {
    console.error("Ошибка поиска курьеров:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при поиске курьеров",
    });
  }
}

// PATCH /api/users/:id/availability
async function toggleCourierAvailability(req, res) {
  try {
    const { is_available } = req.body;

    const isAdmin = req.user.role === "admin";

    const isCurrentCourier =
      req.user.role === "courier" && req.user.userId === req.params.id;

    if (!isAdmin && !isCurrentCourier) {
      return res.status(403).json({
        success: false,
        error: "Нет прав для изменения данных этого курьера",
      });
    }

    if (is_available === undefined) {
      return res.status(400).json({
        success: false,
        error: "Параметр is_available обязателен",
      });
    }

    const user = await userModel.toggleCourierAvailability(
      req.params.id,
      is_available
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "Курьер не найден",
      });
    }

    res.json({
      success: true,
      message: `Статус курьера изменён на ${
        is_available ? "доступен" : "недоступен"
      }`,
      data: user,
    });
  } catch (error) {
    console.error("Ошибка изменения статуса курьера:", error);
    res.status(500).json({
      success: false,
      error: "Ошибка при изменении статуса курьера",
    });
  }
}

// ============================================================
// ЭКСПОРТ
// ============================================================
export default {
  getAllUsers,
  getUserById,
  getUserByEmail,
  registerUser,
  registerCourier,
  registerRestaurantOwner,
  updateUser,
  updateCourierLocation,
  toggleCourierAvailability,
  getAllCouriers,
  getNearbyCouriers,
  loginUser,
};
