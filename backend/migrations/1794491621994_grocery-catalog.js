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

  pgm.createTable("stores", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    name: {
      type: "varchar(255)",
      notNull: true,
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
  });

  pgm.createTable("categories", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    name: {
      type: "text",
      notNull: true,
    },
  });

  pgm.createTable("products", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    category_id: {
      type: "uuid",
      notNull: true,
      references: "categories(id)",
      onDelete: "RESTRICT",
    },
    sku: {
      type: "text",
      notNull: true,
      unique: true,
    },
    name: {
      type: "text",
      notNull: true,
    },
    package_label: {
      type: "text",
      notNull: true,
    },
    price: {
      type: "numeric(10,2)",
      notNull: true,
      check: "price >= 0",
    },
    image_url: {
      type: "text",
      notNull: true,
    },
    is_active: {
      type: "boolean",
      notNull: true,
    },
  });

  pgm.createTable("inventory", {
    store_id: {
      type: "uuid",
      notNull: true,
      references: "stores(id)",
    },
    product_id: {
      type: "uuid",
      notNull: true,
      references: "products(id)",
    },
    quantity: {
      type: "integer",
      notNull: true,
      default: 0,
      check: "quantity >=0",
    },
  });
  pgm.addConstraint("inventory", "inventory_pkey", {
    primaryKey: ["store_id", "product_id"],
  });
};
/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
  pgm.dropTable("inventory");
  pgm.dropTable("products");
  pgm.dropTable("categories");
  pgm.dropTable("stores");
};
