import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import {
  app,
  prepareTestDb,
  closeTestDb,
  loginAs,
  bearer,
  USERS,
  pool,
} from "../test-utils/helpers.js";

before(prepareTestDb);
after(closeTestDb);

// Раньше поиск рядом всегда падал с ошибкой 500 (HAVING по псевдониму distance_km)
test("поиск рядом возвращает рестораны в радиусе", async () => {
  const res = await request(app).get(
    "/api/restaurants/nearby?lat=55.7558&lng=37.6173&radius=10"
  );

  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.ok(Array.isArray(res.body.data));
  assert.ok(
    res.body.data.length >= 1,
    "в Москве должен быть хотя бы один ресторан"
  );

  for (const restaurant of res.body.data) {
    assert.ok(
      restaurant.distance_km <= 10,
      `ресторан ${restaurant.name} дальше радиуса: ${restaurant.distance_km} км`
    );
  }
});

test("поиск рядом в точке без ресторанов возвращает пустой список", async () => {
  // Широта 10, долгота 10: открытый океан, ресторанов нет
  const res = await request(app).get(
    "/api/restaurants/nearby?lat=10&lng=10&radius=5"
  );

  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data, []);
});

test("поиск рядом без координат возвращает 400", async () => {
  const res = await request(app).get("/api/restaurants/nearby");

  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});

test("владелец видит список 'мои рестораны'", async () => {
  const { token, user } = await loginAs(
    USERS.owner.email,
    USERS.owner.password
  );

  const res = await request(app)
    .get(`/api/restaurants/mine`)
    .set("Authorization", bearer(token));

  assert.equal(res.status, 200);
  assert.ok(res.body.data.length >= 1);
  for (const restaurant of res.body.data) {
    assert.equal(restaurant.owner_id, user.id);
  }
});

test("клиент не видит список 'мои рестораны'", async () => {
  const { token } = await loginAs(
    USERS.customer.email,
    USERS.customer.password
  );

  const res = await request(app)
    .get(`/api/restaurants/mine`)
    .set("Authorization", bearer(token));

  assert.equal(res.status, 403);
});

test("владелец не видит рестораны другого владельца", async (t) => {
  const admin = await loginAs(USERS.admin.email, USERS.admin.password);
  const ivan = await loginAs(USERS.owner.email, USERS.owner.password);

  // Уникальные данные нового владельца: email и телефон в базе уникальны
  const unique = Date.now();
  const email = `owner-test-${unique}@mail.ru`;
  const phone = `+7${String(unique).slice(-10)}`;
  const password = "secret1";

  // 1. Админ создаёт второго владельца
  const registerRes = await request(app)
    .post("/api/users/register/owner")
    .set("Authorization", bearer(admin.token))
    .send({ email, phone, password, full_name: "Тестовый владелец" });
  assert.equal(registerRes.status, 201);
  const ownerId = registerRes.body.data.id;

  // Уборка: сначала рестораны владельца, потом сам владелец
  // (ON DELETE RESTRICT не даёт удалить пользователя, пока у него есть рестораны)
  t.after(async () => {
    await pool.query("DELETE FROM restaurants WHERE owner_id = $1", [ownerId]);
    await pool.query("DELETE FROM users WHERE id = $1", [ownerId]);
  });

  // 2. Второй владелец создаёт ресторан
  const other = await loginAs(email, password);
  const createRes = await request(app)
    .post("/api/restaurants")
    .set("Authorization", bearer(other.token))
    .send({
      name: "Тестовый ресторан",
      address: "Тестовый адрес, 1",
      latitude: 55.75,
      longitude: 37.61,
    });
  assert.equal(createRes.status, 201);
  const otherRestaurantId = createRes.body.data.id;

  // 3. Иван не видит чужой ресторан и видит только свои
  const ivanRes = await request(app)
    .get("/api/restaurants/mine")
    .set("Authorization", bearer(ivan.token));
  assert.equal(ivanRes.status, 200);
  for (const restaurant of ivanRes.body.data) {
    assert.notEqual(restaurant.id, otherRestaurantId);
    assert.equal(restaurant.owner_id, ivan.user.id);
  }

  // 4. Второй владелец видит ровно один свой ресторан
  const otherRes = await request(app)
    .get("/api/restaurants/mine")
    .set("Authorization", bearer(other.token));
  assert.equal(otherRes.status, 200);
  assert.equal(otherRes.body.data.length, 1);
  assert.equal(otherRes.body.data[0].id, otherRestaurantId);
});

test("список ресторанов разбивается на страницы", async () => {
  const first = await request(app).get("/api/restaurants?page=1&limit=1");
  const second = await request(app).get("/api/restaurants?page=2&limit=1");

  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.equal(first.body.data.length, 1);
  assert.equal(second.body.data.length, 1);
  assert.notEqual(first.body.data[0].id, second.body.data[0].id);
  assert.equal(first.body.total, second.body.total);
  assert.equal(first.body.totalPages, first.body.total);
});

test("неверные параметры пагинации возвращают 400", async () => {
  for (const url of [
    "/api/restaurants?page=0",
    "/api/restaurants?page=abc",
    "/api/restaurants?limit=51",
  ]) {
    const res = await request(app).get(url);
    assert.equal(res.status, 400);
  }
});
