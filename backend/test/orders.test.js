import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import request from "supertest";
import {
  app,
  pool,
  prepareTestDb,
  closeTestDb,
  loginAs,
  bearer,
  USERS,
} from "../test-utils/helpers.js";

before(prepareTestDb);
after(closeTestDb);

// Серверн на создает заказ с несуществующим блюдом. Тест проверяет, что API возвращает ошибку 400.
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

// Сервер игнорирует подменённую цену заказа. Тест проверяет, что сервер сохраняет правильную цену в базе данных, даже если клиент отправил неверные суммы.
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

//Тест на получение чужого заказа.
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

// Вспомогательная функция: создаёт заказ от имени клиента и возвращает его id.
async function createTestOrder(token) {
  const restaurantsRes = await request(app).get("/api/restaurants");

  // Берём первый ресторан, у которого в меню есть блюда
  for (const restaurant of restaurantsRes.body.data) {
    const menuRes = await request(app).get(
      `/api/restaurants/${restaurant.id}/menu`
    );

    if (menuRes.body.data.length > 0) {
      const res = await request(app)
        .post("/api/orders")
        .set("Authorization", bearer(token))
        .send({
          restaurant_id: restaurant.id,
          delivery_address: "Тестовый адрес, 1",
          payment_method: "cash",
          items: [{ menu_item_id: menuRes.body.data[0].id, quantity: 1 }],
        });

      assert.equal(res.status, 201);
      return res.body.data.orderId;
    }
  }

  throw new Error("В тестовых данных нет ресторана с блюдами");
}

// Отменённый заказ нельзя «доставить»: переход cancelled -> delivered запрещён.
test("нельзя доставить отменённый заказ", async (t) => {
  const customer = await loginAs(USERS.customer.email, USERS.customer.password);
  const admin = await loginAs(USERS.admin.email, USERS.admin.password);

  const orderId = await createTestOrder(customer.token);

  // Уборка: удаляем созданный заказ, что бы ни случилось в тесте
  t.after(async () => {
    await pool.query("DELETE FROM orders WHERE id = $1", [orderId]);
  });

  // Клиент отменяет свой заказ (pending -> cancelled)
  const cancelRes = await request(app)
    .post(`/api/orders/${orderId}/cancel`)
    .set("Authorization", bearer(customer.token))
    .send({});
  assert.equal(cancelRes.status, 200);

  // Админ пытается отметить его доставленным
  const deliverRes = await request(app)
    .post(`/api/orders/${orderId}/deliver`)
    .set("Authorization", bearer(admin.token))
    .send({});
  assert.equal(deliverRes.status, 400);

  // Статус в базе остался cancelled
  const result = await pool.query("SELECT status FROM orders WHERE id = $1", [
    orderId,
  ]);
  assert.equal(result.rows[0].status, "cancelled");
});

// Владелец видит в заказах своего ресторана состав, телефон клиента и комментарий.
test("владелец видит состав заказа, телефон и комментарий клиента", async (t) => {
  const owner = await loginAs(USERS.owner.email, USERS.owner.password);
  const customer = await loginAs(USERS.customer.email, USERS.customer.password);

  // Ищем ресторан владельца, в меню которого есть блюда
  const mineRes = await request(app)
    .get("/api/restaurants/mine")
    .set("Authorization", bearer(owner.token));
  assert.equal(mineRes.status, 200);

  let restaurantId;
  let dish;
  for (const restaurant of mineRes.body.data) {
    const menuRes = await request(app).get(
      `/api/restaurants/${restaurant.id}/menu`
    );
    if (menuRes.body.data.length > 0) {
      restaurantId = restaurant.id;
      dish = menuRes.body.data[0];
      break;
    }
  }
  assert.ok(dish, "У владельца нет ресторана с блюдами");

  // Клиент делает заказ: два экземпляра блюда и комментарий
  const createRes = await request(app)
    .post("/api/orders")
    .set("Authorization", bearer(customer.token))
    .send({
      restaurant_id: restaurantId,
      delivery_address: "Тестовый адрес, 1",
      payment_method: "cash",
      customer_comment: "код домофона 1234",
      items: [{ menu_item_id: dish.id, quantity: 2 }],
    });
  assert.equal(createRes.status, 201);
  const orderId = createRes.body.data.orderId;

  t.after(async () => {
    await pool.query("DELETE FROM orders WHERE id = $1", [orderId]);
  });

  // Телефон клиента берём прямо из базы: с ним будем сравнивать ответ API
  const phoneRes = await pool.query("SELECT phone FROM users WHERE id = $1", [
    customer.user.id,
  ]);
  const customerPhone = phoneRes.rows[0].phone;

  // Владелец запрашивает заказы своего ресторана
  const res = await request(app)
    .get(`/api/orders/restaurant/${restaurantId}`)
    .set("Authorization", bearer(owner.token));
  assert.equal(res.status, 200);

  const order = res.body.data.find((o) => o.id === orderId);
  assert.ok(order, "новый заказ должен быть в списке владельца");

  assert.equal(order.client_phone, customerPhone);
  assert.equal(order.customer_comment, "код домофона 1234");

  // Одна позиция, а не две строки: json_agg склеил позиции в один заказ
  assert.ok(Array.isArray(order.items));
  assert.equal(order.items.length, 1);
  assert.equal(order.items[0].item_name, dish.name);
  assert.equal(order.items[0].quantity, 2);
});

// Неверный формат id в адресе даёт 400, а не 500 из базы данных.
test("неверный UUID в адресе возвращает 400", async () => {
  const admin = await loginAs(USERS.admin.email, USERS.admin.password);

  const urls = [
    "/api/orders/abc",
    "/api/orders/user/abc",
    "/api/users/abc",
    "/api/menu/abc",
    "/api/restaurants/abc",
  ];

  for (const url of urls) {
    const res = await request(app)
      .get(url)
      .set("Authorization", bearer(admin.token));

    assert.equal(res.status, 400, `${url} должен вернуть 400`);
    assert.ok(
      res.body.error.includes("UUID"),
      `${url}: в ошибке нет слова UUID`
    );
  }
});

// Чужой курьер не может взять заказ в доставку
test("Чужой курьер не может взять заказ в доставку", async (t) => {
  const courier = await loginAs(USERS.courier.email, USERS.courier.password);
  const customer = await loginAs(USERS.customer.email, USERS.customer.password);
  const owner = await loginAs(USERS.owner.email, USERS.owner.password);

  const orderId = await createTestOrder(customer.token);

  // Уборка: удаляем созданный заказ, что бы ни случилось в тесте
  t.after(async () => {
    await pool.query("DELETE FROM orders WHERE id = $1", [orderId]);
  });

  await pool.query(
    "UPDATE orders SET status = 'picked_up', courier_id = $1 WHERE id = $2",
    [owner.user.id, orderId]
  );

  const res = await request(app)
    .post(`/api/orders/${orderId}/start-delivery`)
    .set("Authorization", bearer(courier.token))
    .send({});
  assert.equal(res.status, 403);
});

// Курьер ведёт свой заказ до конца: picked_up -> delivering -> delivered
test("курьер ведёт свой заказ до доставки", async (t) => {
  const courier = await loginAs(USERS.courier.email, USERS.courier.password);
  const customer = await loginAs(USERS.customer.email, USERS.customer.password);

  const orderId = await createTestOrder(customer.token);

  // Уборка: удаляем созданный заказ, что бы ни случилось в тесте
  t.after(async () => {
    await pool.query("DELETE FROM orders WHERE id = $1", [orderId]);
  });

  // Заказ назначен на этого курьера, он его уже забрал
  await pool.query(
    "UPDATE orders SET status = 'picked_up', courier_id = $1 WHERE id = $2",
    [courier.user.id, orderId]
  );

  // 1. Курьер выезжает: picked_up -> delivering
  const startRes = await request(app)
    .post(`/api/orders/${orderId}/start-delivery`)
    .set("Authorization", bearer(courier.token))
    .send({});
  assert.equal(startRes.status, 200);
  assert.equal(startRes.body.data.status, "delivering");

  // 2. Повторно начать нельзя: из delivering в delivering перехода нет
  const repeatRes = await request(app)
    .post(`/api/orders/${orderId}/start-delivery`)
    .set("Authorization", bearer(courier.token))
    .send({});
  assert.equal(repeatRes.status, 400);

  // 3. Курьер доставил: delivering -> delivered
  const deliverRes = await request(app)
    .post(`/api/orders/${orderId}/deliver`)
    .set("Authorization", bearer(courier.token))
    .send({});
  assert.equal(deliverRes.status, 200);
  assert.equal(deliverRes.body.data.status, "delivered");
});

test("список заказов разбивается на страницы", async (t) => {
  const customer = await loginAs(USERS.customer.email, USERS.customer.password);
  const orderId = await createTestOrder(customer.token);

  t.after(async () => {
    await pool.query("DELETE FROM orders WHERE id = $1", [orderId]);
  });

  const first = await request(app)
    .get(`/api/orders/user/${customer.user.id}?page=1&limit=1`)
    .set("Authorization", bearer(customer.token));

  const second = await request(app)
    .get(`/api/orders/user/${customer.user.id}?page=2&limit=1`)
    .set("Authorization", bearer(customer.token));

  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.equal(first.body.data.length, 1);
  assert.equal(second.body.data.length, 1);
  assert.notEqual(first.body.data[0].id, second.body.data[0].id);
  assert.ok(Array.isArray(first.body.data[0].items));
  assert.equal(first.body.total, second.body.total);
});

test("неверные параметры пагинации возвращают 400", async () => {
  const customer = await loginAs(USERS.customer.email, USERS.customer.password);

  for (const query of ["page=0", "page=abc", "limit=51"]) {
    const res = await request(app)
      .get(`/api/orders/user/${customer.user.id}?${query}`)
      .set("Authorization", bearer(customer.token));

    assert.equal(res.status, 400);
  }
});

test("владелец получает страницы заказов своего ресторана", async () => {
  const owner = await loginAs(USERS.owner.email, USERS.owner.password);
  const mine = await request(app)
    .get("/api/restaurants/mine")
    .set("Authorization", bearer(owner.token));
  assert.equal(mine.status, 200);
  const restaurantId = mine.body.data.find((restaurant) => restaurant.name === "Мир Пиццы").id;

  const first = await request(app)
    .get(`/api/orders/restaurant/${restaurantId}?page=1&limit=1`)
    .set("Authorization", bearer(owner.token));
  const second = await request(app)
    .get(`/api/orders/restaurant/${restaurantId}?page=2&limit=1`)
    .set("Authorization", bearer(owner.token));

  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.equal(first.body.data.length, 1);
  assert.equal(second.body.data.length, 1);
  assert.notEqual(first.body.data[0].id, second.body.data[0].id);
  assert.ok(Array.isArray(first.body.data[0].items));
  assert.equal(first.body.total, second.body.total);
  assert.equal(first.body.totalPages, Math.ceil(first.body.total / first.body.limit));
});

test("админ получает страницы всех заказов", async () => {
  const admin = await loginAs(USERS.admin.email, USERS.admin.password);
  const first = await request(app)
    .get("/api/orders?page=1&limit=1")
    .set("Authorization", bearer(admin.token));
  const second = await request(app)
    .get("/api/orders?page=2&limit=1")
    .set("Authorization", bearer(admin.token));

  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.notEqual(first.body.data[0].order_id, second.body.data[0].order_id);
  assert.ok(Array.isArray(first.body.data[0].items));
  assert.equal(first.body.total, second.body.total);
});
