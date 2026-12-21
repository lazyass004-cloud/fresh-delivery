import pool from "./src/config/database.js";

// Категория, артикул, название, фасовка, цена за упаковку.
const products = [
  ["Фрукты", "FUJI-1000", "Яблоки Фуджи", "1 кг", 94.40],
  ["Фрукты", "GALA-1000", "Яблоки Гала", "1 кг", 73.40],
  ["Фрукты", "MANDARIN-1000", "Мандарины", "1 кг", 262.40],
  ["Овощи", "PUMPKIN-1000", "Тыква", "1 кг", 31.40],
  ["Овощи", "TOMATO-PINK-1000", "Помидоры розовые", "1 кг", 367.40],
  ["Овощи", "TOMATO-CHERRY-1000", "Помидоры черри", "1 кг", 524.90],
  ["Овощи", "PEPPER-YELLOW-1000", "Перец жёлтый", "1 кг", 367.40],
  ["Овощи", "ONION-1000", "Лук репчатый", "1 кг", 47.15],
  ["Овощи", "CABBAGE-1000", "Капуста белокочанная", "1 кг", 39.81],
  ["Овощи", "POTATO-1000", "Картофель", "1 кг", 68.15],
  ["Овощи", "CARROT-1000", "Морковь", "1 кг", 67.10],

  ["Молоко и яйца", "EGGS-C0-10", "Яйца куриные С0", "10 шт.", 178.40],
  ["Молоко и яйца", "EGGS-C1-10", "Яйца куриные С1", "10 шт.", 146.90],
  ["Молоко и яйца", "MILK-KUBAN-950", "Молоко «Кубанская Бурёнка» 2,5%", "950 г", 194.15],
  ["Молоко и яйца", "CHEESE-ECOMILK-120", "Сыр творожный «Экомилк» сливочный", "120 г", 188.90],
  ["Молоко и яйца", "PUDDING-CHUDO-125", "Пудинг «Чудо» ванильный 3%", "125 г", 62.90],
  ["Молоко и яйца", "BUTTER-VKUSNOTEEVO-180", "Масло «Вкуснотеево» 82,5%", "180 г", 329.60],
  ["Молоко и яйца", "CURD-PROSTOKVASHINO-200", "Творог «Простоквашино» 9%", "200 г", 178.40],
  ["Молоко и яйца", "YOGURT-ALPENGURT-100", "Йогурт «Альпенгурт» сливочный 4,5%", "100 г", 83.90],
  ["Молоко и яйца", "SOUR-CREAM-400", "Сметана «Первомайское» 15%", "400 г", 188.90],

  ["Мясо и рыба", "CHICKEN-LIVER-1000", "Печень куриная «Дружба Народов»", "1 кг", 409.40],
  ["Мясо и рыба", "CHICKEN-THIGH-1000", "Бедро куриное «Дружба Народов»", "1 кг", 440.90],
  ["Мясо и рыба", "SAUSAGES-STARODVORIE-400", "Сосиски «Стародворье Сочинки»", "400 г", 167.90],
  ["Мясо и рыба", "SAUSAGE-SKVORTSOVO-1000", "Колбаса «Скворцово Фирменная»", "1 кг", 986.99],
  ["Мясо и рыба", "CAVIAR-BALTIC-220", "Икра аналоговая «Балтийский берег»", "220 г", 104.90],
  ["Мясо и рыба", "SPRATS-270", "Шпроты «За Родину»", "270 г", 272.90],

  // На снимке фасовка салатов читается нечетко, поэтому указана одна упаковка.
  ["Готовая еда", "SALAD-HERRING", "Салат «Сельдь под шубой»", "1 уп.", 104.90],
  ["Готовая еда", "SALAD-CRAB", "Салат крабовый с креветками и ананасом", "1 уп.", 167.90],

  ["Бакалея", "FLOUR-UROZHAY-1000", "Мука «Урожайная»", "1 кг", 80.75],
  ["Хлеб и выпечка", "BREAD-TSAR-325", "Хлеб «Царь Хлеб»", "325 г", 47.15],
  ["Хлеб и выпечка", "BUN-APPLE-150", "Булка «Крымхлеб» с яблоком и корицей", "150 г", 68.15],
  ["Хлеб и выпечка", "PIE-CHERRY-250", "Пирожки «Крымхлеб» с вишней", "250 г, 5 шт.", 157.40],
  ["Хлеб и выпечка", "COOKIE-SOUR-CREAM-1000", "Печенье домашнее на сметане", "1 кг", 603.65],

  ["Напитки", "BEER-ZHIGULI-450", "Пиво «Жигули Барное»", "450 мл", 152.15],
  ["Товары для дома", "SHAMPOO-SCHAUMA-370", "Шампунь Schauma «Воздушный объём»", "370 мл", 262.40],
  ["Товары для дома", "SHOPPING-BAG-45X70", "Пакет-майка 45 × 70", "1 шт.", 26.15],
];

const productImages = {
  "EGGS-C0-10": "/images/eggs.jpg",
  "EGGS-C1-10": "/images/eggs.jpg",
  "MILK-KUBAN-950": "/images/milk.jpg",
  "BUTTER-VKUSNOTEEVO-180": "/images/butter.jpg",
  "CURD-PROSTOKVASHINO-200": "/images/curd.jpg",
  "YOGURT-ALPENGURT-100": "/images/yogurt.jpg",
  "SOUR-CREAM-400": "/images/sour-cream.jpg",
  "CHEESE-ECOMILK-120": "/images/cream-cheese.jpg",
  "PUDDING-CHUDO-125": "/images/pudding.jpg",
  "FUJI-1000": "/images/apple-fuji.webp",
  "GALA-1000": "/images/apple-gala.webp",
  "MANDARIN-1000": "/images/mandarin.jpg",
  "PUMPKIN-1000": "/images/pumpkin.jpg",
  "TOMATO-PINK-1000": "/images/tomato-pink.jpg",
  "TOMATO-CHERRY-1000": "/images/tomato-cherry.jpg",
  "PEPPER-YELLOW-1000": "/images/pepper-yellow.jpg",
  "ONION-1000": "/images/onion.jpg",
  "CABBAGE-1000": "/images/cabbage.jpg",
  "POTATO-1000": "/images/potato.jpg",
  "CARROT-1000": "/images/carrot.jpg",
};

async function seedProducts() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // У магазина и категорий пока нет уникальных названий.
    // Блокировка предотвращает дубли при параллельном запуске seed.
    await client.query("LOCK TABLE stores, categories IN SHARE ROW EXCLUSIVE MODE");

    const stores = await client.query("SELECT id FROM stores");

    if (stores.rowCount > 1) {
      throw new Error("Для seed нужен ровно один магазин");
    }

    let storeId;
    if (stores.rowCount === 1) {
      storeId = stores.rows[0].id;
    } else {
      const result = await client.query(
        `INSERT INTO stores (name, address, latitude, longitude)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        ["Fresh", "Москва, ул. Тверская, 1", 55.7577, 37.6139]
      );
      storeId = result.rows[0].id;
    }

    const categoryResult = await client.query(
      "SELECT id, name FROM categories ORDER BY id"
    );
    const categoryIds = new Map(
      categoryResult.rows.map((category) => [category.name, category.id])
    );

    let addedProducts = 0;
    let addedInventory = 0;

    for (const [category, sku, name, packageLabel, price] of products) {
      if (!categoryIds.has(category)) {
        const result = await client.query(
          "INSERT INTO categories (name) VALUES ($1) RETURNING id",
          [category]
        );
        categoryIds.set(category, result.rows[0].id);
      }

      const imageUrl = productImages[sku] ?? "/placeholder.svg";

      const insertedProduct = await client.query(
        `INSERT INTO products
           (category_id, sku, name, package_label, price, image_url, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, true)
         ON CONFLICT (sku) DO NOTHING
         RETURNING id`,
        [categoryIds.get(category), sku, name, packageLabel, price, imageUrl]
      );

      let productId;
      if (insertedProduct.rowCount === 1) {
        productId = insertedProduct.rows[0].id;
        addedProducts++;
      } else {
        const existingProduct = await client.query(
          "SELECT id FROM products WHERE sku = $1",
          [sku]
        );
        productId = existingProduct.rows[0].id;
        if (productImages[sku]) {
          await client.query(
            "UPDATE products SET image_url = $2 WHERE sku = $1 AND (image_url = '/placeholder.svg' OR (sku IN ('FUJI-1000', 'GALA-1000') AND image_url = '/images/apple.jpg'))",
            [sku, imageUrl]
          );
        }
      }

      const inventory = await client.query(
        `INSERT INTO inventory (store_id, product_id, quantity)
         VALUES ($1, $2, $3)
         ON CONFLICT (store_id, product_id) DO NOTHING`,
        [storeId, productId, 20]
      );
      addedInventory += inventory.rowCount;
    }

    await client.query("COMMIT");
    console.log("Товаров добавлено:", addedProducts);
    console.log("Остатков добавлено:", addedInventory);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

try {
  await seedProducts();
} catch (error) {
  console.error("Не удалось заполнить каталог:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
