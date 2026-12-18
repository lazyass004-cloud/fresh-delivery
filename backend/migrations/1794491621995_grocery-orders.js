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
  pgm.addColumn("orders", {
    store_id: {
      type: "uuid",
      references: "stores(id)",
    },
  });

  pgm.alterColumn("orders", "restaurant_id", {
    notNull: false,
  });

  pgm.addColumn("order_items", {
    product_id: {
      type: "uuid",
      references: "products(id)",
    },
    package_label: {
      type: "text",
    },
  });
};
export const down = (pgm) => {
  pgm.alterColumn("orders", "restaurant_id", {
    notNull: true,
  });
  pgm.dropColumn("order_items", "package_label");
  pgm.dropColumn("order_items", "product_id");
  pgm.dropColumn("orders", "store_id");
};
