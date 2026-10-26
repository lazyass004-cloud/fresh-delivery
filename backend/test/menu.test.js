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
} from "../test-utils/helpers.js";

before(prepareTestDb);
after(closeTestDb);

// Находит первый ресторан, у которого в меню есть блюда, и возвращает первое блюдо.
// Первый ресторан в списке может быть без блюд, поэтому перебираем все.
async function findDish() {
  const restaurantsRes = await request(app).get("/api/restaurants");

  for (const restaurant of restaurantsRes.body.data) {
    const menuRes = await request(app).get(
      `/api/restaurants/${restaurant.id}/menu`
    );
    if (menuRes.body.data.length > 0) {
      return menuRes.body.data[0];
    }
  }

  throw new Error("В тестовых данных нет ни одного блюда");
}

test("частичный PATCH сохраняет остальные поля", async (t) => {
  const { token } = await loginAs(USERS.owner.email, USERS.owner.password);
  const dish = await findDish();

  // Запоминаем значения до изменения
  const originalName = dish.name;
  const originalPrice = Number(dish.price);

  // Уборка: после теста (даже если он упадёт) возвращаем прежнюю цену
  t.after(async () => {
    await request(app)
      .patch(`/api/menu/${dish.id}`)
      .set("Authorization", bearer(token))
      .send({ price: originalPrice });
  });

  // Меняем только цену, остальные поля не отправляем
  const patchRes = await request(app)
    .patch(`/api/menu/${dish.id}`)
    .set("Authorization", bearer(token))
    .send({ price: 777 });

  assert.equal(patchRes.status, 200);

  // Читаем блюдо заново и проверяем результат
  const afterRes = await request(app).get(`/api/menu/${dish.id}`);

  assert.equal(afterRes.body.data.name, originalName); // имя не затёрлось
  assert.equal(Number(afterRes.body.data.price), 777); // цена изменилась
});

test("клиент не может менять блюдо", async () => {
  const { token } = await loginAs(USERS.customer.email, USERS.customer.password);
  const dish = await findDish();

  const res = await request(app)
    .patch(`/api/menu/${dish.id}`)
    .set("Authorization", bearer(token))
    .send({ price: 1 });

  assert.equal(res.status, 403);

  // Цена осталась прежней
  const afterRes = await request(app).get(`/api/menu/${dish.id}`);
  assert.equal(Number(afterRes.body.data.price), Number(dish.price));
});
