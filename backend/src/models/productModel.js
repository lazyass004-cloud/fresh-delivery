import { query } from "../config/database.js";

async function getProducts() {
  const result = await query(
    `SELECT
        p.id, p.name, p.package_label, p.price, i.quantity 
        FROM products AS p
        JOIN inventory AS i ON p.id = i.product_id`
  );
  return result.rows;
}

export default {
  getProducts,
};
