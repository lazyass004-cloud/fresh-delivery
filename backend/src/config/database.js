import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432"),
  database: process.env.DB_NAME || "delivery_service",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "",
  max: 20,
  idleTimeoutMillis: 30000,
});

pool.on("connect", () => {
  console.log("Подключение к PostgreSQL установлено");
});

pool.on("error", (err) => {
  console.error("Ошибка подключения к PostgreSQL:", err.message);
});

export const query = (text, params) => pool.query(text, params);
export default pool;
