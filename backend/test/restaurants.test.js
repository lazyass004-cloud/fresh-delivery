import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import {
  app,
  prepareTestDb,
  closeTestDb,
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
  assert.ok(res.body.data.length >= 1, "в Москве должен быть хотя бы один ресторан");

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
