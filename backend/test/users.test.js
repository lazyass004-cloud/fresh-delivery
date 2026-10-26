import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app, prepareTestDb, closeTestDb } from "../test-utils/helpers.js";

before(prepareTestDb);
after(closeTestDb);

// Телефон +79991112233 принадлежит тестовому пользователю alex@mail.ru
test("регистрация с занятым телефоном возвращает 409", async () => {
  const res = await request(app).post("/api/users/register").send({
    email: "new-user@mail.ru", // email свободный
    phone: "+79991112233", // телефон занят
    password: "secret1",
    full_name: "Тест Дубль",
  });

  assert.equal(res.status, 409);
  assert.equal(res.body.success, false);
  assert.ok(res.body.error.includes("телефона"));
});

test("регистрация с занятым email возвращает 409", async () => {
  const res = await request(app).post("/api/users/register").send({
    email: "alex@mail.ru", // email занят
    phone: "+79990009998", // телефон свободный
    password: "secret1",
    full_name: "Тест Дубль",
  });

  assert.equal(res.status, 409);
  assert.equal(res.body.success, false);
  assert.ok(res.body.error.includes("email"));
});

test("регистрация с неверными данными возвращает 400", async () => {
  const res = await request(app)
    .post("/api/users/register")
    .send({ email: "не-почта" });

  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});
