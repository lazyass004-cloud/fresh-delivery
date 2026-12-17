import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";

import productRouter from "./src/routes/products.js";
import userRoutes from "./src/routes/users.js";
import restaurantRoutes from "./src/routes/restaurants.js";
import menuRoutes from "./src/routes/menu.js";
import orderRoutes from "./src/routes/orders.js";
import { errorHandler } from "./src/middleware/errorHandler.js";
import { AppError } from "./src/utils/AppError.js";

dotenv.config();

const app = express();
const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET не задан");
}

if (allowedOrigins.length === 0) {
  console.warn("CORS_ORIGIN не задан: запросы из браузера будут отклоняться");
}
app.set("trust proxy", 1);
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new AppError(403, "Источник запроса не разрешен"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);
app.use(express.json());

app.use("/api/products", productRouter);
app.use("/api/users", userRoutes);
app.use("/api/restaurants", restaurantRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/orders", orderRoutes);

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Обработка 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "Маршрут не найден",
  });
});

// Обработка ошибок
app.use(errorHandler);

export default app;
