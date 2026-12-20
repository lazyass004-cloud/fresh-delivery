import pool, { query } from "../config/database.js";
import { AppError } from "../utils/AppError.js";
import orderModel from "./orderModel.js";
// ============================================================
// СОЗДАНИЕ ЗАКАЗА (с транзакцией!)
// ============================================================

async function createGroceryOrder(orderData) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const orderResult = await client.query(`SELECT id FROM stores`);

    if (orderResult.rowCount !== 1) {
      throw new Error("Должен существовать родвно один магазин");
    }
    const storeId = orderResult.rows[0].id;

    const verifiedItems = [];
    let totalCents = 0;

    for (const item of orderData.items) {
      const productResult = await client.query(
        `SELECT
        p.name,
        p.price,
        p.is_active,
        p.package_label,
        i.quantity
        FROM products AS p
        JOIN inventory As i ON p.id = i.product_id
        WHERE p.id = $1 AND i.store_id = $2
        `,
        [item.product_id, storeId]
      );
      const product = productResult.rows[0];
      if (!product) {
        throw new AppError(400, "Товар не найден");
      } else if (product.is_active === false) {
        throw new AppError(400, "Товар снят с продажи");
      } else if (product.quantity < item.quantity) {
        throw new AppError(400, "Упаковок недостаточно");
      }
      const updateResult = await client.query(
        `UPDATE inventory
        SET quantity = quantity -$3
        WHERE store_id = $1
        AND product_id = $2
        AND quantity >= $3`,
        [storeId, item.product_id, item.quantity]
      );
      if (updateResult.rowCount === 0) {
        throw new AppError(409, "Товара недостаточно");
      }
      const unitCents = Math.round(Number(product.price) * 100);
      const lineCents = unitCents * item.quantity;
      totalCents += lineCents;
      verifiedItems.push({
        product_id: item.product_id,
        item_name: product.name,
        package_label: product.package_label,
        quantity: item.quantity,
        unit_price: unitCents / 100,
        total_price: lineCents / 100,
      });
    }
    const createdOrderResult = await client.query(
      `INSERT INTO orders (
        user_id, store_id, total_amount, final_amount,
        delivery_address, payment_method, customer_comment
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id`,
      [
        orderData.user_id,
        storeId,
        totalCents / 100,
        totalCents / 100,
        orderData.delivery_address,
        "cash",
        orderData.customer_comment ?? null,
      ]
    );

    const orderId = createdOrderResult.rows[0].id;
    for (const item of verifiedItems) {
      await client.query(
        `INSERT INTO order_items (
          order_id, product_id, item_name, package_label,
          quantity, unit_price, total_price
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          orderId,
          item.product_id,
          item.item_name,
          item.package_label,
          item.quantity,
          item.unit_price,
          item.total_price,
        ]
      );
    }
    await client.query("COMMIT");
    return { orderId, totalAmount: totalCents / 100 };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function getGroceryOrders(limit, offset) {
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
              'total_price', oi.total_price,
              'package_label', oi.package_label
            )
          ) FILTER (WHERE oi.id IS NOT NULL), 
           '[]'::json
        ) AS items

       FROM orders o
       JOIN users u ON o.user_id = u.id
       left JOIN order_items oi ON o.id = oi.order_id
       WHERE o.store_id IS NOT NULL
       GROUP BY o.id, u.full_name, u.phone
       ORDER BY o.created_at DESC, o.id DESC
       LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  return result.rows;
}

async function countGroceryOrders() {
  const result = await query(
    `SELECT COUNT(*)::int AS total
    FROM orders
    WHERE store_id IS NOT NULL`
  );
  return result.rows[0].total;
}
async function cancelGroceryOrder(orderId, expectedStatus) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const orderResult = await client.query(
      `UPDATE orders
           SET status = $1, updated_at = CURRENT_TIMESTAMP
           WHERE id = $2 AND store_id IS NOT NULL
           AND status = $3
           AND status IN ('pending', 'confirmed', 'preparing', 'ready')
           RETURNING *`,
      ["cancelled", orderId, expectedStatus]
    );

    if (orderResult.rowCount === 0) {
      throw new AppError(409, "Не подходящего для возврата заказа");
    }
    const storeId = orderResult.rows[0].store_id;
    const itemResult = await client.query(
      `SELECT product_id, quantity
      FROM order_items
      WHERE order_id = $1
      `,
      [orderId]
    );
    const cancelledItems = itemResult.rows;
    for (const item of cancelledItems) {
      const updateResult = await client.query(
        `UPDATE inventory
        SET quantity = quantity + $3
        WHERE store_id = $1
        AND product_id = $2
        `,
        [storeId, item.product_id, item.quantity]
      );
      if (updateResult.rowCount === 0) {
        throw new Error("Не удалось вернуть остаток товара");
      }
    }
    await client.query("COMMIT");
    return orderResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
// ============================================================
// МОДУЛЬНЫЙ ЭКСПОРТ
// ============================================================
export default {
  createGroceryOrder,
  cancelGroceryOrder,
  getGroceryOrders,
  countGroceryOrders,
};
