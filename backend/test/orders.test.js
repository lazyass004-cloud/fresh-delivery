import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../app.js";
import pool from "../src/config/initDb.js";

//////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Серверн на создает заказ с несуществующим блюдом. Тест проверяет, что API возвращает ошибку 400.
///////////////////////////////////////////////////////////////////////////////////////////////////////////////////
test("не создаёт заказ с несуществующим блюдом", async () => {
  // Получаем реальный открытый ресторан из API.
  const restaurantsResponse = await request(app).get("/api/restaurants");

  assert.equal(restaurantsResponse.status, 200);

  const restaurantId = restaurantsResponse.body.data[0].id;

  // Для этого теста UUID может быть любым:
  // до записи в БД код не дойдёт, потому что блюдо не существует.+
  const token = jwt.sign(
    {
      userId: "00000000-0000-0000-0000-000000000001",
      role: "customer",
    },
    process.env.JWT_SECRET,
    { expiresIn: "1m" }
  );

  const response = await request(app)
    .post("/api/orders")
    .set("Authorization", `Bearer ${token}`)
    .send({
      restaurant_id: restaurantId,
      delivery_address: "Тестовый адрес, 1",
      payment_method: "cash",
      items: [
        {
          menu_item_id: "00000000-0000-0000-0000-000000000000",
          quantity: 2,
        },
      ],
    });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
});

////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Сервер игнорирует подменённую цену заказа. Тест проверяет, что сервер сохраняет правильную цену в базе данных, даже если клиент отправил неверные суммы.
////////////////////////////////////////////////////////////////////////////////////////////////////////////////
test("сервер игнорирует подменённую цену заказа", async (t) => {
  const loginResponse = await request(app).post("/api/users/login").send({
    email: "alex@mail.ru",
    password: "alex123",
  });

  assert.equal(loginResponse.status, 200);

  const token = loginResponse.body.token;

  const restaurantsResponse = await request(app).get("/api/restaurants");

  let restaurantId;
  let menuItem;

  for (const restaurant of restaurantsResponse.body.data) {
    const menuResponse = await request(app).get(
      `/api/restaurants/${restaurant.id}/menu`
    );

    if (menuResponse.body.data.length > 0) {
      restaurantId = restaurant.id;
      menuItem = menuResponse.body.data[0];
      break;
    }
  }

  assert.ok(restaurantId, "Не найден ресторан с доступным меню");
  assert.ok(menuItem, "Не найдено блюдо в меню ресторана");

  const response = await request(app)
    .post("/api/orders")
    .set("Authorization", `Bearer ${token}`)
    .send({
      restaurant_id: restaurantId,
      delivery_address: "Тестовый адрес, 1",
      payment_method: "cash",

      // Намеренно подменяем клиентские суммы.
      total_amount: 1,
      final_amount: 1,

      items: [
        {
          menu_item_id: menuItem.id,
          quantity: 2,
          unit_price: 1,
          total_price: 2,
        },
      ],
    });

  assert.equal(response.status, 201);

  const orderId = response.body.data.orderId;

  // После теста удаляем созданный тестовый заказ.
  t.after(async () => {
    await pool.query("DELETE FROM orders WHERE id = $1", [orderId]);
  });

  const result = await pool.query(
    "SELECT total_amount, final_amount FROM orders WHERE id = $1",
    [orderId]
  );

  const savedOrder = result.rows[0];
  const expectedTotal = Number(menuItem.price) * 2;

  assert.equal(Number(savedOrder.total_amount), expectedTotal);
  assert.equal(Number(savedOrder.final_amount), expectedTotal);
});

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//Тест на получение чужого заказа.
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

test("customer не может получить чужой заказ", async () => {
  const alexLogin = await request(app).post("/api/users/login").send({
    email: "alex@mail.ru",
    password: "alex123",
  });

  assert.equal(alexLogin.status, 200);

  const alexToken = alexLogin.body.token;
  const alexId = alexLogin.body.data.id;

  const mariaLogin = await request(app).post("/api/users/login").send({
    email: "maria@mail.ru",
    password: "maria123",
  });

  assert.equal(mariaLogin.status, 200);

  const mariaToken = mariaLogin.body.token;

  const alexOrdersRsponse = await request(app)
    .get(`/api/orders/user/${alexId}`)
    .set("Authorization", `Bearer ${alexToken}`);

  assert.equal(alexOrdersRsponse.status, 200);
  const alexOrder = alexOrdersRsponse.body.data[0];
  assert.ok(alexOrder, "У Алексея должен быть тестовый заказ");
  const alexOrderId = alexOrder.id;

  const response = await request(app)
    .get(`/api/orders/${alexOrderId}`)
    .set("Authorization", `Bearer ${mariaToken}`);

  assert.equal(response.status, 403);
  assert.equal(response.body.success, false);
});
