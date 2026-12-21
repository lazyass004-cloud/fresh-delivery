import { query } from "../config/database.js";

async function getProducts() {
  const result = await query(
    `SELECT
        p.id, p.name, p.package_label, p.price, i.quantity, p.image_url, p.category_id,
        c.name AS category_name
        FROM products AS p
        JOIN inventory AS i ON p.id = i.product_id
        JOIN categories AS c ON p.category_id = c.id
        WHERE p.is_active = true`
  );
  return result.rows;
}

export default {
  getProducts,
};
