import pool from "./src/config/database.js";

// Тестовый каталог: 10 кухонь, по 3 ресторана и 4 блюда в каждом.
const groups = [
  {
    cuisine: "pizza",
    restaurants: ["Тесто и Сыр", "Печь на Углу", "Пицца Парк"],
    photos: ["pizza-testo", "pizza-pech", "pizza-park"],
    description: "Пицца из печи и итальянские закуски.",
    dishes: [
      ["Маргарита", "Томаты, моцарелла и базилик", 540, "pizza"],
      ["Груша и горгонзола", "Груша, горгонзола и грецкий орех", 720, "pizza"],
      ["Паста альфредо", "Паста в сливочном соусе с пармезаном", 590, "pasta"],
      ["Тирамису", "Кофейный десерт с маскарпоне", 320, "desserts"],
    ],
  },
  {
    cuisine: "sushi",
    restaurants: ["Рис и Море", "Сакура Ролл", "Нори Дом"],
    photos: ["sushi-ris", "sushi-sakura", "sushi-nori"],
    description: "Роллы, суши и горячие блюда японской кухни.",
    dishes: [
      ["Ролл с лососем", "Лосось, рис и нори", 490, "rolls"],
      ["Запечённый краб", "Краб, сырный соус и икра", 620, "rolls"],
      ["Том ям", "Острый суп с креветками и грибами", 670, "soups"],
      ["Моти манго", "Рисовый десерт с манго", 290, "desserts"],
    ],
  },
  {
    cuisine: "burgers",
    restaurants: ["Булка и Огонь", "Бургерная 17", "Дымный Гриль"],
    photos: ["burgers", "burgers-burgernaya", "burgers-dymnyi"],
    description: "Бургеры с котлетами с гриля и хрустящие закуски.",
    dishes: [
      ["Чизбургер", "Говядина, чеддер и фирменный соус", 480, "burgers"],
      ["Бургер BBQ", "Говядина, бекон и соус барбекю", 620, "burgers"],
      ["Картофель фри", "Картофель с морской солью", 210, "sides"],
      ["Молочный коктейль", "Ванильный коктейль", 280, "drinks"],
    ],
  },
  {
    cuisine: "georgian",
    restaurants: ["Хинкали Дом", "Сыр и Вино", "Тбилиси Дворик"],
    photos: ["georgian", "georgian-syr", "georgian-tbilisi"],
    description: "Грузинская кухня, выпечка и блюда на углях.",
    dishes: [
      ["Хачапури по-аджарски", "Лодочка с сыром и яйцом", 560, "bakery"],
      ["Хинкали с говядиной", "Пять хинкали с бульоном", 590, "mains"],
      ["Шашлык из курицы", "Курица с луком и соусом", 650, "mains"],
      ["Пхали", "Закуска из шпината и орехов", 340, "starters"],
    ],
  },
  {
    cuisine: "chinese",
    restaurants: ["Красный Вок", "Панда Лапша", "Чайный Переулок"],
    photos: ["chinese", "chinese-panda", "chinese-chay"],
    description: "Лапша, рис и яркие азиатские соусы.",
    dishes: [
      ["Лапша с курицей", "Пшеничная лапша, курица и овощи", 490, "noodles"],
      [
        "Свинина в кисло-сладком соусе",
        "Свинина с ананасом и рисом",
        630,
        "mains",
      ],
      ["Жареный рис с яйцом", "Рис, яйцо, морковь и зелёный лук", 390, "rice"],
      ["Спринг-роллы", "Овощные роллы с соусом чили", 350, "starters"],
    ],
  },
  {
    cuisine: "indian",
    restaurants: ["Карри Хаус", "Шафран", "Дели Спайс"],
    photos: ["indian", "indian-shafran", "indian-deli"],
    description: "Индийские карри, пряности и лепёшки.",
    dishes: [
      ["Баттер чикен", "Курица в томатно-сливочном соусе", 690, "mains"],
      ["Палак панир", "Сыр панир в соусе из шпината", 610, "mains"],
      ["Чесночный наан", "Лепёшка с чесноком и зеленью", 220, "bakery"],
      ["Манго ласси", "Йогуртовый напиток с манго", 300, "drinks"],
    ],
  },
  {
    cuisine: "mexican",
    restaurants: ["Тако Место", "Острый Перец", "Каса Буррито"],
    photos: ["mexican", "mexican-ostry", "mexican-kasa"],
    description: "Тако, буррито и мексиканские закуски.",
    dishes: [
      ["Тако с курицей", "Два тако с курицей и сальсой", 510, "tacos"],
      ["Буррито с говядиной", "Говядина, фасоль, рис и сыр", 650, "mains"],
      ["Кесадилья", "Тортилья с сыром и овощами", 460, "mains"],
      ["Начос с гуакамоле", "Кукурузные чипсы и авокадо", 360, "starters"],
    ],
  },
  {
    cuisine: "healthy",
    restaurants: ["Зелёная Тарелка", "Лист и Зерно", "Баланс Кафе"],
    photos: ["healthy", "healthy-list", "healthy-balans"],
    description: "Боулы, салаты и лёгкие завтраки.",
    dishes: [
      ["Боул с лососем", "Лосось, киноа, авокадо и огурец", 760, "bowls"],
      ["Салат с киноа", "Киноа, томаты и свежая зелень", 490, "salads"],
      [
        "Тост с авокадо",
        "Цельнозерновой хлеб, авокадо и яйцо",
        430,
        "breakfast",
      ],
      ["Ягодный смузи", "Клубника, банан и миндальное молоко", 340, "drinks"],
    ],
  },
  {
    cuisine: "bakery",
    restaurants: ["Тёплая Булка", "Круассанная", "Мука и Мёд"],
    photos: ["bakery", "bakery-kruass", "bakery-muka"],
    description: "Свежая выпечка, кофе и десерты.",
    dishes: [
      [
        "Круассан с миндалём",
        "Слоёный круассан с миндальным кремом",
        290,
        "bakery",
      ],
      ["Сэндвич с индейкой", "Багет, индейка, сыр и салат", 420, "sandwiches"],
      ["Сырники", "Три сырника со сметаной", 390, "breakfast"],
      ["Капучино", "Кофе с молочной пеной", 240, "drinks"],
    ],
  },
  {
    cuisine: "bbq",
    restaurants: ["Уголь и Соль", "Рёбра на Огне", "Мясной Двор"],
    photos: ["bbq", "bbq-rebra", "bbq-myasnoi"],
    description: "Мясо на гриле и сытные гарниры.",
    dishes: [
      ["Свиные рёбра", "Рёбра в глазури барбекю", 890, "mains"],
      ["Стейк из индейки", "Индейка на гриле с травами", 720, "mains"],
      ["Кукуруза гриль", "Початок с пряным маслом", 290, "sides"],
      ["Коул слоу", "Капустный салат со сливочной заправкой", 250, "salads"],
    ],
  },
];

const streets = [
  "Тверская",
  "Арбат",
  "Пятницкая",
  "Покровка",
  "Мясницкая",
  "Сретенка",
  "Маросейка",
  "Никольская",
  "Большая Дмитровка",
  "Садовая",
];

export async function seedRestaurants() {
  const client = await pool.connect();
  try {
    const owner = await client.query(
      "SELECT id FROM users WHERE email = $1 AND role = 'restaurant_owner'",
      ["ivan@rest.ru"]
    );
    if (owner.rowCount === 0) {
      throw new Error(
        "Сначала запустите основной seed: владелец ivan@rest.ru не найден"
      );
    }

    await client.query("BEGIN");
    let addedRestaurants = 0;
    let addedDishes = 0;
    let updatedPhotos = 0;

    for (const [name, cuisine] of [
      ["Мир Пиццы", "pizza"],
      ["WaSSabi", "sushi"],
    ]) {
      const updated = await client.query(
        `UPDATE restaurants SET logo_url = $1
         WHERE name = $2 AND owner_id = $3 AND logo_url IS NULL`,
        [`/restaurant-images/${cuisine}.jpg`, name, owner.rows[0].id]
      );
      updatedPhotos += updated.rowCount;
    }

    for (const [groupIndex, group] of groups.entries()) {
      for (const [restaurantIndex, name] of group.restaurants.entries()) {
        const logoUrl = `/restaurant-images/${group.photos[restaurantIndex]}.jpg`;
        const existing = await client.query(
          "SELECT id FROM restaurants WHERE name = $1 AND owner_id = $2 LIMIT 1",
          [name, owner.rows[0].id]
        );
        if (existing.rowCount > 0) {
          const updated = await client.query(
            `UPDATE restaurants SET logo_url = $1
             WHERE id = $2 AND (logo_url IS NULL OR logo_url = $3)
               AND logo_url IS DISTINCT FROM $1`,
            [
              logoUrl,
              existing.rows[0].id,
              `/restaurant-images/${group.cuisine}.jpg`,
            ]
          );
          updatedPhotos += updated.rowCount;
          continue;
        }

        const number = groupIndex * 3 + restaurantIndex + 1;
        const address = `ул. ${streets[groupIndex]}, ${number + 3}, Москва`;
        const restaurant = await client.query(
          `INSERT INTO restaurants
             (owner_id, name, description, address, latitude, longitude, cuisine_type, logo_url)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           RETURNING id`,
          [
            owner.rows[0].id,
            name,
            group.description,
            address,
            55.75 + number * 0.001,
            37.61 + number * 0.001,
            group.cuisine,
            logoUrl,
          ]
        );
        addedRestaurants++;

        for (const [dishName, description, price, category] of group.dishes) {
          await client.query(
            `INSERT INTO menu_items
               (restaurant_id, name, description, price, category, preparation_time_minutes)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [restaurant.rows[0].id, dishName, description, price, category, 20]
          );
          addedDishes++;
        }
      }
    }

    await client.query("COMMIT");
    return { addedRestaurants, addedDishes, updatedPhotos };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

if (process.argv[1]?.endsWith("seed-restaurants.js")) {
  seedRestaurants()
    .then(({ addedRestaurants, addedDishes, updatedPhotos }) => {
      console.log(
        `Добавлено ресторанов: ${addedRestaurants}, блюд: ${addedDishes}; обновлено фото: ${updatedPhotos}`
      );
    })
    .catch((error) => {
      console.error("Не удалось добавить рестораны:", error.message);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
