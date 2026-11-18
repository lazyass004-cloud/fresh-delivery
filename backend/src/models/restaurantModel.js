import { query } from "../config/database.js";

// ============================================================
// БАЗОВЫЕ ЗАПРОСЫ
// ============================================================

// Получить все рестораны
async function getAllRestaurants(limit, offset) {
  const result = await query(
    `
        SELECT 
            r.id, r.name, r.description, r.address, 
            r.phone, r.cuisine_type, r.is_open, r.rating,
            r.latitude, r.longitude, r.logo_url,
            u.full_name AS owner_name
        FROM restaurants r
        JOIN users u ON r.owner_id = u.id
        ORDER BY r.rating DESC, r.name, r.id
        LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  return result.rows;
}

// ============================================================
// ОБЩЕЕ ЧИСЛО РЕСТОРАНОВ
// ============================================================

async function countRestaurants() {
  const result = await query("SELECT COUNT(*)::int AS total FROM restaurants");
  return result.rows[0].total;
}

// ============================================================
// ПОИСК РЕСТОРАНОВ
// ============================================================

// Найти рестораны поблизости
async function getNearbyRestaurants(lat, lng, radiusKm = 5) {
  const result = await query(
    `
    SELECT * FROM (
        SELECT
            id, name, address, phone, cuisine_type, is_open, rating,
            latitude, longitude, logo_url,
            (6371 * acos (GREATEST(-1, ( LEAST( 1,
                cos(radians($1)) * cos(radians(latitude)) * 
                cos(radians(longitude) - radians($2)) + 
                sin(radians($1)) * sin(radians(latitude))
        ))))) AS distance_km
             FROM restaurants
             WHERE is_open = true
    ) AS t
    WHERE distance_km <= $3
             ORDER BY distance_km
             LIMIT 20`,
    [lat, lng, radiusKm]
  );
  return result.rows;
}

// Поиск ресторанов по названию или типу кухни
async function searchRestaurants(searchQuery) {
  const result = await query(
    `SELECT 
        id, name, address, phone, cuisine_type, is_open, rating,
        latitude, longitude, logo_url
       FROM restaurants
       WHERE is_open = true
         AND (name ILIKE $1 OR cuisine_type ILIKE $1)
       ORDER BY rating DESC
       LIMIT 20`,
    [`%${searchQuery}%`]
  );
  return result.rows;
}

// ============================================================
// УПРАВЛЕНИЕ РЕСТОРАНАМИ
// ============================================================

// Создать ресторан (только для владельца)
async function createRestaurant(restaurantData) {
  const {
    owner_id,
    name,
    description,
    address,
    latitude,
    longitude,
    phone,
    cuisine_type,
    logo_url,
  } = restaurantData;

  const result = await query(
    `INSERT INTO restaurants (
        owner_id, name, description, address, 
        latitude, longitude, phone, cuisine_type, logo_url
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *`,
    [
      owner_id,
      name,
      description,
      address,
      latitude,
      longitude,
      phone,
      cuisine_type,
      logo_url,
    ]
  );
  return result.rows[0];
}

// Обновить ресторан
async function updateRestaurant(id, restaurantData) {
  const { name, description, address, phone, cuisine_type, is_open } =
    restaurantData;
  const result = await query(
    `UPDATE restaurants
        SET 
        name = COALESCE($1, name), 
        description = COALESCE($2, description), 
        address = COALESCE($3, address),
        phone = COALESCE($4, phone), 
        cuisine_type = COALESCE($5, cuisine_type),
        is_open = COALESCE($6, is_open),
        updated_at = CURRENT_TIMESTAMP
        WHERE id = $7
        RETURNING *`,
    [name, description, address, phone, cuisine_type, is_open, id]
  );
  return result.rows[0];
}

// Переключить статус открытости ресторана
async function toggleRestaurantOpenStatus(id, isOpen) {
  const result = await query(
    `UPDATE restaurants
        SET is_open = $1, updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
        RETURNING id, name, is_open`,
    [isOpen, id]
  );
  return result.rows[0];
}

async function getRestaurantById(id) {
  const result = await query(
    `SELECT
        r.*, u.full_name AS owner_name
      FROM restaurants r
      JOIN users u ON r.owner_id = u.id
      WHERE r.id = $1`,
    [id]
  );
  return result.rows[0];
}

async function getRestaurantsByOwner(ownerId) {
  const result = await query(
    `SELECT
      r.*
      FROM restaurants r
      WHERE r.owner_id = $1
      ORDER BY r.name`,
    [ownerId]
  );
  return result.rows;
}

// ============================================================
// МОДУЛЬНЫЙ ЭКСПОРТ
// ============================================================
export default {
  getAllRestaurants,
  getRestaurantById,
  getNearbyRestaurants,
  searchRestaurants,
  createRestaurant,
  updateRestaurant,
  toggleRestaurantOpenStatus,
  getRestaurantsByOwner,
  countRestaurants,
};
