import pool, { query } from "../config/database.js";

// ============================================================
// БАЗОВЫЕ ЗАПРОСЫ
// ============================================================

// Получить все заказы с деталями
async function getAllOrdersWithDetails(limit, offset) {
  const result = await query(
    `
    SELECT 
      o.id AS order_id,
      u.full_name AS client_name,
      u.phone AS client_phone,
      r.name AS restaurant_name,
      o.total_amount,
      o.delivery_fee,
      o.discount_amount,
      o.final_amount,
      o.status,
      o.delivery_address,
      o.payment_method,
      o.payment_status,
      o.created_at,
        COALESCE(  json_agg(
            json_build_object(
              'item_name', oi.item_name,
              'unit_price', oi.unit_price,
              'quantity', oi.quantity,
              'total_price', oi.total_price
            ) 
          )FILTER (WHERE oi.id IS NOT NULL),
          '[]'::json
        ) AS items
    FROM orders o
    JOIN users u ON o.user_id = u.id
    JOIN restaurants r ON o.restaurant_id = r.id
    LEFT JOIN order_items oi ON o.id = oi.order_id
    GROUP BY o.id, u.full_name, u.phone, r.name
    ORDER BY o.created_at DESC, o.id DESC
    LIMIT $1 OFFSET $2
  `,
    [limit, offset]
  );
  return result.rows;
}

async function countAllOrders() {
  const result = await query("SELECT COUNT(*)::int AS total FROM orders");
  return result.rows[0].total;
}

// Получить заказ по ID
async function getOrderById(orderId) {
  const result = await query(
    `SELECT 
        o.*,
        u.full_name AS client_name,
        u.phone AS client_phone,
        COALESCE(s.name, r.name) AS restaurant_name,
        COALESCE(s.address, r.address) AS restaurant_address,
        COALESCE(s.latitude, r.latitude) AS pickup_latitude,
        COALESCE(s.longitude, r.longitude) AS pickup_longitude  
       FROM orders o
       JOIN users u ON o.user_id = u.id
       LEFT JOIN stores s ON o.store_id = s.id
       LEFT JOIN restaurants r ON o.restaurant_id = r.id
       WHERE o.id = $1`,
    [orderId]
  );
  return result.rows[0];
}

// ============================================================
// ЗАКАЗЫ ПОЛЬЗОВАТЕЛЯ
// ============================================================

// Получить заказы пользователя
async function getOrdersByUserId(userId, limit, offset) {
  const result = await query(
    `SELECT 
        o.id, o.status, o.total_amount, o.final_amount,
        o.delivery_address, o.created_at,
        COALESCE(s.name, r.name) AS restaurant_name,

        COALESCE(
          json_agg(
            json_build_object(
              'item_name', oi.item_name,
              'unit_price', oi.unit_price,
              'quantity', oi.quantity,
              'total_price', oi.total_price
            )
          ) FILTER (WHERE oi.id IS NOT NULL), 
           '[]'::json
        ) AS items

       FROM orders o
       LEFT JOIN restaurants r ON o.restaurant_id = r.id
       LEFT JOIN stores s ON o.store_id = s.id
       LEFT JOIN order_items oi ON o.id = oi.order_id
       WHERE o.user_id = $1
       GROUP BY o.id, r.name, s.name
       ORDER BY o.created_at DESC, o.id DESC
       LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );
  return result.rows;
}

//Считать общее количество заказов пользователя
async function countOrdersByUserId(userId) {
  const result = await query(
    "SELECT COUNT(*)::int AS total FROM orders WHERE user_id = $1",
    [userId]
  );
  return result.rows[0].total;
}

// Получить заказы ресторана
async function getOrdersByRestaurantId(restaurantId, limit, offset) {
  const result = await query(
    `SELECT 
        o.id, o.status, o.total_amount, o.final_amount,
        o.delivery_address, o.created_at, o.customer_comment,
        u.full_name AS client_name,
        u.phone AS client_phone,
        
         COALESCE(
          json_agg(
            json_build_object(
              'item_name', oi.item_name,
              'unit_price', oi.unit_price,
              'quantity', oi.quantity,
              'total_price', oi.total_price
            )
          ) FILTER (WHERE oi.id IS NOT NULL), 
           '[]'::json
        ) AS items

       FROM orders o
       JOIN users u ON o.user_id = u.id
       left JOIN order_items oi ON o.id = oi.order_id
       WHERE o.restaurant_id = $1
       GROUP BY o.id, u.full_name, u.phone
       ORDER BY o.created_at DESC, o.id DESC
       LIMIT $2 OFFSET $3`,
    [restaurantId, limit, offset]
  );
  return result.rows;
}

async function countOrdersByRestaurantId(restaurantId) {
  const result = await query(
    "SELECT COUNT(*)::int AS total FROM orders WHERE restaurant_id = $1",
    [restaurantId]
  );
  return result.rows[0].total;
}

// ============================================================
// СОЗДАНИЕ ЗАКАЗА (с транзакцией!)
// ============================================================

async function createOrder(orderData) {
  const {
    user_id,
    restaurant_id,
    total_amount,
    delivery_fee,
    discount_amount,
    final_amount,
    delivery_address,
    delivery_latitude,
    delivery_longitude,
    payment_method,
    customer_comment,
    items,
  } = orderData;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Создаём заказ
    const orderResult = await client.query(
      `INSERT INTO orders (
          user_id, restaurant_id, total_amount, delivery_fee,
          discount_amount, final_amount, delivery_address, 
          delivery_latitude, delivery_longitude, payment_method,
          customer_comment
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING id`,
      [
        user_id,
        restaurant_id,
        total_amount,
        delivery_fee,
        discount_amount,
        final_amount,
        delivery_address,
        delivery_latitude,
        delivery_longitude,
        payment_method,
        customer_comment,
      ]
    );
    const orderId = orderResult.rows[0].id;

    // 2. Добавляем позиции заказа
    for (const item of items) {
      await client.query(
        `INSERT INTO order_items (
            order_id, item_name, item_description, unit_price,
            quantity, total_price, special_instructions, menu_item_id
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          orderId,
          item.item_name,
          item.item_description,
          item.unit_price,
          item.quantity,
          item.total_price,
          item.special_instructions,
          item.menu_item_id,
        ]
      );
    }

    await client.query("COMMIT");
    return { orderId, ...orderData };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

// Обновить статус заказа
async function updateOrderStatus(orderId, status, expectedStatus) {
  const result = await query(
    `UPDATE orders 
       SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       AND status = $3  
       RETURNING *`,
    [status, orderId, expectedStatus]
  );
  return result.rows[0];
}

// Назначить курьера на заказ
async function assignCourierToOrder(orderId, courierId) {
  const result = await query(
    `UPDATE orders 
       SET courier_id = $1, 
           status = 'picked_up',
           picked_up_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND status = 'ready'
       RETURNING *`,
    [courierId, orderId]
  );
  return result.rows[0];
}

// Отметить заказ как доставленный
async function markOrderAsDelivered(orderId, status) {
  const result = await query(
    `UPDATE orders 
       SET status = 'delivered', 
           delivered_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       AND status = $2
       RETURNING *`,
    [orderId, status]
  );
  return result.rows[0];
}

// ============================================================
// МОДУЛЬНЫЙ ЭКСПОРТ
// ============================================================
export default {
  getAllOrdersWithDetails,
  countAllOrders,
  getOrderById,
  getOrdersByUserId,
  getOrdersByRestaurantId,
  countOrdersByRestaurantId,
  createOrder,
  updateOrderStatus,
  assignCourierToOrder,
  markOrderAsDelivered,
  countOrdersByUserId,
};
