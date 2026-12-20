import { query } from "../config/database.js";

// ============================================================
// КУРЬЕРЫ
// ============================================================

// Найти свободного курьера для заказа
async function findAvailableCourier(
  restaurantLat,
  restaurantLng,
  radiusKm = 5
) {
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
     LIMIT 1`,
    [restaurantLat, restaurantLng, radiusKm]
  );
  return result.rows[0];
}

// Получить активные заказы курьера
async function getCourierActiveOrders(courierId) {
  const result = await query(
    `SELECT 
      o.id, o.status, o.delivery_address, 
      o.created_at, o.delivery_latitude, o.delivery_longitude,
      COALESCE(s.name, r.name) AS restaurant_name,
      u.full_name AS client_name,
      u.phone AS client_phone,
      COALESCE(s.address, r.address) AS pickup_address
     FROM orders o
     LEFT JOIN restaurants r ON o.restaurant_id = r.id
     LEFT JOIN stores s ON o.store_id = s.id
     JOIN users u ON o.user_id = u.id
     WHERE o.courier_id = $1 
       AND o.status IN ('picked_up', 'delivering')
     ORDER BY o.created_at ASC`,
    [courierId]
  );
  return result.rows;
}

export default {
  findAvailableCourier,
  getCourierActiveOrders,
};
