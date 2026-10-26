# Delivery Service

Учебный сервис доставки еды: клиенты выбирают ресторан, собирают корзину и оформляют заказ; владельцы ресторанов управляют меню; курьеры доставляют заказы.

- **Backend:** Node.js, Express 5, PostgreSQL (`pg`), JWT, bcrypt
- **Frontend:** React 19, React Router 7, Vite, Axios

## Структура

```
delivery-service/
├── backend/
│   ├── app.js              # Express-приложение (маршруты, CORS, обработка ошибок)
│   ├── server.js           # Точка входа: инициализация БД + запуск сервера
│   ├── src/
│   │   ├── config/         # Подключение к БД, создание таблиц и тестовых данных
│   │   ├── controllers/    # Обработка запросов, проверка прав
│   │   ├── models/         # SQL-запросы
│   │   ├── middleware/     # auth (JWT), requireRole
│   │   └── routes/         # Описание эндпоинтов
│   └── test/               # Интеграционные тесты (node:test + supertest)
├── frontend/
│   └── src/
│       ├── api/            # Настроенный axios-клиент
│       ├── context/        # AuthContext, CartContext
│       ├── pages/          # Home, Restaurant, Cart, Orders, Login, Register
│       └── components/
└── PLAN.md                 # План доработок и список известных проблем
```

## Требования

- Node.js 22+
- PostgreSQL 14+ (нужны расширения `uuid-ossp` и `pg_trgm`, входят в стандартную поставку)

## Запуск

### 1. База данных

Создайте базу (таблицы создадутся автоматически при первом запуске сервера):

```sql
CREATE DATABASE delivery_service;
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env   # в Windows: copy .env.example .env
```

Заполните `backend/.env`:

| Переменная    | Пример                   | Описание                                                                                           |
| ------------- | ------------------------ | -------------------------------------------------------------------------------------------------- |
| `DB_HOST`     | `localhost`              | Хост PostgreSQL                                                                                    |
| `DB_PORT`     | `5432`                   | Порт PostgreSQL                                                                                    |
| `DB_NAME`     | `delivery_service`       | Имя базы                                                                                           |
| `DB_USER`     | `postgres`               | Пользователь БД                                                                                    |
| `DB_PASSWORD` | `secret`                 | Пароль БД                                                                                          |
| `JWT_SECRET`  | длинная случайная строка | Ключ подписи токенов (обязателен, без него сервер не стартует)                                     |
| `CORS_ORIGIN` | `http://localhost:5173`  | Разрешённые адреса фронтенда через запятую (обязателен: если пуст, браузерные запросы отклоняются) |
| `PORT`        | `5000`                   | Порт API (необязательно, по умолчанию 5000)                                                        |

Если открываете сайт не только на этом компьютере (например, с телефона по адресу `http://192.168.0.10:5173`), добавьте этот адрес в `CORS_ORIGIN` через запятую, например: `CORS_ORIGIN=http://localhost:5173,http://192.168.0.10:5173`. Запросы без заголовка `Origin` (curl, тесты) проверка не затрагивает.

Сгенерировать `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Запуск:

```bash
npm start        # обычный запуск
npm run dev      # с автоперезапуском (нужен nodemon: npm i -D nodemon)
```

При первом запуске создаются таблицы и тестовые данные. Проверка: <http://localhost:5000/health>.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Приложение откроется на <http://localhost:5173>. Адрес API по умолчанию — `http://localhost:5000/api`; чтобы изменить, создайте `frontend/.env.local`:

```
VITE_API_URL=http://192.168.0.10:5000/api
```

Прочие команды: `npm run build` — сборка в `dist/`, `npm run lint` — проверка oxlint.

## Тестовые пользователи

Создаются автоматически, если таблица `users` пуста.

| Роль               | Email               | Пароль       |
| ------------------ | ------------------- | ------------ |
| Клиент             | `alex@mail.ru`      | `alex123`    |
| Клиент             | `maria@mail.ru`     | `maria123`   |
| Владелец ресторана | `ivan@rest.ru`      | `ivan123`    |
| Курьер             | `courier1@mail.ru`  | `courier123` |
| Администратор      | `admin@delivery.ru` | `admin123`   |

> Только для локальной разработки — не используйте эти данные на реальном сервере.

## Тесты

Тесты работают с отдельной базой `delivery_service_test` (настройки в `backend/.env.test`). Таблицы и тестовые данные тесты создают сами при запуске; нужно только один раз создать пустую базу и файл настроек.

```bash
# один раз: создать пустую базу и файл настроек
psql -U postgres -c "CREATE DATABASE delivery_service_test;"
cd backend
cp .env.test.example .env.test   # в Windows: copy .env.test.example .env.test
# заполнить DB_USER, DB_PASSWORD, JWT_SECRET (любая строка) в .env.test

# запуск тестов
npm test
```

Тесты останавливаются, если имя базы не содержит `_test`, чтобы случайно не запуститься на рабочей базе.

## API

Базовый адрес: `http://localhost:5000/api`. Защищённые маршруты требуют заголовок `Authorization: Bearer <token>` — токен выдаётся при входе и действует 3 дня. Когда срок истёк, сайт сам возвращает на страницу входа.

Формат ответа:

```json
{ "success": true, "data": { } }
{ "success": false, "error": "Описание ошибки" }
```

Обозначения доступа: 🌐 — без авторизации, 🔑 — любой вошедший пользователь (права на конкретный объект проверяются внутри), иначе указаны роли.

### Пользователи — `/api/users`

| Метод | Путь                | Доступ          | Описание                             |
| ----- | ------------------- | --------------- | ------------------------------------ |
| POST  | `/register`         | 🌐              | Регистрация клиента                  |
| POST  | `/login`            | 🌐              | Вход, возвращает `token`             |
| GET   | `/:id`              | 🔑 сам / admin  | Профиль                              |
| PATCH | `/:id`              | 🔑 сам / admin  | Изменить имя и телефон               |
| GET   | `/`                 | admin           | Все пользователи                     |
| GET   | `/email/:email`     | admin           | Поиск по email                       |
| POST  | `/register/courier` | admin           | Создать курьера                      |
| POST  | `/register/owner`   | admin           | Создать владельца ресторана          |
| GET   | `/couriers`         | admin           | Все курьеры                          |
| GET   | `/couriers/nearby`  | admin           | Курьеры рядом (`?lat=&lng=&radius=`) |
| PATCH | `/:id/location`     | courier / admin | Обновить координаты курьера          |
| PATCH | `/:id/availability` | courier / admin | Доступен / недоступен                |

### Рестораны — `/api/restaurants`

| Метод | Путь        | Доступ                   | Описание                                  |
| ----- | ----------- | ------------------------ | ----------------------------------------- |
| GET   | `/`         | 🌐                       | Все рестораны                             |
| GET   | `/search`   | 🌐                       | Поиск по названию/кухне (`?q=`)           |
| GET   | `/nearby`   | 🌐                       | Рядом (`?lat=&lng=&radius=`)              |
| GET   | `/:id`      | 🌐                       | Ресторан                                  |
| GET   | `/:id/menu` | 🌐                       | Доступные блюда ресторана                 |
| POST  | `/`         | restaurant_owner / admin | Создать ресторан                          |
| PATCH | `/:id`      | владелец / admin         | Изменить ресторан                         |
| PATCH | `/:id/open` | владелец / admin         | Открыть / закрыть (`{ "is_open": true }`) |

### Меню — `/api/menu`

| Метод  | Путь                | Доступ           | Описание                       |
| ------ | ------------------- | ---------------- | ------------------------------ |
| GET    | `/search`           | 🌐               | Поиск блюд (`?q=`)             |
| GET    | `/popular`          | 🌐               | Популярные блюда (`?limit=`)   |
| GET    | `/:id`              | 🌐               | Блюдо                          |
| POST   | `/`                 | владелец / admin | Добавить блюдо                 |
| PATCH  | `/:id`              | владелец / admin | Изменить блюдо                 |
| PATCH  | `/:id/availability` | владелец / admin | Доступно / недоступно          |
| DELETE | `/:id`              | владелец / admin | Скрыть блюдо (мягкое удаление) |

### Заказы — `/api/orders`

| Метод | Путь                        | Доступ                               | Описание                                               |
| ----- | --------------------------- | ------------------------------------ | ------------------------------------------------------ |
| POST  | `/`                         | customer / admin                     | Создать заказ                                          |
| GET   | `/:id`                      | 🔑 клиент, курьер, владелец, admin   | Заказ                                                  |
| GET   | `/user/:userId`             | 🔑 сам / admin                       | Заказы клиента                                         |
| GET   | `/restaurant/:restaurantId` | 🔑 владелец / admin                  | Заказы ресторана                                       |
| GET   | `/courier/:courierId`       | 🔑 сам курьер / admin                | Активные заказы курьера                                |
| POST  | `/:id/assign`               | 🔑 владелец / admin                  | Назначить ближайшего курьера (заказ в статусе `ready`) |
| POST  | `/:id/deliver`              | 🔑 назначенный курьер / admin        | Отметить доставленным                                  |
| POST  | `/:id/cancel`               | 🔑 клиент (только `pending`) / admin | Отменить                                               |
| PATCH | `/:id/status`               | admin                                | Сменить статус                                         |
| GET   | `/`                         | admin                                | Все заказы                                             |

Пример создания заказа — цены и суммы сервер считает сам по данным из БД, присланные клиентом суммы игнорируются:

```json
POST /api/orders
{
  "restaurant_id": "uuid",
  "delivery_address": "ул. Пушкина, 10, кв. 5",
  "payment_method": "cash",
  "customer_comment": "Код домофона 1234",
  "items": [
    { "menu_item_id": "uuid", "quantity": 2 }
  ]
}
```

Статусы заказа: `pending` → `confirmed` → `preparing` → `ready` → `picked_up` → `delivering` → `delivered`, а также `cancelled`.

## Известные ограничения

Проект в разработке. Полный список проблем и план доработок — в [PLAN.md](PLAN.md).
