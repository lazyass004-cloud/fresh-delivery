import { query } from "../config/initDb.js";

// ============================================================
// БАЗОВЫЕ ЗАПРОСЫ
// ============================================================

// Получить меню ресторана
async function getMenuByRestaurantId(restaurantId) {
  const result = await query(
    `SELECT 
        id, name, description, price, category, 
        image_url, is_available, preparation_time_minutes
       FROM menu_items
       WHERE restaurant_id = $1 AND is_available = true
       ORDER BY category, name`,
    [restaurantId]
  );
  return result.rows;
}

// Получить блюдо по ID
async function getMenuItemById(id) {
  const result = await query(
    `SELECT
        m.*, r.name AS restaurant_name
        FROM menu_items m
        JOIN restaurants r ON m.restaurant_id = r.id
        WHERE m.id = $1`,
    [id]
  );
  return result.rows[0];
}

// ============================================================
// ПОИСК БЛЮД !!!!!!!!!!!написать индексы
// ============================================================

// Поиск блюд по названию
async function searchMenuItems(searchQuery) {
  const result = await query(
    `SELECT 
        m.id, m.name, m.description, m.price, m.category,
        m.image_url, m.is_available,
        r.name AS restaurant_name,
        r.id AS restaurant_id,
        r.is_open AS restaurant_is_open
       FROM menu_items m
       JOIN restaurants r ON m.restaurant_id = r.id
       WHERE m.is_available = true
         AND r.is_open = true
         AND m.name ILIKE $1
       ORDER BY m.name
       LIMIT 20`,
    [`%${searchQuery}%`]
  );
  return result.rows;
}

// Получить популярные блюда (по количеству заказов)
async function getPopularMenuItems(limit = 10) {
  const result = await query(
    `SELECT 
        m.id, m.name, m.price, m.category,
        r.name AS restaurant_name,
        COUNT(oi.id) AS order_count
       FROM menu_items m
       JOIN restaurants r ON m.restaurant_id = r.id
       LEFT JOIN order_items oi ON m.id = oi.menu_item_id
       WHERE m.is_available = true
       GROUP BY m.id, r.name
       ORDER BY order_count DESC
       LIMIT $1`,
    [limit]
  );
  return result.rows;
}

// ============================================================
// УПРАВЛЕНИЕ БЛЮДАМИ
// ============================================================

// Добавить блюдо в меню
async function createMenuItem(menuData) {
  const {
    restaurant_id,
    name,
    description,
    price,
    category,
    image_url,
    preparation_time_minutes,
  } = menuData;

  const result = await query(
    `INSERT INTO menu_items (
      restaurant_id, name, description, price, 
      category, image_url, preparation_time_minutes
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *`,
    [
      restaurant_id,
      name,
      description,
      price,
      category,
      image_url,
      preparation_time_minutes,
    ]
  );
  return result.rows[0];
}

// Обновить блюдо
async function updateMenuItem(id, menuData) {
  const {
    name,
    description,
    price,
    category,
    image_url,
    is_available,
    preparation_time_minutes,
  } = menuData;
  const result = await query(
    `UPDATE menu_items 
     SET 
      name = COALESCE($1, name), 
      description = COALESCE($2, description),
      price = COALESCE($3, price), 
      category = COALESCE($4, category),
      image_url = COALESCE($5, image_url), 
      is_available = COALESCE($6, is_available),
      preparation_time_minutes = COALESCE($7, preparation_time_minutes),
      updated_at = CURRENT_TIMESTAMP
     WHERE id = $8
     RETURNING *`,
    [
      name,
      description,
      price,
      category,
      image_url,
      is_available,
      preparation_time_minutes,
      id,
    ]
  );
  return result.rows[0];
}

// Переключить доступность блюда
async function toggleMenuItemAvailability(id, isAvailable) {
  const result = await query(
    `UPDATE menu_items 
     SET is_available = $1, updated_at = CURRENT_TIMESTAMP
     WHERE id = $2
     RETURNING id, name, is_available`,
    [isAvailable, id]
  );
  return result.rows[0];
}

// ============================================================
// МОДУЛЬНЫЙ ЭКСПОРТ
// ============================================================
export default {
  getMenuByRestaurantId,
  getMenuItemById,
  searchMenuItems,
  getPopularMenuItems,
  createMenuItem,
  updateMenuItem,
  toggleMenuItemAvailability,
};
