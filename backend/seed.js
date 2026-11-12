import bcrypt from "bcrypt";
import { fileURLToPath } from "node:url";
import path from "node:path";
import pool from "./src/config/database.js";

const users = [
  ["alex@mail.ru", "+79991112233", "alex123", "Алексей Смирнов", "customer"],
  ["maria@mail.ru", "+79994445566", "maria123", "Мария Иванова", "customer"],
  [
    "ivan@rest.ru",
    "+79997778899",
    "ivan123",
    "Иван Петров",
    "restaurant_owner",
  ],
  [
    "courier1@mail.ru",
    "+79990001111",
    "courier123",
    "Сергей Козлов",
    "courier",
  ],
  ["admin@delivery.ru", "+79998887766", "admin123", "Администратор", "admin"],
];

export async function seedDatabase() {
  const client = await pool.connect();

  try {
    const existing = await client.query("SELECT 1 FROM users LIMIT 1");
    if (existing.rowCount > 0) {
      return;
    }

    await client.query("BEGIN");

    for (const [email, phone, password, fullName, role] of users) {
      const passwordHash = await bcrypt.hash(password, 10);
      await client.query(
        `INSERT INTO users (email, phone, password_hash, full_name, role)
         VALUES ($1, $2, $3, $4, $5)`,
        [email, phone, passwordHash, fullName, role]
      );
    }

    const ownerId = (
      await client.query("SELECT id FROM users WHERE email = $1", [
        "ivan@rest.ru",
      ])
    ).rows[0].id;
    const alexId = (
      await client.query("SELECT id FROM users WHERE email = $1", [
        "alex@mail.ru",
      ])
    ).rows[0].id;
    const mariaId = (
      await client.query("SELECT id FROM users WHERE email = $1", [
        "maria@mail.ru",
      ])
    ).rows[0].id;

    const pizzaRestaurant = (
      await client.query(
        `INSERT INTO restaurants
          (owner_id, name, description, address, latitude, longitude, phone, cuisine_type)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
        [
          ownerId,
          "Мир Пиццы",
          "Свежая пицца и быстрая доставка.",
          "ул. Ленина, 15, Москва",
          55.7558,
          37.6173,
          "+74951234567",
          "pizza",
        ]
      )
    ).rows[0].id;

    const wassabiRestaurant = (
      await client.query(
      `INSERT INTO restaurants
        (owner_id, name, description, address, latitude, longitude, phone, cuisine_type)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        ownerId,
        "WaSSabi",
        "Японская кухня.",
        "ул. Парковая, 12, Севастополь",
        44.4558,
        33.7173,
        "+749512656588",
        "sushi",
      ]
      )
    ).rows[0].id;

    const menuItems = [
      ["Пицца Маргарита", "Классическая пицца с моцареллой.", 550, "pizza", 15],
      ["Пицца Пепперони", "Пицца с пепперони и сыром.", 650, "pizza", 15],
      ["Пицца Четыре сыра", "Пицца с четырьмя сырами.", 720, "pizza", 18],
      ["Кола 0.5л", "Охлаждённый напиток.", 150, "drinks", 1],
      ["Чесночный соус", "Домашний соус.", 50, "sauces", 1],
    ];

    const insertedItems = [];
    for (const [
      name,
      description,
      price,
      category,
      preparationTime,
    ] of menuItems) {
      const result = await client.query(
        `INSERT INTO menu_items
          (restaurant_id, name, description, price, category, preparation_time_minutes)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, name, description, price`,
        [pizzaRestaurant, name, description, price, category, preparationTime]
      );
      insertedItems.push(result.rows[0]);
    }

    const sushiItems = [
      ["\u0424\u0438\u043b\u0430\u0434\u0435\u043b\u044c\u0444\u0438\u044f", "\u0420\u043e\u043b\u043b \u0441 \u043b\u043e\u0441\u043e\u0441\u0435\u043c, \u0441\u043b\u0438\u0432\u043e\u0447\u043d\u044b\u043c \u0441\u044b\u0440\u043e\u043c \u0438 \u043e\u0433\u0443\u0440\u0446\u043e\u043c.", 590, "rolls", 15],
      ["\u041a\u0430\u043b\u0438\u0444\u043e\u0440\u043d\u0438\u044f", "\u0420\u043e\u043b\u043b \u0441 \u043a\u0440\u0430\u0431\u043e\u043c, \u0430\u0432\u043e\u043a\u0430\u0434\u043e \u0438 \u0438\u043a\u0440\u043e\u0439 \u0442\u043e\u0431\u0438\u043a\u043e.", 520, "rolls", 15],
      ["\u041c\u0438\u0441\u043e-\u0441\u0443\u043f", "\u0421\u0443\u043f \u0441 \u0442\u043e\u0444\u0443, \u0432\u043e\u0434\u043e\u0440\u043e\u0441\u043b\u044f\u043c\u0438 \u0438 \u0437\u0435\u043b\u0451\u043d\u044b\u043c \u043b\u0443\u043a\u043e\u043c.", 250, "soups", 10],
    ];

    for (const [name, description, price, category, preparationTime] of sushiItems) {
      await client.query(
        `INSERT INTO menu_items
          (restaurant_id, name, description, price, category, preparation_time_minutes)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [wassabiRestaurant, name, description, price, category, preparationTime]
      );
    }

    const firstOrder = (
      await client.query(
        `INSERT INTO orders
          (user_id, restaurant_id, total_amount, delivery_fee, discount_amount, final_amount, delivery_address, payment_method)
         VALUES ($1, $2, 1350, 100, 50, 1400, $3, 'card')
         RETURNING id`,
        [alexId, pizzaRestaurant, "ул. Пушкина, 10, кв. 5, Москва"]
      )
    ).rows[0].id;
    const secondOrder = (
      await client.query(
        `INSERT INTO orders
          (user_id, restaurant_id, total_amount, delivery_fee, discount_amount, final_amount, delivery_address, payment_method)
         VALUES ($1, $2, 650, 100, 0, 750, $3, 'cash')
         RETURNING id`,
        [mariaId, pizzaRestaurant, "ул. Садовая, 20, Москва"]
      )
    ).rows[0].id;

    const orderLines = [
      [firstOrder, insertedItems[0], 1],
      [firstOrder, insertedItems[2], 1],
      [firstOrder, insertedItems[3], 1],
      [secondOrder, insertedItems[1], 1],
    ];
    for (const [orderId, item, quantity] of orderLines) {
      await client.query(
        `INSERT INTO order_items
          (order_id, item_name, item_description, unit_price, quantity, total_price, menu_item_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          orderId,
          item.name,
          item.description,
          item.price,
          quantity,
          item.price * quantity,
          item.id,
        ]
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  seedDatabase()
    .then(() => console.log("Тестовые данные добавлены"))
    .catch((error) => {
      console.error("Не удалось заполнить БД:", error.message);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
