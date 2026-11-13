import { query } from "../config/database.js";
import bcrypt from "bcrypt";

// ============================================================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ============================================================

// Хеширование пароля
async function hashPassword(password) {
  const saltRounds = 10; // Чем выше число, тем дольше хеширование
  return await bcrypt.hash(password, saltRounds);
}

// Проверка пароля
async function comparePassword(plainPassword, hashedPassword) {
  return await bcrypt.compare(plainPassword, hashedPassword);
}

// ============================================================
// БАЗОВЫЕ ЗАПРОСЫ (для всех пользователей)
// ============================================================

// Получить всех пользователей
async function getAllUsers() {
  const result = await query(`
    SELECT 
      id, email, phone, full_name, role, 
      vehicle_type, is_available,
      current_latitude, current_longitude,
      created_at
    FROM users
    ORDER BY created_at DESC
  `);
  return result.rows;
}

// Получить пользователя по ID
async function getUserById(id) {
  const result = await query(
    `SELECT 
      id, email, phone, full_name, role, 
      vehicle_type, is_available,
      current_latitude, current_longitude,
      created_at
     FROM users WHERE id = $1`,
    [id]
  );
  return result.rows[0];
}

// Получить пользователя по email
async function getUserByEmail(email) {
  const result = await query(`SELECT * FROM users WHERE email = $1`, [email]);
  return result.rows[0];
}

// ============================================================
// СОЗДАНИЕ ПОЛЬЗОВАТЕЛЕЙ
// ============================================================

// Создать обычного пользователя (customer)
async function createUser(userData) {
  const { email, phone, password, full_name, role = "customer" } = userData;

  const password_hash = await hashPassword(password);

  const result = await query(
    `INSERT INTO users (email, phone, password_hash, full_name, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, email, phone, full_name, role, created_at`,
    [email, phone, password_hash, full_name, role]
  );
  return result.rows[0];
}

// Создать курьера (с дополнительными полями)
async function createCourier(userData) {
  const {
    email,
    phone,
    password,
    full_name,
    vehicle_type,
    current_latitude,
    current_longitude,
  } = userData;

  const password_hash = await hashPassword(password);

  const result = await query(
    `INSERT INTO users (
      email, phone, password_hash, full_name, role, 
      vehicle_type, is_available, current_latitude, current_longitude
    ) VALUES ($1, $2, $3, $4, 'courier', $5, true, $6, $7)
    RETURNING id, email, phone, full_name, role, vehicle_type, is_available, 
              current_latitude, current_longitude, created_at`,
    [
      email,
      phone,
      password_hash,
      full_name,
      vehicle_type,
      current_latitude,
      current_longitude,
    ]
  );
  return result.rows[0];
}

// Создать владельца ресторана
async function createRestaurantOwner(userData) {
  const { email, phone, password, full_name } = userData;

  const password_hash = await hashPassword(password);

  const result = await query(
    `INSERT INTO users (email, phone, password_hash, full_name, role)
     VALUES ($1, $2, $3, $4, 'restaurant_owner')
     RETURNING id, email, phone, full_name, role, created_at`,
    [email, phone, password_hash, full_name]
  );
  return result.rows[0];
}

// ============================================================
// ОБНОВЛЕНИЕ ДАННЫХ
// ============================================================

// Обновить профиль пользователя
async function updateUser(id, userData) {
  const { full_name, phone } = userData;
  const result = await query(
    `UPDATE users 
     SET 
     full_name = COALESCE($1, full_name), phone = COALESCE($2, phone), updated_at = CURRENT_TIMESTAMP
     WHERE id = $3
     RETURNING id, email, phone, full_name, role, created_at, updated_at`,
    [full_name, phone, id]
  );
  return result.rows[0];
}

// Обновить местоположение курьера
async function updateCourierLocation(userId, latitude, longitude) {
  const result = await query(
    `UPDATE users 
     SET current_latitude = $1, 
         current_longitude = $2,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $3 AND role = 'courier'
     RETURNING id, full_name, current_latitude, current_longitude`,
    [latitude, longitude, userId]
  );
  return result.rows[0];
}

// Переключить статус доступности курьера
async function toggleCourierAvailability(userId, isAvailable) {
  const result = await query(
    `UPDATE users 
     SET is_available = $1, updated_at = CURRENT_TIMESTAMP
     WHERE id = $2 AND role = 'courier'
     RETURNING id, full_name, is_available`,
    [isAvailable, userId]
  );
  return result.rows[0];
}

// ============================================================
// ПОИСК КУРЬЕРОВ
// ============================================================

// Найти ближайших свободных курьеров
async function getNearbyCouriers(lat, lng, radiusKm = 5) {
  const result = await query(
    ` SELECT * FROM(
        SELECT 
        id, full_name, phone, vehicle_type, 
        current_latitude, current_longitude,
        (6371 * acos (GREATEST(-1, LEAST( 1,
          cos(radians($1)) * cos(radians(current_latitude)) * 
          cos(radians(current_longitude) - radians($2)) + 
          sin(radians($1)) * sin(radians(current_latitude))
      )))) AS distance_km
      FROM users
      WHERE role = 'courier' 
        AND is_available = true
        AND current_latitude IS NOT NULL
        AND current_longitude IS NOT NULL
  ) AS t
     WHERE distance_km <= $3
     ORDER BY distance_km
     LIMIT 10`,
    [lat, lng, radiusKm]
  );
  return result.rows;
}

// Получить всех курьеров (с доступностью)
async function getAllCouriers() {
  const result = await query(
    `SELECT 
      id, full_name, phone, vehicle_type, is_available,
      current_latitude, current_longitude,
      created_at
     FROM users
     WHERE role = 'courier'
     ORDER BY is_available DESC, full_name`
  );
  return result.rows;
}

// ============================================================
// АУТЕНТИФИКАЦИЯ
// ============================================================

// Логин пользователя (проверка пароля)
async function loginUser(email, plainPassword) {
  // 1. Находим пользователя по email
  const user = await getUserByEmail(email);
  if (!user) {
    return null; // Пользователь не найден
  }

  // 2. Сравниваем пароль с хешем
  const isMatch = await comparePassword(plainPassword, user.password_hash);
  if (!isMatch) {
    return null; // Пароль не совпадает
  }

  // 3. Убираем пароль из результата
  delete user.password_hash;
  return user;
}

// ============================================================
// ЭКСПОРТ (добавляем loginUser)
// ============================================================
export default {
  getAllUsers,
  getUserById,
  getUserByEmail,
  createUser,
  createCourier,
  createRestaurantOwner,
  updateUser,
  updateCourierLocation,
  toggleCourierAvailability,
  getNearbyCouriers,
  getAllCouriers,
  loginUser,
  hashPassword,
  comparePassword,
};
