import { AppError } from "../utils/AppError.js";

const DUPLICATE_MESSAGES = {
  users_email_key: "Пользователь с таким email уже существует",
  users_phone_key: "Пользователь с таким номером телефона уже существует",
};

export const errorHandler = (err, req, res, next) => {
  // 1. Наша ожидаемая ошибка: throw new AppError(404, "...")
  if (err instanceof AppError) {
    return res.status(err.status).json({
      success: false,
      error: err.message,
    });
  }

  // 2. Дубликат в базе (уникальный email или телефон)
  if (err.code === "23505") {
    return res.status(409).json({
      success: false,
      error:
        DUPLICATE_MESSAGES[err.constraint] || "Такая запись уже существует",
    });
  }

  // 3. Клиент прислал сломанный JSON
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      error: "Некорректный JSON",
    });
  }

  // 4. Всё остальное: настоящий сбой
  console.error("Ошибка сервера:", err);
  res.status(500).json({
    success: false,
    error: "Внутренняя ошибка сервера",
  });
};
