import pool from "./src/config/database.js";

try {
  const result = await pool.query(
    `INSERT INTO stores (name, address, latitude, longitude)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    ["Fresh", "Москва, ул. Тверская, 1", 55.7577, 37.6139]
  );

  const storeId = result.rows[0].id;
  console.log("ID магазина:", storeId);

  const categoryResult = await pool.query(
    `INSERT INTO categories (name)
     VALUES ($1)
     RETURNING id`,
    ["Фрукты"]
  );

  const categoryId = categoryResult.rows[0].id;
  console.log("ID категории:", categoryId);

  const productResult = await pool.query(
    `INSERT INTO products (category_id, sku, name, package_label, price, image_url, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [categoryId, "APPLE-500", "Яблоки", "500 г", 120, "/images/apple-500.webp", true]
  );

  const productId = productResult.rows[0].id;
  console.log("ID продукта:", productId);
} finally {
  await pool.end();
}

SELECT;
p.name;
