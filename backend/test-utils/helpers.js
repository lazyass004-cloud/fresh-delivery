import request from "supertest";
import app from "../app.js";
import pool, { initDatabase } from "../src/config/initDb.js";

export { app, pool };

// Вызывать в before(): защита от рабочей базы + создание таблиц и тестовых данных
export async function prepareTestDb() {
  if (!process.env.DB_NAME?.endsWith("_test")) {
    throw new Error("Тесты не запускаются в рабочей БД");
  }
  await initDatabase();
}

// Вызывать в after(): закрыть соединения с базой, иначе процесс висит
export async function closeTestDb() {
  await pool.end();
}

// Войти под тестовым пользователем, вернуть токен и данные пользователя
export async function loginAs(email, password) {
  const res = await request(app)
    .post("/api/users/login")
    .send({ email, password });

  if (res.status !== 200) {
    throw new Error(`Не удалось войти как ${email}: ${res.status}`);
  }
  return { token: res.body.token, user: res.body.data };
}

// Заголовок авторизации для supertest: .set("Authorization", bearer(token))
export function bearer(token) {
  return `Bearer ${token}`;
}

// Тестовые пользователи из initDatabase()
export const USERS = {
  customer: { email: "alex@mail.ru", password: "alex123" },
  customer2: { email: "maria@mail.ru", password: "maria123" },
  owner: { email: "ivan@rest.ru", password: "ivan123" },
  courier: { email: "courier1@mail.ru", password: "courier123" },
  admin: { email: "admin@delivery.ru", password: "admin123" },
};
