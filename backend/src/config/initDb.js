import pool from './database.js';
import bcrypt from 'bcrypt';

const query = (text, params) => pool.query(text, params);

async function initDatabase() {
  console.log('Инициализация базы данных...');

  try {
    // 1. Расширения
    await query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);
    await query(`CREATE EXTENSION IF NOT EXISTS pg_trgm;`);
    console.log('Расширения включены');

    // 2. Таблица пользователей
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        email VARCHAR(255) UNIQUE NOT NULL,
        phone VARCHAR(20) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL CHECK (role IN ('customer', 'courier', 'restaurant_owner', 'admin')),
        vehicle_type VARCHAR(50),
        is_available BOOLEAN DEFAULT true,
        current_latitude DECIMAL(10, 8),
        current_longitude DECIMAL(11, 8),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('Таблица users создана');

    // 3. Таблица ресторанов
    await query(`
      CREATE TABLE IF NOT EXISTS restaurants (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        owner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        address TEXT NOT NULL,
        latitude DECIMAL(10, 8) NOT NULL,
        longitude DECIMAL(11, 8) NOT NULL,
        phone VARCHAR(20),
        cuisine_type VARCHAR(100),
        logo_url TEXT,
        is_open BOOLEAN DEFAULT true,
        rating DECIMAL(3, 2) DEFAULT 0,
        total_reviews INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('Таблица restaurants создана');

    // 4. Таблица блюд
    await query(`
      CREATE TABLE IF NOT EXISTS menu_items (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
        category VARCHAR(100) NOT NULL,
        image_url TEXT,
        is_available BOOLEAN DEFAULT true,
        preparation_time_minutes INTEGER DEFAULT 15,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('Таблица menu_items создана');

    // 5. Таблица заказов
    await query(`
      CREATE TABLE IF NOT EXISTS orders (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE RESTRICT,
        courier_id UUID REFERENCES users(id) ON DELETE SET NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending' 
          CHECK (status IN ('pending', 'confirmed', 'preparing', 'ready', 
                           'picked_up', 'delivering', 'delivered', 'cancelled')),
        total_amount DECIMAL(10, 2) NOT NULL,
        delivery_fee DECIMAL(10, 2) DEFAULT 0,
        discount_amount DECIMAL(10, 2) DEFAULT 0,
        final_amount DECIMAL(10, 2) NOT NULL,
        delivery_address TEXT NOT NULL,
        delivery_latitude DECIMAL(10, 8),
        delivery_longitude DECIMAL(11, 8),
        customer_comment TEXT,
        payment_method VARCHAR(20) NOT NULL DEFAULT 'cash',
        payment_status VARCHAR(20) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        delivered_at TIMESTAMP,
        estimated_delivery_time INTERVAL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        picked_up_at TIMESTAMP
      );
    `);
    console.log('Таблица orders создана');

    // 6. Таблица позиций заказа
    await query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        item_name VARCHAR(255) NOT NULL,
        item_description TEXT,
        unit_price DECIMAL(10, 2) NOT NULL,
        quantity INTEGER NOT NULL CHECK (quantity > 0),
        total_price DECIMAL(10, 2) NOT NULL,
        special_instructions TEXT,
        menu_item_id UUID REFERENCES menu_items(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('Таблица order_items создана');

    // 7. Индексы
    await query(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_restaurants_owner ON restaurants(owner_id);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_menu_restaurant ON menu_items(restaurant_id);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_orders_restaurant ON orders(restaurant_id);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_menu_items_name_trgm ON menu_items USING GIN (name gin_trgm_ops);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_restaurants_name_trgm ON restaurants USING GIN (name gin_trgm_ops);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_restaurants_cuisine_trgm ON restaurants USING GIN (cuisine_type gin_trgm_ops);`);
    console.log('Индексы созданы');

    // 8. Тестовые данные
    const userCheck = await query(`SELECT * FROM users LIMIT 1;`);

    if (userCheck.rows.length === 0) {
      console.log('Добавляем тестовые данные...');

      const saltRounds = 10;

      // 8.1. Список тестовых пользователей
      const testUsers = [
        { 
          email: 'alex@mail.ru', 
          phone: '+79991112233', 
          password: 'alex123', 
          full_name: 'Алексей Смирнов', 
          role: 'customer' 
        },
        { 
          email: 'maria@mail.ru', 
          phone: '+79994445566', 
          password: 'maria123', 
          full_name: 'Мария Иванова', 
          role: 'customer' 
        },
        { 
          email: 'ivan@rest.ru', 
          phone: '+79997778899', 
          password: 'ivan123', 
          full_name: 'Иван Петров', 
          role: 'restaurant_owner' 
        },
        { 
          email: 'courier1@mail.ru', 
          phone: '+79990001111', 
          password: 'courier123', 
          full_name: 'Сергей Козлов', 
          role: 'courier' 
        },
        { 
          email: 'admin@delivery.ru', 
          phone: '+79998887766', 
          password: 'admin123', 
          full_name: 'Администратор', 
          role: 'admin' 
        }
      ];

      // 8.2. Хешируем пароли и вставляем пользователей
      for (const user of testUsers) {
        const hashedPassword = await bcrypt.hash(user.password, saltRounds);
        await query(
          `INSERT INTO users (email, phone, password_hash, full_name, role)
           VALUES ($1, $2, $3, $4, $5)`,
          [user.email, user.phone, hashedPassword, user.full_name, user.role]
        );
      }
      console.log('Добавлены пользователи (пароли захешированы)');

      // 8.3. Ресторан
      await query(`
        INSERT INTO restaurants (owner_id, name, description, address, latitude, longitude, phone, cuisine_type)
        VALUES (
          (SELECT id FROM users WHERE email = 'ivan@rest.ru'),
          'Мир Пиццы',
          'Лучшая пицца в городе. Свежие ингредиенты, быстрая доставка.',
          'ул. Ленина, 15, Москва',
          55.7558,
          37.6173,
          '+74951234567',
          'pizza'
        );
      `);
      console.log('Добавлен ресторан');
      
      await query(`
        INSERT INTO restaurants (owner_id, name, description, address, latitude, longitude, phone, cuisine_type)
        VALUES (
          (SELECT id FROM users WHERE email = 'ivan@rest.ru'),
          'WaSSabi',
          'Топовые суши подсели вам на уши.',
          'ул. Парковая, 12, Севастополь',
          44.4558,
          33.7173,
          '+749512656588',
          'sushi'
        );
      `);
      console.log('Добавлен ресторан');

      // 8.4. Блюда
      await query(`
        INSERT INTO menu_items (restaurant_id, name, description, price, category, preparation_time_minutes)
        VALUES 
        ((SELECT id FROM restaurants WHERE name = 'Мир Пиццы'), 'Пицца Маргарита', 'Традиционная итальянская пицца с томатным соусом, моцареллой и базиликом', 550.00, 'pizza', 15),
        ((SELECT id FROM restaurants WHERE name = 'Мир Пиццы'), 'Пицца Пепперони', 'Пицца с томатным соусом, пепперони и сыром моцарелла', 650.00, 'pizza', 15),
        ((SELECT id FROM restaurants WHERE name = 'Мир Пиццы'), 'Пицца Четыре сыра', 'Смесь из сыров моцарелла, пармезан, горгонзола и рикотта', 720.00, 'pizza', 18),
        ((SELECT id FROM restaurants WHERE name = 'Мир Пиццы'), 'Кола 0.5л', 'Охлажденный напиток кола', 150.00, 'drinks', 1),
        ((SELECT id FROM restaurants WHERE name = 'Мир Пиццы'), 'Чесночный соус', 'Домашний чесночный соус к пицце', 50.00, 'sauces', 1);
      `);
      console.log('Добавлены блюда');

      // 8.5. Заказы
      await query(`
        INSERT INTO orders (user_id, restaurant_id, total_amount, delivery_fee, discount_amount, final_amount, delivery_address, payment_method)
        VALUES 
        ((SELECT id FROM users WHERE email = 'alex@mail.ru'), (SELECT id FROM restaurants WHERE name = 'Мир Пиццы'), 1350.00, 100.00, 50.00, 1400.00, 'ул. Пушкина, 10, кв. 5, Москва', 'card'),
        ((SELECT id FROM users WHERE email = 'maria@mail.ru'), (SELECT id FROM restaurants WHERE name = 'Мир Пиццы'), 650.00, 100.00, 0.00, 750.00, 'ул. Садовая, 20, Москва', 'cash');
      `);
      console.log('Добавлены заказы');

      // 8.6. Позиции заказов
      await query(`
        INSERT INTO order_items (order_id, item_name, item_description, unit_price, quantity, total_price, special_instructions, menu_item_id)
        VALUES 
        ((SELECT id FROM orders WHERE total_amount = 1350.00), 'Пицца Маргарита', 'Традиционная итальянская пицца с томатным соусом, моцареллой и базиликом', 550.00, 1, 550.00, 'Пожалуйста, добавьте больше базилика', (SELECT id FROM menu_items WHERE name = 'Пицца Маргарита')),
        ((SELECT id FROM orders WHERE total_amount = 1350.00), 'Пицца Четыре сыра', 'Смесь из сыров моцарелла, пармезан, горгонзола и рикотта', 720.00, 1, 720.00, NULL, (SELECT id FROM menu_items WHERE name = 'Пицца Четыре сыра')),
        ((SELECT id FROM orders WHERE total_amount = 1350.00), 'Кола 0.5л', 'Охлажденный напиток кола', 150.00, 1, 150.00, NULL, (SELECT id FROM menu_items WHERE name = 'Кола 0.5л')),
        ((SELECT id FROM orders WHERE total_amount = 650.00), 'Пицца Пепперони', 'Пицца с томатным соусом, пепперони и сыром моцарелла', 650.00, 1, 650.00, NULL, (SELECT id FROM menu_items WHERE name = 'Пицца Пепперони'));
      `);
      console.log('Добавлены позиции заказов');

      console.log('Тестовые данные загружены');
    } else {
      console.log('Тестовые данные уже существуют, пропускаем');
    }

    console.log('База данных успешно инициализирована');
    console.log('Таблицы: users, restaurants, menu_items, orders, order_items');

  } catch (error) {
    console.error('Ошибка при инициализации БД:', error.message);
    throw error;
  }
}

export { query, initDatabase };
export default pool;