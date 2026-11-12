/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
  pgm.createExtension("uuid-ossp", { ifNotExists: true });
  pgm.createExtension("pg_trgm", { ifNotExists: true });

  pgm.createTable("users", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    email: {
      type: "varchar(255)",
      notNull: true,
      unique: true,
    },
    phone: {
      type: "varchar(20)",
      notNull: true,
      unique: true,
    },
    password_hash: {
      type: "varchar(255)",
      notNull: true,
    },
    full_name: {
      type: "varchar(255)",
      notNull: true,
    },
    role: {
      type: "varchar(20)",
      notNull: true,
      check: "role IN ('customer', 'courier', 'restaurant_owner', 'admin')",
    },
    vehicle_type: {
      type: "varchar(50)",
    },
    is_available: {
      type: "boolean",
      default: true,
    },
    current_latitude: {
      type: "decimal(10,8)",
    },
    current_longitude: {
      type: "decimal(11,8)",
    },
    created_at: {
      type: "timestamp",
      default: pgm.func("current_timestamp"),
    },
    updated_at: {
      type: "timestamp",
      default: pgm.func("current_timestamp"),
    },
  });

  pgm.createTable("restaurants", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    owner_id: {
      type: "uuid",
      notNull: true,
      references: "users(id)",
      onDelete: "RESTRICT",
    },
    name: {
      type: "varchar(255)",
      notNull: true,
    },
    description: {
      type: "text",
    },
    address: {
      type: "text",
      notNull: true,
    },
    latitude: {
      type: "decimal(10,8)",
      notNull: true,
    },
    longitude: {
      type: "decimal(11,8)",
      notNull: true,
    },
    phone: {
      type: "varchar(20)",
    },
    cuisine_type: {
      type: "varchar(100)",
    },
    logo_url: {
      type: "text",
    },
    is_open: {
      type: "boolean",
      default: true,
    },
    rating: {
      type: "decimal(3,2)",
      default: 0,
    },
    total_reviews: {
      type: "integer",
      default: 0,
    },
    created_at: {
      type: "timestamp",
      default: pgm.func("current_timestamp"),
    },
    updated_at: {
      type: "timestamp",
      default: pgm.func("current_timestamp"),
    },
  });

  pgm.createTable("menu_items", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    restaurant_id: {
      type: "uuid",
      notNull: true,
      references: "restaurants(id)",
      onDelete: "CASCADE",
    },
    name: {
      type: "varchar(255)",
      notNull: true,
    },
    description: {
      type: "text",
    },
    price: {
      type: "decimal(10,2)",
      notNull: true,
      check: "price >= 0",
    },
    category: {
      type: "varchar(100)",
      notNull: true,
    },
    image_url: {
      type: "text",
    },
    is_available: {
      type: "boolean",
      default: true,
    },
    preparation_time_minutes: {
      type: "integer",
      default: 15,
    },
    created_at: {
      type: "timestamp",
      default: pgm.func("current_timestamp"),
    },
    updated_at: {
      type: "timestamp",
      default: pgm.func("current_timestamp"),
    },
  });

  pgm.createTable("orders", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    user_id: {
      type: "uuid",
      notNull: true,
      references: "users(id)",
      onDelete: "RESTRICT",
    },
    restaurant_id: {
      type: "uuid",
      notNull: true,
      references: "restaurants(id)",
      onDelete: "RESTRICT",
    },
    courier_id: {
      type: "uuid",
      references: "users(id)",
      onDelete: "SET NULL",
    },
    status: {
      type: "varchar(20)",
      notNull: true,
      default: "pending",
      check:
        "status IN ('pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'delivering', 'delivered', 'cancelled')",
    },
    total_amount: { type: "decimal(10,2)", notNull: true },
    delivery_fee: { type: "decimal(10,2)", default: 0 },
    discount_amount: { type: "decimal(10,2)", default: 0 },
    final_amount: { type: "decimal(10,2)", notNull: true },
    delivery_address: { type: "text", notNull: true },
    delivery_latitude: { type: "decimal(10,8)" },
    delivery_longitude: { type: "decimal(11,8)" },
    customer_comment: { type: "text" },
    payment_method: { type: "varchar(20)", notNull: true, default: "cash" },
    payment_status: { type: "varchar(20)", default: "pending" },
    created_at: { type: "timestamp", default: pgm.func("current_timestamp") },
    delivered_at: { type: "timestamp" },
    estimated_delivery_time: { type: "interval" },
    updated_at: { type: "timestamp", default: pgm.func("current_timestamp") },
    picked_up_at: { type: "timestamp" },
  });

  pgm.createTable("order_items", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    order_id: {
      type: "uuid",
      notNull: true,
      references: "orders(id)",
      onDelete: "CASCADE",
    },
    item_name: { type: "varchar(255)", notNull: true },
    item_description: { type: "text" },
    unit_price: { type: "decimal(10,2)", notNull: true },
    quantity: { type: "integer", notNull: true, check: "quantity > 0" },
    total_price: { type: "decimal(10,2)", notNull: true },
    special_instructions: { type: "text" },
    menu_item_id: {
      type: "uuid",
      references: "menu_items(id)",
      onDelete: "SET NULL",
    },
    created_at: { type: "timestamp", default: pgm.func("current_timestamp") },
  });

  pgm.createIndex("menu_items", "restaurant_id");
  pgm.createIndex("restaurants", "owner_id");
  pgm.createIndex("users", "role");
  pgm.createIndex("orders", "user_id");
  pgm.createIndex("orders", "restaurant_id");
  pgm.createIndex("orders", "status");
  pgm.createIndex("order_items", "order_id");
  pgm.createIndex("menu_items", [{ name: "name", opclass: "gin_trgm_ops" }], {
    method: "gin",
  });
  pgm.createIndex("restaurants", [{ name: "name", opclass: "gin_trgm_ops" }], {
    method: "gin",
  });
  pgm.createIndex(
    "restaurants",
    [{ name: "cuisine_type", opclass: "gin_trgm_ops" }],
    { method: "gin" }
  );
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
  pgm.dropTable("order_items");
  pgm.dropTable("orders");
  pgm.dropTable("menu_items");
  pgm.dropTable("restaurants");
  pgm.dropTable("users");
};
